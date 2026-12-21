import { app } from './app.js';
import ErrorPage from './struct/Error.js';
import Page from './struct/Page.js';
import Post from './struct/Post.js';
import { db } from './lib/db.js';

const port = Number(process.env.PORT ?? 3000);

const server = app.listen(port, async () => {
    console.log(`Listening on :${port}`);

    await Page.loadComponents();
    await Page.loadFiles();
    await Post.loadTemplate();
    await ErrorPage.loadTemplate();

    console.log(`init complite`);
});

async function shutdown() {
    server.close(async () => {
        await db.end();
        process.exit(0);
    });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
