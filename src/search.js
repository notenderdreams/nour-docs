import { $, $$, el, main } from './dom.js';

/* Search */
export const dialog = $('dialog.search');
const input = $('input', dialog);
const list = $('ul', dialog);
let index,
    picked = 0;

// `text` as pieces, with every match of `words` wrapped in <mark>
const lit = (text, words) => {
    if (!words.length) return [text];
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return text
        .split(new RegExp(`(${escaped.join('|')})`, 'gi'))
        .map((part, i) => (i % 2 ? el('mark', { textContent: part }) : part));
};

function results() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = (index ?? [])
        .map((s) => {
            const title = `${s.page} ${s.title}`.toLowerCase();
            const all = `${title} ${s.text.toLowerCase()}`;
            if (!words.every((w) => all.includes(w))) return null;
            return { ...s, score: words.filter((w) => title.includes(w)).length };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
    list.replaceChildren(
        ...(hits.length
            ? hits.map((s) => {
                  const at = words.length
                      ? Math.max(0, s.text.toLowerCase().indexOf(words[0]) - 30)
                      : 0;
                  return el(
                      'li',
                      {},
                      el(
                          'a',
                          { href: s.url },
                          el('small', { textContent: s.page }),
                          el('b', {}, ...lit(s.title, words)),
                          el('span', {}, ...lit(s.text.slice(at, at + 100), words)),
                      ),
                  );
              })
            : [el('li', { className: 'empty', textContent: 'No results' })]),
    );
    pick(0);
}

function pick(n) {
    const items = $$('a', list);
    picked = items.length ? (n + items.length) % items.length : 0;
    items.forEach((a, i) => a.classList.toggle('picked', i === picked));
    items[picked]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

export async function openSearch() {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    index ??= await (await fetch('search.json')).json();
    results();
}

export function initSearch() {
    input.addEventListener('input', results);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            pick(picked + (e.key === 'ArrowDown' ? 1 : -1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            $('a.picked', list)?.click();
        }
    });
    list.addEventListener('pointermove', (e) => {
        const a = e.target.closest('a');
        if (a) pick($$('a', list).indexOf(a));
    });
    addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            dialog.open ? dialog.close() : openSearch();
        } else if (e.key === '/' && !dialog.open) {
            e.preventDefault();
            openSearch();
        } else if (
            (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
            !(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) &&
            // only while the page itself has focus, so code blocks can still scroll sideways
            (document.activeElement === main || document.activeElement === document.body)
        ) {
            $(e.key === 'ArrowLeft' ? '.pager .prev' : '.pager .next')?.click();
        }
    });
    // a click on the backdrop closes it
    dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
    $('.search-open').addEventListener('click', openSearch);
}
