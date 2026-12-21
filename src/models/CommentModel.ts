import { db } from '../lib/db.js';
import createError from 'http-errors';

export interface IComment {
    id: number;
    postId: number;
    author: string | null;
    userId: number | null;
    content: string | null;
    responseTo: number | null;
    responseToAuthor: string | null;
    createdAt: Date;
    updatedAt: Date | null;
}

export default class CommentModel {
    constructor(public id: number) {}

    static async getByPost(
        postId: number,
        limit = 10,
        beforeId?: number,
    ): Promise<IComment[]> {
        const result = await db.query<IComment>(
            `
            SELECT
                c.id,
                c.post_id AS "postId",
                c.user_id AS "userId",
                COALESCE(NULLIF(u.display_name, ''), u.username) AS "author",
                c.content,
                c.response_to AS "responseTo",
                COALESCE(
                    NULLIF(parent_user.display_name, ''),
                    parent_user.username
                ) AS "responseToAuthor",
                c.created_at AS "createdAt",
                c.updated_at AS "updatedAt"
            FROM comments c
            LEFT JOIN users u ON u.id = c.user_id
            LEFT JOIN comments parent ON parent.id = c.response_to
            LEFT JOIN users parent_user ON parent_user.id = parent.user_id
            WHERE c.post_id = $1
            AND ($3::int IS NULL OR c.id < $3)
            ORDER BY c.id DESC
            LIMIT $2
            `,
            [postId, limit, beforeId ?? null],
        );

        return result.rows;
    }

    static async create(
        postId: number,
        userId: number,
        content: string,
        responseTo: number | null = null,
    ): Promise<IComment | null> {
        try {
            const result = await db.query<IComment>(
                `
            WITH inserted AS (
                INSERT INTO comments (post_id, user_id, content, response_to)
                VALUES ($1, $2, $3, $4)
                RETURNING *
            )
            SELECT
                c.id,
                c.post_id AS "postId",
                c.user_id AS "userId",
                COALESCE(NULLIF(u.display_name, ''), u.username) AS "author",
                c.content,
                c.response_to AS "responseTo",
                COALESCE(
                    NULLIF(parent_user.display_name, ''),
                    parent_user.username
                ) AS "responseToAuthor",
                c.created_at AS "createdAt",
                c.updated_at AS "updatedAt"
            FROM inserted c
            LEFT JOIN users u ON u.id = c.user_id
            LEFT JOIN comments parent ON parent.id = c.response_to
            LEFT JOIN users parent_user ON parent_user.id = parent.user_id;
            `,
                [postId, userId, content, responseTo],
            );

            return result.rows[0] ?? null;
        } catch (error) {
            if (
                error instanceof Error &&
                'code' in error &&
                error.code === '23503'
            )
                throw new createError[400]();

            throw error;
        }
    }

    async update(userId: number, content: string): Promise<boolean> {
        const result = await db.query(
            `
            UPDATE comments
            SET
                content = $1,
                updated_at = now()
            WHERE id = $2
            AND user_id = $3
            `,
            [content, this.id, userId],
        );

        return (result.rowCount ?? 0) > 0;
    }

    async delete(userId: number): Promise<boolean> {
        const result = await db.query(
            `
            UPDATE comments
            SET
                content = NULL,
                updated_at = now()
            WHERE id = $1
            AND user_id = $2
            `,
            [this.id, userId],
        );

        return (result.rowCount ?? 0) > 0;
    }
}
