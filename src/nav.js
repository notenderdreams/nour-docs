import { $, $$, pageOf } from './dom.js';

/* Sidebar highlights: one slides to the current page, a fainter one follows the pointer. */
const nav = $('.side nav');
const pill = $('.pill.current', nav);
const hover = $('.pill.hover', nav);

function place(el, a) {
    const shown = a && !a.closest('.group.closed');
    el.style.opacity = shown ? 1 : 0;
    if (!shown) return;
    el.style.transform = `translateY(${a.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop}px)`;
    el.style.height = `${a.offsetHeight}px`;
}

function setGroup(group, closed) {
    group.classList.toggle('closed', closed);
    $('.group-head', group).setAttribute('aria-expanded', !closed);
}

export function markActive() {
    for (const a of $$('a.nav'))
        a.classList.toggle('active', pageOf(a.href) === pageOf(location.href));
    const active = $('a.nav.active');
    // arriving on a page always opens the group that holds it
    if (active) setGroup(active.closest('.group'), false);
    place(pill, active);
}

export function initNav() {
    /* Collapsible groups, remembered between visits. */
    const closedGroups = new Set(JSON.parse(localStorage.groups || '[]'));
    for (const group of $$('.group')) {
        setGroup(group, closedGroups.has(group.dataset.group));
        $('.group-head', group).onclick = () => {
            const closed = !group.classList.contains('closed');
            setGroup(group, closed);
            closedGroups[closed ? 'add' : 'delete'](group.dataset.group);
            localStorage.groups = JSON.stringify([...closedGroups]);
            hover.style.opacity = 0;
        };
    }
    // the highlight follows its link while a group above it opens or closes
    const follow = new ResizeObserver(() => place(pill, $('a.nav.active')));
    for (const group of $$('.group')) follow.observe(group);
    // transitions start only now, so remembered groups do not animate shut on load
    requestAnimationFrame(() => nav.classList.add('ready'));
    nav.addEventListener('pointerover', (e) => {
        const a = e.target.closest('a.nav');
        if (a) place(hover, a);
    });
    nav.addEventListener('pointerleave', () => place(hover, null));
}
