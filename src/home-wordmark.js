import { calm } from './dom.js';

// The name as a mosaic: the grid of tile kinds comes from the canvas, and the tiles are
// drawn in the theme's two colours. They never quite settle: some swap their symbol, some dim
// or flare, and strays blink on outside the letters. The pointer stirs them up.
export function startWordmark(canvas) {
    if (!canvas) return;
    // empty cells all round the grid, for the strays
    const PAD = 4,
        PATTERNS = 'ABCDEF';
    const grid = canvas.dataset.tiles.split(' ');
    const blank = '.'.repeat(grid[0].length + 2 * PAD);
    const side = '.'.repeat(PAD);
    const rows = [
        ...Array(PAD).fill(blank),
        ...grid.map((row) => side + row + side),
        ...Array(PAD).fill(blank),
    ];
    const cols = blank.length;
    const ctx = canvas.getContext('2d');
    const chance = (n) => {
        const v = Math.sin(n * 127.1) * 43758.5453;
        return v - Math.floor(v);
    };
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const tiles = rows.flatMap((row, j) =>
        [...row].map((kind, i) => ({ kind, i, j })).filter((t) => t.kind !== '.'),
    );
    tiles.forEach((t, n) => {
        t.home = t.kind;
        t.seed = Math.floor(chance(n + 1) * 1000);
        // they turn up all over at once, in no particular order
        t.wait = chance(n + 2) * 0.9;
        t.since = -9;
    });
    // where a stray may appear: empty, but no more than a few cells from a letter
    const margin = rows
        .flatMap((row, j) => [...row].map((kind, i) => ({ kind, i, j })))
        .filter(
            (c) =>
                c.kind === '.' &&
                tiles.some((t) => Math.abs(t.i - c.i) + Math.abs(t.j - c.j) <= PAD),
        );
    let cell = 0,
        base = '',
        paper = '',
        hues = {},
        sprites = new Map(),
        strays = [];
    // the solid letter tiles keep the ink; each pattern has a colour of its own
    const HUES = {
        B: '--pick',
        C: '--reuse',
        D: '--agent',
        E: '--rose',
        F: '--warn',
        f: '--rose',
        e: '--teal',
        3: '--teal',
    };
    let pointer = null,
        from = 0,
        frame = 0,
        ticked = 0,
        visible = true;

    // one tile of a kind, drawn once and then reused
    function sprite(kind, seed) {
        const variant = kind === 'A' ? seed % 14 : seed % 2;
        const key = kind + variant;
        let art = sprites.get(key);
        if (art) return art;
        art = document.createElement('canvas');
        art.width = art.height = cell;
        sprites.set(key, art);
        const p = art.getContext('2d');
        p.scale(cell / 13, cell / 13);
        const ink = hues[kind] || base;
        const fill = (color, alpha = 1) => {
            p.fillStyle = p.strokeStyle = color;
            p.globalAlpha = alpha;
        };
        const square = (color, alpha) => {
            fill(color, alpha);
            p.fillRect(0, 0, 13, 13);
        };
        const shape = (...points) => {
            p.beginPath();
            points.forEach(([x, y], n) => (n ? p.lineTo(x, y) : p.moveTo(x, y)));
            p.fill();
        };
        const dot = (x, y, r) => {
            p.beginPath();
            p.arc(x, y, r, 0, Math.PI * 2);
            p.fill();
        };
        const letter = (char, flip, size) => {
            p.save();
            p.translate(6.5, 7);
            p.scale(flip ? -1 : 1, 1);
            p.font = `700 ${size}px 'JetBrains Mono Variable', monospace`;
            p.textAlign = 'center';
            p.textBaseline = 'middle';
            p.fillText(char, 0, 0);
            p.restore();
        };
        const stripes = (alpha, lean, gap) => {
            fill(ink, alpha);
            p.lineWidth = 1.8;
            for (let k = -13; k < 26; k += gap) {
                p.beginPath();
                p.moveTo(k, 0);
                p.lineTo(k + lean * 13, 13);
                p.stroke();
            }
        };
        if (kind === 'A') {
            square(ink);
            fill(paper);
            letter('PRERdbq'[variant % 7], variant >= 7, 12);
        } else if (kind === 'B') {
            square(ink, 0.08);
            stripes(0.85, variant ? 1 : -1, 5);
        } else if (kind === 'C') {
            square(ink, 0.34);
            stripes(0.3, 1, 4);
            if (variant) {
                fill(ink);
                dot(6.5, 6.5, 5.4);
            }
        } else if (kind === 'D') {
            square(ink, 0.14);
            fill(ink);
            shape([6.5, 1], [10, 6.5], [6.5, 12], [3, 6.5]);
        } else if (kind === 'E') {
            square(ink, 0.23);
            fill(ink);
            letter('✻', false, 12);
        } else if (kind === 'F') {
            square(ink, 0.4);
            fill(ink);
            shape([4, 3], [11, 6.5], [4, 10]);
            fill(paper, 0.85);
            p.fillRect(1, 1, 3, 11);
        } else if (kind === 'f') {
            fill(ink, 0.75);
            for (let k = 0; k < 5; k++)
                dot(
                    6.5 + Math.cos(k * 1.2566 - 1.5) * 4,
                    6.5 + Math.sin(k * 1.2566 - 1.5) * 4,
                    3.1,
                );
            fill(paper);
            dot(6.5, 6.5, 1.5);
        } else {
            fill(ink, 0.75);
            letter(kind === 'e' ? 'E' : '3', variant, 8);
        }
        return art;
    }

    // a new symbol, now and then in another pattern; it finds its own pattern again later
    function swap(tile) {
        tile.seed += 1 + Math.floor(Math.random() * 13);
        if (PATTERNS.includes(tile.home))
            tile.kind = Math.random() < 0.3 ? pick(PATTERNS) : tile.home;
    }

    // a short change of contrast: faded almost away, or flared to solid
    function pulse(tile, time, flare) {
        tile.since = time;
        tile.flare = flare;
        tile.last = 1 + Math.random() * 1.4;
    }

    function stray(time, spot) {
        strays.push({
            i: spot.i,
            j: spot.j,
            kind: pick('AABDEFfe3'),
            seed: Math.floor(Math.random() * 1000),
            born: time,
            life: 1.4 + Math.random() * 2,
        });
    }

    // everything that happens by chance, five or six times a second
    function stir(time) {
        for (let n = 0; n < 5; n++) swap(pick(tiles));
        for (let n = 0; n < 2; n++) pulse(pick(tiles), time, Math.random() < 0.25);
        strays = strays.filter((s) => time - s.born < s.life);
        for (let n = 0; n < 1 && strays.length < 14; n++) stray(time, pick(margin));
        if (!pointer) return;
        const near = (c) => Math.hypot(c.i - pointer[0], c.j - pointer[1]) < 5;
        for (const t of tiles) {
            if (!near(t) || Math.random() > 0.2) continue;
            swap(t);
            pulse(t, time, Math.random() < 0.5);
        }
        const around = margin.filter(near);
        for (let n = 0; n < 2 && around.length; n++) stray(time, pick(around));
    }

    function draw(time) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const put = (t, alpha) => {
            ctx.globalAlpha = alpha;
            ctx.drawImage(sprite(t.kind, t.seed), t.i * cell, t.j * cell);
        };
        for (const t of tiles) {
            const there = Math.min(1, Math.max(0, (time - t.wait) / 0.5));
            if (!there) continue;
            const p = (time - t.since) / t.last;
            const swell = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
            put(t, there * (t.flare ? 1 : 1 - 0.8 * swell));
            if (t.flare && swell) {
                ctx.globalAlpha = 0.7 * swell;
                ctx.fillStyle = hues[t.kind] || base;
                ctx.fillRect(t.i * cell, t.j * cell, cell, cell);
            }
        }
        for (const s of strays)
            put(s, Math.max(0, Math.sin(Math.min(1, (time - s.born) / s.life) * Math.PI)));
        ctx.globalAlpha = 1;
    }

    function loop(now) {
        frame = 0;
        if (!canvas.isConnected) return stop();
        from ||= now;
        const time = (now - from) / 1000;
        if (time - ticked > 0.18) {
            ticked = time;
            stir(time);
        }
        draw(time);
        if (visible) frame = requestAnimationFrame(loop);
    }

    function show() {
        if (!cell) return;
        if (calm.matches) draw(99);
        else if (visible) frame ||= requestAnimationFrame(loop);
    }

    // colours and size are baked into the sprites, so either changing starts them afresh
    function fit() {
        if (!canvas.isConnected) return stop();
        const size = Math.max(4, Math.round((canvas.clientWidth * (devicePixelRatio || 1)) / cols));
        base = getComputedStyle(canvas).color;
        paper = getComputedStyle(document.body).backgroundColor;
        const theme = getComputedStyle(document.documentElement);
        hues = Object.fromEntries(
            Object.entries(HUES).map(([kind, name]) => [kind, theme.getPropertyValue(name).trim()]),
        );
        sprites = new Map();
        if (size !== cell) {
            cell = size;
            canvas.width = cols * cell;
            canvas.height = rows.length * cell;
        }
        show();
    }

    canvas.onpointermove = (event) => {
        const box = canvas.getBoundingClientRect();
        pointer = [
            ((event.clientX - box.left) / box.width) * cols - 0.5,
            ((event.clientY - box.top) / box.height) * rows.length - 0.5,
        ];
    };
    canvas.onpointerleave = () => {
        pointer = null;
    };
    const resized = new ResizeObserver(fit);
    const themed = new MutationObserver(fit);
    const sight = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) show();
    });
    function stop() {
        resized.disconnect();
        themed.disconnect();
        sight.disconnect();
    }
    resized.observe(canvas);
    sight.observe(canvas);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts.ready.then(fit);
}
