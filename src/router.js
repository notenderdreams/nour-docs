import { $, calm, main, pageOf, root } from './dom.js';
import { dialog } from './search.js';

/* Client-side navigation: the shell stays put, only <main> changes. */
const cache = new Map();
const load = (path) => {
    if (!cache.has(path))
        cache.set(
            path,
            fetch(path).then((r) => (r.ok ? r.text() : Promise.reject(r.status))),
        );
    return cache.get(path);
};
let current = pageOf(location.href);
let turn = 0;

async function go(url, onPage, push = true) {
    const to = new URL(url, location.href);
    const path = pageOf(to);
    const mine = ++turn;
    root.classList.remove('side-open');
    if (path !== current) {
        let html;
        try {
            html = await load(path);
        } catch {
            cache.delete(path);
            location.href = to.href;
            return;
        }
        if (mine !== turn) return;
        const next = new DOMParser().parseFromString(html, 'text/html');
        if (!calm.matches) await main.animate({ opacity: [1, 0] }, { duration: 110 }).finished;
        if (mine !== turn) return;
        if (push) history.pushState(null, '', to);
        current = path;
        document.title = next.title;
        main.replaceChildren(...$('main', next).childNodes);
        main.scrollTo({ top: 0, behavior: 'instant' });
        onPage();
        main.focus({ preventScroll: true });
    } else if (push) {
        history.pushState(null, '', to);
    }
    const target = to.hash && document.getElementById(decodeURIComponent(to.hash.slice(1)));
    if (target) target.scrollIntoView();
    else if (!to.hash) main.scrollTo({ top: 0 });
}

// `onPage` runs after each page swap, to set the new page up
export function initRouter(onPage) {
    addEventListener('popstate', () => go(location.href, onPage, false));
    // start fetching a page when the pointer reaches its link
    addEventListener('pointerover', (e) => {
        const a = e.target.closest('a[href]');
        if (a && a.origin === location.origin)
            load(pageOf(a.href)).catch(() => cache.delete(pageOf(a.href)));
    });
    addEventListener('click', (e) => {
        const a = e.target.closest('a[href]');
        if (
            !a ||
            a.target ||
            a.origin !== location.origin ||
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.button
        )
            return;
        e.preventDefault();
        dialog.close();
        go(a.href, onPage);
    });
}
