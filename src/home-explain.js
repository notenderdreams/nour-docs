import { $, $$, EASE, calm, html, svg } from './dom.js';

// "How it works": the input file on the left, and on the right an empty frame for the output. A wire
// runs from each input line to the line it became, and that line appears as the wire lands; then
// the lines nour added, then the rest. Moving on slides the output across to become the next input.
// It plays through once when it comes into view; any step can be picked.
// After a step's last line has landed, how long it stays before the next step starts.
const HOLD_MS = 1500;
export function startExplain() {
    const box = $('.explain');
    if (!box) return;
    const steps = JSON.parse(box.dataset.steps);
    const stage = $('.stage', box),
        links = $('.links', box),
        caption = $('.caption', box);
    const panes = $$('.pane', box),
        ticks = $$('.ticks [role=tab]', box);
    const verb = $('.gutter b', box),
        tool = $('.gutter small', box);
    const lines = panes.map((p) => $$('.line', p));
    let now = -1,
        timer = 0,
        later = [];
    const wait = (fn, ms) => later.push(setTimeout(fn, calm.matches ? 0 : ms));
    const reveal = (line) => {
        line.classList.remove('hide');
        line.classList.add('in');
    };
    function addWire(i, x, y, quick) {
        const base = stage.getBoundingClientRect(),
            a = panes[i].getBoundingClientRect(),
            b = panes[i + 1].getBoundingClientRect();
        const mid = (line) => {
            const r = line.getBoundingClientRect();
            return r.top + r.height / 2 - base.top;
        };
        const x1 = a.right - base.left,
            y1 = mid(lines[i][x]);
        const x2 = b.left - base.left,
            y2 = mid(lines[i + 1][y]);
        const bend = (x2 - x1) / 2;
        const path = svg('path', {
            d: `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`,
            pathLength: '1',
        });
        if (quick) path.classList.add('quick');
        links.append(path);
    }
    function play(i) {
        const s = steps[i],
            from = lines[i],
            to = lines[i + 1];
        const shown = new Set();
        let t = 900;
        for (const [x, y] of s.links) {
            wait(() => {
                from[x].classList.add('hit');
                addWire(i, x, y, false);
            }, t);
            wait(() => {
                to[y].classList.add('hit');
                reveal(to[y]);
            }, t + 480);
            shown.add(y);
            t += 320;
        }
        t += 700;
        for (const n of s.adds) {
            wait(() => {
                to[n].classList.add('add');
                reveal(to[n]);
            }, t);
            shown.add(n);
            t += 160;
        }
        t += 200;
        to.forEach((line, n) => {
            if (shown.has(n)) return;
            wait(() => reveal(line), t);
            t += 50;
        });
        // the last reveal starts 50ms back and takes 600ms
        return t + 550;
    }
    function show(i, auto) {
        // left the homepage mid-play: let the rest of the timers fall away
        if (!box.isConnected) return;
        // stacked on a phone the panes don't slide sideways, so the output rises into the input's place
        const rise =
            now >= 0 &&
            i === now + 1 &&
            !calm.matches &&
            getComputedStyle(stage).flexDirection === 'column'
                ? panes[i].getBoundingClientRect().top
                : null;
        now = i;
        clearTimeout(timer);
        later.forEach(clearTimeout);
        later = [];
        links.replaceChildren();
        for (const list of lines)
            for (const l of list) l.classList.remove('hit', 'add', 'in', 'hide');
        for (const l of lines[i + 1]) l.classList.add('hide');
        panes.forEach((p, n) => {
            p.className = `pane ${n === i ? 'l' : n === i + 1 ? 'r' : n < i ? 'past' : 'next'}`;
        });
        if (rise !== null) {
            const dy = rise - panes[i].getBoundingClientRect().top;
            panes[i].animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: 700, easing: EASE });
            panes[i + 1].animate(
                { opacity: [0, 1], translate: ['0 40px', '0 0'] },
                { duration: 600, delay: 250, easing: EASE, fill: 'backwards' },
            );
        }
        box.classList.toggle('auto', auto);
        ticks.forEach((t, n) => {
            t.classList.toggle('done', n < i);
            t.classList.remove('run');
            t.setAttribute('aria-selected', n === i);
        });
        verb.textContent = steps[i].verb;
        tool.textContent = steps[i].tool;
        caption.replaceChildren(html(steps[i].text));
        caption.classList.remove('fresh');
        void caption.offsetWidth;
        caption.classList.add('fresh');
        // a step may set its own length; otherwise it holds a moment after its last line lands
        const end = play(i),
            stay = steps[i].stay ?? end + HOLD_MS;
        if (!auto) return;
        ticks[i].style.setProperty('--stay', `${stay}ms`);
        ticks[i].classList.add('run');
        if (i < steps.length - 1) timer = setTimeout(() => show(i + 1, true), stay);
        else timer = setTimeout(() => box.classList.remove('auto'), stay);
    }
    ticks.forEach((t, n) => {
        t.onclick = () => show(n, false);
    });
    $('.replay', box).onclick = () => show(0, true);
    // every visit to the homepage runs this again, so the old page's listener must go
    let redraw = 0;
    const rewire = () => {
        if (!box.isConnected) return removeEventListener('resize', rewire);
        if (now < 0) return;
        redraw ||= requestAnimationFrame(() => {
            redraw = 0;
            links.replaceChildren();
            for (const [x, y] of steps[now].links)
                if (lines[now + 1][y].classList.contains('in')) addWire(now, x, y, true);
        });
    };
    addEventListener('resize', rewire);
    new IntersectionObserver(
        ([entry], watcher) => {
            if (!entry.isIntersecting) return;
            watcher.disconnect();
            show(0, true);
        },
        { threshold: 0.45 },
    ).observe(stage);
}
