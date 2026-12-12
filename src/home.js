import { $, $$ } from './dom.js';
import { startFlower } from './flower.js';
import { startExplain } from './home-explain.js';
import { drawGraph, rebuild } from './home-graph.js';
import { startWordmark } from './home-wordmark.js';

/* Homepage behaviour: the example tabs, the rebuild graph, and the animated pieces. */
export function homeReady() {
    startFlower($('.bloom canvas'));
    startWordmark($('.intro .wordmark'));
    selectTab($('.tabs button'));
    // the highlight is measured from text, so measure again once the fonts are in
    document.fonts.ready.then(() => selectTab($('.tabs [aria-selected="true"]')));
    drawGraph();
    startExplain();
}

// The bar glides only when someone picks a tab; measuring again (fonts, resize) just moves it.
function selectTab(tab, glide = false) {
    if (!tab) return;
    const tabs = $$('.tabs button');
    const i = tabs.indexOf(tab);
    tabs.forEach((t, n) => {
        t.setAttribute('aria-selected', n === i);
        t.tabIndex = n === i ? 0 : -1;
    });
    $$('.panel').forEach((p, n) => p.classList.toggle('shown', n === i));
    const slide = $('.tabs i');
    slide.style.transition = glide ? '' : 'none';
    slide.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
    slide.style.width = `${tab.offsetWidth}px`;
    slide.style.height = `${tab.offsetHeight}px`;
}

addEventListener('click', (e) => {
    const file = e.target.closest('[data-file]');
    if (file) rebuild(file);
    const tab = e.target.closest('.tabs button');
    if (tab) selectTab(tab, true);
});
addEventListener('keydown', (e) => {
    const tab = e.target.closest?.('.tabs button');
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!tab || !step) return;
    e.preventDefault();
    const tabs = $$('.tabs button');
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    selectTab(next, true);
    next.focus();
});
addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.features a');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
});
addEventListener('resize', () => selectTab($('.tabs [aria-selected="true"]')));
