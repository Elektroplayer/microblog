import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import Comment from '../struct/Comment.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const COMMENT_MAX_SIZE = 8192;

const createSchema = z.object({
    content: z.string().trim().min(1).max(COMMENT_MAX_SIZE),
    responseTo: z
        .number()
        .int()
        .positive()
        .max(2_147_483_647)
        .nullable()
        .optional(),
});

const updateSchema = z.object({
    content: z.string().trim().min(1).max(COMMENT_MAX_SIZE),
});

const beforeSchema = z.coerce
    .number()
    .int()
    .positive()
    .max(2_147_483_647)
    .optional();
const idSchema = z.coerce.number().int().positive().max(2_147_483_647);

// Получение комментариев поста
router.get('/posts/:slug/comments', async (req, res) => {
    const postResult = await db.query<{ id: number }>(
        'SELECT id FROM posts WHERE slug = $1',
        [req.params.slug],
    );

    const post = postResult.rows[0];

    if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
    }

    const beforeResult = beforeSchema.safeParse(req.query.before);

    if (!beforeResult.success) {
        res.status(400).json({ error: 'Invalid cursor' });
        return;
    }

    // Запрашиваем 11, чтобы определить наличие следующей страницы.
    const comments = await Comment.getByPost(post.id, 11, beforeResult.data);

    const hasMore = comments.length > 10;
    const items = comments.slice(0, 10);

    res.json({
        comments: items,
        hasMore,
        nextCursor: hasMore ? items.at(-1)?.id : null,
    });
});

// Создание комментария
router.post('/posts/:slug/comments', requireAuth, async (req, res) => {
    if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const body = createSchema.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: 'Invalid comment data' });
        return;
    }

    const postResult = await db.query<{ id: number }>(
        'SELECT id FROM posts WHERE slug = $1', // FIXME: перенести это в модель
        [req.params.slug],
    );

    const post = postResult.rows[0];

    if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
    }

    const comment = await Comment.create(
        post.id,
        req.user.id,
        body.data.content,
        body.data.responseTo ?? null,
    );

    if (!comment) {
        res.status(400).json({ error: 'Invalid parent comment' });
        return;
    }

    res.status(201).json({ comment });
});

// Редактирование комментария
router.patch('/comments/:id', requireAuth, async (req, res) => {
    if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const id = idSchema.safeParse(req.params.id);
    const body = updateSchema.safeParse(req.body);

    if (!id.success || !body.success) {
        res.status(400).json({ error: 'Invalid request data' });
        return;
    }

    const updated = await Comment.update(
        id.data,
        req.user.id,
        body.data.content,
    );

    if (!updated) {
        res.status(404).json({ error: 'Comment not found' });
        return;
    }

    res.status(200).json({ success: true });
});

// Удаление комментария
router.delete('/comments/:id', requireAuth, async (req, res) => {
    if (!req.user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
        res.status(400).json({ error: 'Invalid comment ID' });
        return;
    }

    const deleted = await Comment.delete(id.data, req.user.id);

    if (!deleted) {
        res.status(404).json({ error: 'Comment not found' });
        return;
    }

    res.status(200).json({ success: true });
});

export default router;
