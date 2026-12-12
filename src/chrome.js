import { $, EASE, calm, root } from './dom.js';

/* The header's buttons and the sidebar toggle. */

/* Theme change wipes out from the button. */
function toggleTheme(e) {
    const flip = () =>
        (root.dataset.theme = localStorage.theme =
            root.dataset.theme === 'dark' ? 'light' : 'dark');
    if (!document.startViewTransition || calm.matches) return flip();
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(flip).ready.then(() =>
        root.animate(
            {
                clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
            },
            { duration: 500, easing: EASE, pseudoElement: '::view-transition-new(root)' },
        ),
    );
}

export function initChrome() {
    $('.theme').addEventListener('click', toggleTheme);
    $('.menu').addEventListener('click', () => {
        if (matchMedia('(max-width: 860px)').matches) root.classList.toggle('side-open');
        else localStorage.side = root.classList.toggle('side-closed') ? 'closed' : 'open';
    });
    $('.scrim').addEventListener('click', () => root.classList.remove('side-open'));
}
