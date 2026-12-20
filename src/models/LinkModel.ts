import { db } from '../lib/db.js';

export default class LinkModel {
    static async linksList() {
        let result = await db.query(
            `
        SELECT *
        FROM links
        ORDER BY links.position
        `,
        );

        return result.rows;
    }
}
