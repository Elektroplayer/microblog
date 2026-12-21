import CommentModel, { type IComment } from '../models/CommentModel.js';

export interface ICommentJSON {
    id: number;
    userId: number | null;
    author: string | null;
    content: string | null;
    responseTo: number | null;
    responseToAuthor: string | null;
    createdAt: Date;
    updatedAt: Date | null;
}

export default class Comment {
    constructor(private data: IComment) {}

    toJSON(): ICommentJSON {
        return {
            id: this.data.id,
            userId: this.data.userId,
            author: this.data.author,
            content: this.data.content,
            responseTo: this.data.responseTo,
            responseToAuthor: this.data.responseToAuthor,
            createdAt: this.data.createdAt,
            updatedAt: this.data.updatedAt,
        };
    }

    static async getByPost(
        postId: number,
        limit = 10,
        beforeId?: number,
    ): Promise<ICommentJSON[]> {
        const comments = await CommentModel.getByPost(
            postId,
            Math.max(limit, 1),
            beforeId,
        );

        return comments.map((comment) => new Comment(comment).toJSON());
    }

    static async create(
        postId: number,
        userId: number,
        content: string,
        responseTo: number | null = null,
    ): Promise<ICommentJSON | null> {
        const comment = await CommentModel.create(
            postId,
            userId,
            content,
            responseTo,
        );

        return comment ? new Comment(comment).toJSON() : null;
    }

    static async update(
        commentId: number,
        userId: number,
        content: string,
    ): Promise<boolean> {
        return new CommentModel(commentId).update(userId, content);
    }

    static async delete(commentId: number, userId: number): Promise<boolean> {
        return new CommentModel(commentId).delete(userId);
    }
}
