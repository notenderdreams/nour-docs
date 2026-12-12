import { $, $$, calm, svg } from './dom.js';

// Which source feeds which object.
const EDGES = [
    ['math.c', 'math.c'],
    ['math.h', 'math.c'],
    ['math.h', 'main.c'],
    ['main.c', 'main.c'],
    ['text.h', 'main.c'],
    ['text.h', 'text.c'],
    ['text.c', 'text.c'],
];

export function drawGraph() {
    const graph = $('.graph');
    const layer = $('.wires', graph);
    const object = (name) => $(`[data-object="${name}"]`, graph);
    const wires = [
        ...EDGES.map(([from, to]) => ({
            a: $(`[data-file="${from}"]`, graph),
            b: object(to),
            attrs: { 'data-from': from, 'data-to': to },
        })),
        ...$$('[data-object]', graph).map((o) => ({
            a: o,
            b: $('.app', graph),
            attrs: { 'data-link': o.dataset.object },
        })),
    ];
    layer.replaceChildren(
        ...wires.map((w) =>
            svg(
                'g',
                { ...w.attrs, class: 'on done' },
                svg('path', { class: 'track' }),
                svg('path', { class: 'signal', pathLength: '1' }),
            ),
        ),
    );
    // wires run between the node edges, so they are measured again whenever the graph resizes
    const route = () => {
        if (!graph.isConnected) return routing.disconnect();
        // measure every wire, then draw them all, so the graph is laid out once
        const d = wires.map(({ a, b }) => {
            const x1 = a.offsetLeft + a.offsetWidth,
                y1 = a.offsetTop + a.offsetHeight / 2;
            const x2 = b.offsetLeft,
                y2 = b.offsetTop + b.offsetHeight / 2;
            const mid = (x1 + x2) / 2;
            return `M${x1} ${y1}H${mid}V${y2}H${x2}`;
        });
        $$('g', layer).forEach((g, i) => {
            for (const path of g.children) path.setAttribute('d', d[i]);
        });
    };
    const routing = new ResizeObserver(route);
    routing.observe(graph);
    // pointing at a file shows what editing it would reach
    for (const source of $$('.source', graph)) {
        const peek = (on) => {
            for (const g of $$(`g[data-from="${source.dataset.file}"]`, layer)) {
                g.classList.toggle('peek', on);
                object(g.dataset.to).classList.toggle('peek', on);
            }
        };
        source.onpointerenter = source.onfocus = () => peek(true);
        source.onpointerleave = source.onblur = () => peek(false);
    }
    // show one edit unprompted, the first time the graph is on screen
    const sight = new IntersectionObserver(
        ([entry]) => {
            if (!entry.isIntersecting) return;
            sight.disconnect();
            if (!$('.picked', graph)) rebuild($('[data-file="math.h"]', graph));
        },
        { threshold: 0.6 },
    );
    sight.observe(graph);
}

// Which objects each edit recompiles, with the time that build took.
const REBUILDS = {
    '': [[], '11.0 ms'],
    'main.c': [['main.c'], '72.9 ms'],
    'math.c': [['math.c'], '55.3 ms'],
    'text.c': [['text.c'], '54.3 ms'],
    'math.h': [['main.c', 'math.c'], '61.7 ms'],
    'text.h': [['main.c', 'text.c'], '64.5 ms'],
};
const FIRST_BUILD = 1680; // ms, the full build every rebuild is measured against
let build = 0;
function mark(el, state, label = state) {
    el.classList.remove('picked', 'compiling', 'compiled', 'reused');
    if (state) el.classList.add(state);
    const small = $('small', el);
    if (small) small.textContent = label;
}

export async function rebuild(button) {
    const mine = ++build;
    const file = button.dataset.file;
    const [dirty, time] = REBUILDS[file];
    const pause = (ms) => new Promise((done) => setTimeout(done, calm.matches ? 0 : ms));
    const n = dirty.length;
    const objects = $$('[data-object]');
    const app = $('.node.app');
    const wires = $$('.wires g');
    const result = $('.result');
    for (const el of $$('.node')) mark(el, '', '');
    if (file) mark(button, 'picked', 'edited');
    for (const g of wires) g.classList.remove('on', 'done', 'reused');
    result.classList.add('busy');
    $('.now', result).style.setProperty('--w', 0);
    await pause(60);
    if (mine !== build) return;
    for (const g of wires) if (file && g.dataset.from === file) g.classList.add('on');
    await pause(n ? 420 : 0);
    if (mine !== build) return;
    for (const o of objects) mark(o, dirty.includes(o.dataset.object) ? 'compiling' : 'reused');
    await pause(n ? 750 : 200);
    if (mine !== build) return;
    for (const o of objects) if (dirty.includes(o.dataset.object)) mark(o, 'compiled');
    for (const g of wires) {
        if (g.classList.contains('on')) g.classList.add('done');
        if (dirty.includes(g.dataset.link)) g.classList.add('on');
    }
    await pause(n ? 480 : 0);
    if (mine !== build) return;
    for (const g of wires) {
        if (g.classList.contains('on')) g.classList.add('done');
        if (g.dataset.link && !dirty.includes(g.dataset.link)) g.classList.add('reused');
    }
    mark(app, n ? 'compiled' : 'reused', n ? 'linked' : 'cached');
    const ms = parseFloat(time);
    $('.now', result).style.setProperty('--w', Math.max(ms / FIRST_BUILD, 0.02));
    $('.now em', result).textContent = time;
    $('.gain', result).textContent = `${Math.round(FIRST_BUILD / ms)}x faster than a full build`;
    $('.time', result).textContent = time;
    $('.total', result).textContent = n
        ? `${n} compiled, ${3 - n} reused, linked`
        : '3 reused, nothing to do';
    result.classList.remove('busy');
}
