import { $, $$, el, main, svg } from './dom.js';

/* Table of contents: a rail that bends with heading depth, lit along the sections on screen. */
let heads = [];

const rail = (...classes) =>
    svg('svg', { class: ['rail', ...classes].join(' '), 'aria-hidden': 'true' }, svg('path'));

export function buildToc() {
    const toc = $('.toc');
    heads = $$('article h2, article h3').filter((h) => !h.closest('.steps'));
    watch.disconnect();
    for (const steps of $$('.steps')) watch.observe(steps);
    if (!heads.length) return spy();
    const list = el('div', { className: 'list' }, rail(), rail('lit'));
    for (const h of heads) {
        const a = el('a', { href: `#${h.id}`, textContent: h.textContent });
        a.dataset.depth = h.tagName[1];
        list.append(a);
    }
    toc.replaceChildren(
        el('p', {}, 'On this page', el('span', { className: 'read' }, el('i'), el('b'))),
        list,
        el('button', {
            className: 'top',
            textContent: '↑ Back to top',
            onclick: () => main.scrollTo({ top: 0 }),
        }),
    );
    // Redraw whenever the list changes size: fonts arriving, window or sidebar resizing.
    watch.observe(list);
}

// leaving a page that has headings for one that has none
export function resetToc() {
    heads = [];
    watch.disconnect();
}

function drawRail() {
    const links = $$('.toc a');
    const d = links
        .map((a, i) => {
            const x = a.dataset.depth === '3' ? 13 : 1;
            return `${i ? 'L' : 'M'}${x} ${a.offsetTop + 6}L${x} ${a.offsetTop + a.offsetHeight - 6}`;
        })
        .join('');
    for (const path of $$('.rail path')) path.setAttribute('d', d);
}

const watch = new ResizeObserver(() => {
    drawRail();
    spy();
});

/* The step line fills as you read, lighting each number it passes. */
function fillSteps(done) {
    const view = main.getBoundingClientRect();
    // the reading line drops to the bottom edge as the page runs out, so the last step is reachable
    const line = view.top + view.height * (0.45 + 0.55 * done);
    // measure every list first, then write, so the page is laid out once
    const measured = $$('.steps').map((steps) => {
        const heads = $$('h3', steps);
        return {
            steps,
            heads,
            nodes: heads.map((h) => h.offsetTop + 10),
            reading: line - steps.getBoundingClientRect().top,
        };
    });
    for (const { steps, heads, nodes, reading } of measured) {
        const now = nodes.findLastIndex((y) => y <= reading);
        heads.forEach((h, i) => {
            h.classList.toggle('reached', i <= now);
        });
        const span = nodes.at(-1) - nodes[0];
        steps.style.setProperty('--from', `${nodes[0]}px`);
        steps.style.setProperty('--span', `${span}px`);
        steps.style.setProperty('--fill', `${Math.min(Math.max(reading - nodes[0], 0), span)}px`);
    }
}

export function spy() {
    const room = main.scrollHeight - main.clientHeight;
    const done = room > 0 ? Math.min(main.scrollTop / room, 1) : 0;
    fillSteps(room > 0 ? done : 1);
    const links = $$('.toc a');
    if (!heads.length || !links.length) return;

    // A section runs from its heading to the next one; light every section on screen.
    const view = main.getBoundingClientRect();
    const tops = heads.map((h) => h.getBoundingClientRect().top);
    const end = $('.pager').getBoundingClientRect().top;
    const seen = tops.map(
        (top, i) => top < view.bottom - 80 && (tops[i + 1] ?? end) > view.top + 80,
    );
    let first = seen.indexOf(true);
    let last = seen.lastIndexOf(true);
    if (first < 0) first = last = tops[0] > view.top ? 0 : heads.length - 1;
    links.forEach((a, i) => a.classList.toggle('active', i >= first && i <= last));

    const list = $('.toc .list');
    const from = links[first].offsetTop;
    const to = links[last].offsetTop + links[last].offsetHeight;
    $('.rail.lit').style.clipPath = `inset(${from}px 0 ${list.offsetHeight - to}px 0)`;

    const percent = room > 0 ? Math.round(done * 100) : 100;
    $('.read').style.setProperty('--done', `${percent}%`);
    $('.read b').textContent = `${percent}%`;
    const toc = $('.toc');
    toc.classList.toggle('scrolled', main.scrollTop > 300);
    // keep the lit part visible in a long list
    const at = links[first].offsetTop + list.offsetTop;
    if (at < toc.scrollTop || at > toc.scrollTop + toc.clientHeight - 60)
        toc.scrollTo({ top: at - 60 });
}

export function initToc() {
    // scroll and resize fire many times a frame; measure at most once per frame
    let spying = 0;
    main.addEventListener(
        'scroll',
        () => {
            spying ||= requestAnimationFrame(() => {
                spying = 0;
                spy();
            });
        },
        { passive: true },
    );
}
