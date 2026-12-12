import { $, $$, calm, el, html } from './dom.js';

/* The CLI page: a command in the table opens a terminal that runs each of its variants in turn,
   typing the command at the prompt and printing its output as a real run printed it. The timeline
   beside it follows along, and picking a step there plays that step alone. Closing cuts it off. */
export function terminal() {
    const box = $('dialog.term');
    if (!box) return;
    const sessions = JSON.parse(box.dataset.sessions);
    const out = $('.out', box),
        dir = $('.dir', box),
        list = $('.runs', box);
    let run = 0;
    const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
    const prompt = (at) => [el('span', { className: 'ps', textContent: `${at} $` }), ' '];
    const caret = () => el('span', { className: 'caret' });
    const print = (...nodes) => {
        const line = el('span', { className: 'ln' }, ...nodes);
        out.append(line, '\n');
        out.scrollTop = out.scrollHeight;
        return line;
    };
    // one step's lines; false if a newer run took over
    async function type(step, mine) {
        for (const l of step.lines) {
            if (mine !== run) return false;
            if (l.h !== undefined) {
                print(html(l.h)).classList.add('in');
                if (!calm.matches) await sleep(l.h ? 60 : 25);
                continue;
            }
            dir.textContent = l.dir;
            const typed = el('span', { className: 'typed' });
            const cursor = caret();
            print(...prompt(l.dir), typed, cursor);
            if (calm.matches) {
                typed.textContent = l.c;
                cursor.remove();
                continue;
            }
            await sleep(380);
            for (const ch of l.c) {
                if (mine !== run) return false;
                typed.textContent += ch;
                await sleep(45);
            }
            // a beat on Enter, as a command takes a moment to answer
            await sleep(350);
            cursor.remove();
        }
        return true;
    }
    // every step from `from` on, or only that one
    async function play(i, from = 0, only = false) {
        const mine = ++run;
        const { steps } = sessions[i];
        box.classList.toggle('solo', steps.length < 2);
        out.replaceChildren();
        const items = steps.map((s, n) =>
            el(
                'li',
                {},
                el(
                    'button',
                    { type: 'button', onclick: () => play(i, n, true) },
                    el('code', { textContent: s.show }),
                    el('span', { textContent: s.label }),
                ),
            ),
        );
        list.replaceChildren(...items);
        const last = only ? from : steps.length - 1;
        for (let n = from; n <= last; n++) {
            items[n].className = 'now';
            items[n].scrollIntoView({ block: 'nearest' });
            if (!(await type(steps[n], mine))) return;
            items[n].className = 'done';
            if (n < last && !calm.matches) await sleep(700);
        }
        dir.textContent = steps[last].end;
        print(...prompt(steps[last].end), caret());
    }
    for (const row of $$('tr[data-run]')) {
        row.onclick = () => {
            box.showModal();
            play(Number(row.dataset.run));
        };
    }
    box.onclose = () => run++;
    box.onclick = (e) => e.target === box && box.close();
    $('.close', box).onclick = () => box.close();
}
