const section = document.querySelector('#comments');
const list = document.querySelector('#comments-list');
const status = document.querySelector('#comments-status');
const moreButton = document.querySelector('#comments-more');

const form = document.querySelector('#comment-form');
const input = document.querySelector('#comment-input');
const formStatus = document.querySelector('#comment-form-status');

const replyInfo = document.querySelector('#reply-info');
const replyTarget = document.querySelector('#reply-target');
const replyCancel = document.querySelector('#reply-cancel');

const post = location.pathname.split('/').filter(Boolean).at(-1);

let cursor = null;
let loadingPromise = null;
let hasMore = true;
let started = false;
let responseTo = null;

function setReply(id, element) {
    responseTo = id;

    replyTarget.href = `#comment-${id}`;
    replyTarget.textContent = `#${id}`;
    replyInfo.hidden = false;

    input.focus();
}

function cancelReply() {
    responseTo = null;
    replyInfo.hidden = true;
}

replyCancel.addEventListener('click', cancelReply);

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const content = input.value.trim();

    if (!content) {
        input.focus();
        return;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    formStatus.textContent = 'Отправка...';

    try {
        const response = await fetch(
            `/api/posts/${encodeURIComponent(post)}/comments`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    content,
                    responseTo,
                }),
            },
        );

        if (response.status === 401) {
            formStatus.textContent =
                'Для отправки комментария необходимо войти.';
            return;
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        // Если список ещё не загружался, запускаем его.
        if (!started) {
            started = true;
            await loadComments();
        }

        const comment = createComment(data.comment);
        if (!document.getElementById(`comment-${data.comment.id}`)) {
            list.prepend(comment);
        }

        if (cursor === null || data.comment.id > cursor) {
            cursor = data.comment.id;
        }

        input.value = '';
        cancelReply();

        formStatus.textContent = 'Комментарий отправлен.';
    } catch (error) {
        formStatus.textContent = 'Не удалось отправить комментарий.';
    } finally {
        button.disabled = false;
    }
});

function createComment(data) {
    const element = document.createElement('article');
    element.id = `comment-${data.id}`;

    const author = document.createElement('div');
    author.className = 'comment-author';

    const authorName = document.createElement('span');
    authorName.textContent = data.author ?? 'Удалённый пользователь';

    const permalink = document.createElement('a');
    permalink.href = `#comment-${data.id}`;
    permalink.textContent = `#${data.id}`;
    permalink.className = 'comment-id';

    permalink.addEventListener('click', (event) => {
        event.preventDefault();
        navigateToComment(data.id);
    });

    author.append(authorName, ' ', permalink);

    const content = document.createElement('div');
    content.className = 'comment-content';
    content.textContent = data.content ?? 'Комментарий удалён';

    const date = document.createElement('time');
    date.className = 'comment-date';
    date.dateTime = data.createdAt;
    date.textContent = new Date(data.createdAt).toLocaleString('ru-RU');

    element.append(author, content, date);

    if (data.responseTo) {
        const reply = document.createElement('a');
        reply.href = `#comment-${data.responseTo}`;
        reply.textContent = `Ответ на ${data.responseToAuthor ?? 'удалённого пользователя'}#${data.responseTo}`;
        reply.className = 'comment-reply';

        reply.addEventListener('click', (event) => {
            event.preventDefault();
            navigateToComment(data.responseTo);
        });

        element.prepend(reply);
    }

    const replyButton = document.createElement('button');
    replyButton.type = 'button';
    replyButton.textContent = 'Ответить';
    replyButton.addEventListener('click', () => {
        setReply(data.id, element);
    });

    element.append(replyButton);

    return element;
}

function loadComments() {
    if (loadingPromise) return loadingPromise;
    if (!hasMore) return Promise.resolve(false);

    loadingPromise = (async () => {
        moreButton.hidden = true;
        status.textContent = 'Загрузка комментариев...';

        try {
            const url = new URL(
                `/api/posts/${encodeURIComponent(post)}/comments`,
                location.origin,
            );

            if (cursor !== null) {
                url.searchParams.set('before', cursor);
            }

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();

            for (const comment of data.comments) {
                if (!document.getElementById(`comment-${comment.id}`)) {
                    list.append(createComment(comment));
                }
            }

            hasMore = data.hasMore;
            cursor = data.nextCursor;

            status.textContent = hasMore
                ? ''
                : data.comments.length
                  ? 'Все комментарии загружены.'
                  : 'Комментариев пока нет.';

            return true;
        } catch (error) {
            status.textContent = 'Не удалось загрузить комментарии.';
            moreButton.hidden = false;
            return false;
        }
    })();

    return loadingPromise.finally(() => {
        loadingPromise = null;
    });
}

async function navigateToComment(id) {
    let target = document.getElementById(`comment-${id}`);

    while (!target && hasMore) {
        const loaded = await loadComments();

        if (!loaded) break;

        target = document.getElementById(`comment-${id}`);
    }

    if (!target) {
        status.textContent = 'Не удалось найти комментарий.';
        return;
    }

    history.replaceState(null, '', `#comment-${id}`);
    target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
    });
}

moreButton.addEventListener('click', loadComments);

if (location.hash.startsWith('#comment-')) {
    const id = Number(location.hash.slice('#comment-'.length));

    if (Number.isSafeInteger(id) && id > 0) {
        navigateToComment(id);
    }
}

const loader = document.querySelector('#comments-loader');

const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
        loadComments();
    }
});

observer.observe(loader);
