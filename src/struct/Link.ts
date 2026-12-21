import { escapeHTML } from '../lib/utils.js';
import LinkModel from '../models/LinkModel.js';

export default class Link {
    static async getLinksList() {
        let list = await LinkModel.linksList();

        return list
            .map(
                (l) =>
                    `<a href="${escapeHTML(l.url)}">${escapeHTML(l.name)}</a><br />`,
            )
            .join('');
    }
}
