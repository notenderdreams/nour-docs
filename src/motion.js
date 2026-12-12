import { $, $$, EASE, calm } from './dom.js';

/* Blocks rise in one after another. */
export function enter() {
    if (calm.matches) return;
    $$('article > *')
        .slice(0, 14)
        .forEach((el, i) => {
            el.animate(
                [
                    { opacity: 0, transform: 'translateY(10px)', filter: 'blur(4px)' },
                    { opacity: 1, transform: 'none', filter: 'blur(0)' },
                ],
                { duration: 450, delay: i * 35, easing: EASE, fill: 'backwards' },
            );
        });
}

/* The command is typed, then its output arrives line by line. */
export function demo() {
    if (calm.matches) return;
    const [command, ...output] = $$('.demo .line');
    if (!command) return;
    const typing = command.textContent.length * 70;
    command.animate(
        { clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] },
        {
            duration: typing,
            delay: 400,
            easing: `steps(${command.textContent.length})`,
            fill: 'backwards',
        },
    );
    output.forEach((line, i) =>
        line.animate(
            { opacity: [0, 1], transform: ['translateY(4px)', 'none'] },
            { duration: 250, delay: 700 + typing + i * 220, easing: EASE, fill: 'backwards' },
        ),
    );
}

export function flash(button, text) {
    const old = button.textContent;
    button.classList.add('done');
    if (text) button.textContent = text;
    setTimeout(() => {
        button.classList.remove('done');
        if (text) button.textContent = old;
    }, 1400);
}

// the copy button on a code block
export function initCopy() {
    addEventListener('click', (e) => {
        const copy = e.target.closest('button.copy');
        if (!copy) return;
        navigator.clipboard
            .writeText($('pre', copy.closest('figure')).textContent)
            .then(() => flash(copy));
    });
}
