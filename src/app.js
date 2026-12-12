import { $, main } from './dom.js';
import { initChrome } from './chrome.js';
import { homeReady } from './home.js';
import { demo, enter, initCopy } from './motion.js';
import { initNav, markActive } from './nav.js';
import { initRouter } from './router.js';
import { initSearch } from './search.js';
import { terminal } from './terminal.js';
import { buildToc, initToc, resetToc, spy } from './toc.js';

// everything a page needs once its content is in place
function ready() {
    markActive();
    if ($('.home')) {
        resetToc();
        return homeReady();
    }
    buildToc();
    enter();
    demo();
    terminal();
}

initNav();
initToc();
initSearch();
initChrome();
initCopy();
initRouter(ready);

let resizing = 0;
addEventListener('resize', () => {
    resizing ||= requestAnimationFrame(() => {
        resizing = 0;
        markActive();
        spy();
    });
});

ready();
document.fonts.ready.then(() => {
    markActive();
    spy();
});
if (location.hash)
    document
        .getElementById(decodeURIComponent(location.hash.slice(1)))
        ?.scrollIntoView({ behavior: 'instant' });
main.focus({ preventScroll: true });
