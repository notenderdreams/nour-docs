/* A Plumeria pudica branch as braille-dot line art, growing in from the right edge:
 * blooms, buds and the plant's spoon-shaped leaves. Each part is drawn
 * off screen as thin lines, and a dot is lit wherever a line passes under it. The parts are
 * then moved separately, so the branch opens on load, sways, sheds petals and follows the
 * pointer. */
import { calm } from './dom.js';

const WIDE = 100;
const HIGH = 118; // the flower's box in drawing units; the canvas may be wider
// a braille cell: two dots across and four down, set a little apart from the next cell
const CW = WIDE / 70;
const CH = CW * 1.78;
const DOTS_X = [0.28, 0.72];
const DOTS_Y = [0.14, 0.38, 0.62, 0.86];
const FINE = 4; // off-screen pixels per unit
// room around the box, for leaf tips and for everything that sways (style.css matches it)
const EDGE = 10;
const PETAL =
    'M0 0C-16-9-45-34-45-61-45-82-28-95-10-104-6-106-1-106 4-104 27-96 47-80 46-58 45-34 20-11 0 0Z';
// a smooth blade on a short stalk: tapered foot, widest past the middle, then a point
const LEAF = 'M0-8C-9-18-20-38-20-60C-20-80-10-93 0-100C10-93 20-80 20-60C20-38 9-18 0-8Z';
// side veins: where each leaves the midrib, and the blade's half-width a little above it
const VEINS = [
    [24, 11],
    [38, 16],
    [52, 19],
    [66, 19],
    [80, 14],
];
const BUD = 'M0 0C-9-6-10-19 0-32 10-19 9-6 0 0Z';
// seconds each part takes to arrive or open
const GROW = 1.1;
// on a phone the stem's first sweep is off screen or cut off, so the growth starts this far in
const SKIP = 0.4;
const THROAT = [46, 49];
const END_Y = 104;

// the same dot always gets the same grain
const chance = (x, y, salt = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return n - Math.floor(n);
};
const radians = (degrees) => (degrees * Math.PI) / 180;

// the stem's control points, from the throat to just past the right edge
const stemPoints = (end) => [THROAT, [50, 82], [46 + (end - 46) * 0.45, END_Y + 8], [end, END_Y]];
const along = (points, t) =>
    [0, 1].map(
        (i) =>
            (1 - t) ** 3 * points[0][i] +
            3 * (1 - t) ** 2 * t * points[1][i] +
            3 * (1 - t) * t * t * points[2][i] +
            t ** 3 * points[3][i],
    );

// `width` is in drawing units, whatever the pen is scaled by
function line(pen, path, width = 0.7) {
    const { a, b } = pen.getTransform();
    pen.lineWidth = (width * pen.base) / Math.hypot(a, b);
    pen.stroke(new Path2D(path));
}

// A closed shape: it hides what lies under it, then shows only its edge. For the solid
// copy that hides other parts, it is simply filled.
function outline(pen, path, width) {
    if (pen.solid) return pen.fill(new Path2D(path));
    pen.globalCompositeOperation = 'destination-out';
    pen.fill(new Path2D(path));
    pen.globalCompositeOperation = 'source-over';
    line(pen, path, width);
}

// scattered dots, thickest where `at` puts most of them
function stipple(pen, count, radius, at) {
    const { a, b } = pen.getTransform();
    const r = (radius * pen.base) / Math.hypot(a, b);
    for (let i = 0; i < count; i++) {
        const [x, y] = at(chance(i, count), chance(i, count, 1));
        pen.beginPath();
        pen.arc(x, y, r, 0, Math.PI * 2);
        pen.fill();
    }
}

function paintPetal(pen) {
    // small petals are left bare: shading would turn them into blobs
    const { a, b } = pen.getTransform();
    const large = Math.hypot(a, b) / pen.base > 0.3;
    if (!pen.solid && large) {
        // a clear gap around each petal, cut out of the ones underneath
        pen.globalCompositeOperation = 'destination-out';
        pen.lineWidth = 9;
        pen.stroke(new Path2D(PETAL));
        pen.globalCompositeOperation = 'source-over';
    }
    outline(pen, PETAL, large ? 1.1 : 0.8);
    if (pen.solid || !large) return;
    // shading: heavy at the foot and down the side that dips under the next petal
    stipple(pen, 70, 0.42, (u, v) => [(u - 0.5) * 60 * v, -8 - 52 * v * v]);
    stipple(pen, 60, 0.4, (u, v) => [38 - 30 * v * v - 8 * u, -34 - 46 * u]);
}

// five petals, seen a little from the side
function paintBloom(pen, [x, y], size, tilt) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(tilt);
    pen.scale(size, size * 0.93);
    // the first petal comes round again to lie over the last, closing the pinwheel
    [-6, 66, 138, 210, 282, -6].forEach((turn, i) => {
        pen.save();
        if (i === 5) {
            // a touch larger than that petal, to cover its edge line too
            pen.rotate(radians(282));
            pen.scale(1.08, 1.08);
            pen.clip(new Path2D(PETAL));
            pen.scale(1 / 1.08, 1 / 1.08);
            pen.rotate(radians(-282));
        }
        pen.rotate(radians(turn));
        paintPetal(pen);
        pen.restore();
    });
    pen.restore();
    if (pen.solid) return;
    // a crowded throat
    stipple(pen, Math.round(260 * (size / 0.39) ** 2), 0.55, (u, v) => {
        const reach = Math.pow(v, 0.7) * 31 * size;
        return [x + Math.cos(u * Math.PI * 2) * reach, y + Math.sin(u * Math.PI * 2) * reach];
    });
}

function paintLeaf(pen, [x, y], turn, length) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(radians(turn));
    pen.scale(length / 100, length / 100);
    line(pen, 'M0 0L0-10', 0.9);
    outline(pen, LEAF, 0.75);
    if (!pen.solid) {
        line(pen, 'M0-8L0-94', 0.7);
        // small leaves keep only the midrib: side veins would turn them into blobs
        if (length >= 40) {
            for (const [up, w] of VEINS) {
                for (const side of [-1, 1])
                    line(
                        pen,
                        `M0 ${-up}Q${side * w * 0.45} ${-up - 3} ${side * w * 0.8} ${-up - 11}`,
                        0.45,
                    );
            }
        }
    }
    pen.restore();
}

function paintBud(pen, [x, y], turn, size) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(radians(turn));
    pen.scale(size, size);
    outline(pen, BUD, 0.7);
    // the twist of the folded petals
    if (!pen.solid) line(pen, 'M-4-3Q6-14 0-31', 0.55);
    pen.restore();
}

// Everything on the branch, back to front. `base` is what a part turns and unfolds about,
// `sway` how far it turns, `wait` when it opens and `depth` how far it follows the pointer.
function branch(span) {
    const points = stemPoints(span + 6);
    // when the stem's sweep (see `draw`) reaches `x`; inverts the smoothstep it moves by
    const arrive = (x) => {
        const left = Math.min(1, Math.max(0, 1 - (x + EDGE) / (span + EDGE)));
        return GROW * (0.5 - Math.sin(Math.asin(1 - 2 * left) / 3));
    };
    // the flower opens as the stem reaches it, and what hangs beside it just after
    const bloom = arrive(THROAT[0]);
    const leaf = (base, turn, length, wait = arrive(base[0]), depth = 0.7) => ({
        base,
        sway: 0.045,
        wait,
        depth,
        paint: (pen) => paintLeaf(pen, base, turn, length),
    });
    const parts = [
        leaf([55, 52], 62, 56, bloom, 0.3),
        leaf([46, 62], -96, 52, bloom + 0.1, 0.3),
        {
            base: [34, 38],
            sway: 0.05,
            wait: bloom + 0.3,
            depth: 0.4,
            paint(pen) {
                if (!pen.solid) line(pen, 'M40 44Q22 34 14 19', 0.9);
                paintBud(pen, [14, 20], -18, 0.55);
                paintBud(pen, [17, 25], -66, 0.46);
                paintBud(pen, [20, 25], 26, 0.4);
            },
        },
        {
            base: [62, 42],
            sway: 0.035,
            wait: bloom + 0.45,
            depth: 0.5,
            paint(pen) {
                if (!pen.solid) line(pen, 'M54 50Q74 40 83 21', 0.9);
                paintBloom(pen, [83, 20], 0.17, 0.45);
            },
        },
        {
            base: points[3],
            sway: 0,
            wait: 0,
            depth: 0.7,
            points,
            paint(pen) {
                if (pen.solid) return;
                const [a, b, c, d] = points;
                // a thick stalk with a fine one running beside it
                line(pen, `M${a}C${b} ${c} ${d}`, 2.3);
                line(
                    pen,
                    `M${a}C${[b[0] - 6, b[1] + 3]} ${[c[0] - 3, c[1] + 6]} ${[d[0], d[1] + 6]}`,
                    0.6,
                );
            },
        },
        leaf(along(points, 0.24), -118, 46),
        // angled so its tip stays clear of the bottom edge
        leaf(along(points, 0.33), -136, 54),
        leaf(along(points, 0.4), 58, 42),
        leaf(along(points, 0.53), 142, 24),
        leaf(along(points, 0.68), 22, 34),
        {
            base: THROAT,
            sway: 0.022,
            wait: bloom,
            depth: 1,
            flower: true,
            paint: (pen) => paintBloom(pen, THROAT, 0.39, -0.12),
        },
    ];
    // a wide page leaves room for more along the stem
    if (span > 150)
        parts.splice(5, 0, leaf(along(points, 0.82), -34, 30), leaf(along(points, 0.9), 150, 26));
    return parts;
}

// a canvas `k` pixels to the unit, with the part drawn on it
function paintOn(part, canvas, left, top, k, solid) {
    const pen = canvas.getContext('2d', { willReadFrequently: !solid });
    pen.setTransform(k, 0, 0, k, -left, -top);
    pen.base = k;
    pen.solid = solid;
    pen.fillStyle = pen.strokeStyle = '#000';
    pen.lineCap = 'round';
    part.paint(pen);
    return pen;
}

// the dots a part lights
function dots(part, span) {
    const art = document.createElement('canvas');
    art.width = Math.ceil((span + EDGE) * FINE);
    art.height = (HIGH + 2 * EDGE) * FINE;
    const pen = paintOn(part, art, -EDGE * FINE, -EDGE * FINE, FINE, false);
    const data = pen.getImageData(0, 0, art.width, art.height).data;
    const spine = part.points && Array.from({ length: 241 }, (_, i) => along(part.points, i / 240));
    const found = [];
    for (let row = Math.floor(-EDGE / CH); row * CH < HIGH + EDGE; row++) {
        for (let column = Math.floor(-EDGE / CW); column * CW < span; column++) {
            DOTS_Y.forEach((dy, j) =>
                DOTS_X.forEach((dx, i) => {
                    const x = (column + dx) * CW,
                        y = (row + dy) * CH;
                    const px = Math.floor((x + EDGE) * FINE),
                        py = Math.floor((y + EDGE) * FINE);
                    if (
                        px < 0 ||
                        py < 0 ||
                        px >= art.width ||
                        py >= art.height ||
                        data[(py * art.width + px) * 4 + 3] < 120
                    )
                        return;
                    const dot = { x, y, tone: 0.55 + 0.45 * chance(column * 2 + i, row * 4 + j) };
                    if (spine) {
                        let least = Infinity;
                        spine.forEach(([sx, sy], n) => {
                            const d = (sx - x) ** 2 + (sy - y) ** 2;
                            if (d < least) {
                                least = d;
                                dot.at = n / 240;
                            }
                        });
                    }
                    found.push(dot);
                }),
            );
        }
    }
    return found;
}

export function startFlower(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let unit = 0,
        span = 0,
        ink = '',
        parts = [],
        petal = null;
    let frame = 0,
        from = 0,
        flickered = 0,
        visible = true;
    const pointer = { x: 0, y: 0, atX: 0, atY: 0 };

    function put(onto, part, dot, alpha = dot.tone, size = 0.52) {
        onto.fillStyle = ink;
        onto.globalAlpha = alpha;
        onto.beginPath();
        onto.arc(
            dot.x * unit - part.left,
            dot.y * unit - part.top,
            (size * unit) / 2,
            0,
            Math.PI * 2,
        );
        onto.fill();
    }

    // a part's still pictures, no larger than it is: its dots, and the solid shape behind them
    function prepare(part) {
        part.marks = dots(part, span);
        const xs = part.marks.map((m) => m.x),
            ys = part.marks.map((m) => m.y);
        part.left = Math.floor((Math.min(...xs) - 2) * unit);
        part.top = Math.floor((Math.min(...ys) - 2) * unit);
        part.letters = document.createElement('canvas');
        part.solid = document.createElement('canvas');
        part.letters.width = part.solid.width = Math.ceil((Math.max(...xs) + 2) * unit) - part.left;
        part.letters.height = part.solid.height =
            Math.ceil((Math.max(...ys) + 2) * unit) - part.top;
        paintOn(part, part.solid, part.left, part.top, unit, true);
        part.pen = part.letters.getContext('2d');
        for (const m of part.marks) put(part.pen, part, m);
        return part;
    }

    function build() {
        ink = getComputedStyle(canvas).color;
        parts = branch(span).map(prepare);
        // one loose petal, to drop again and again
        petal = prepare({
            paint(pen) {
                pen.translate(14, 18);
                pen.scale(0.14, 0.14);
                paintPetal(pen);
            },
        });
    }

    function turnAbout([x, y], angle, size = 1) {
        ctx.translate(x * unit, y * unit);
        ctx.rotate(angle);
        ctx.scale(size, size);
        ctx.translate(-x * unit, -y * unit);
    }

    // `time` in seconds; null is the still picture
    function draw(time) {
        const still = time === null;
        const stem = parts.find((p) => p.points);
        const end = stem.base;
        const swing = still ? 0 : (1 / (end[0] - THROAT[0])) * Math.sin(time * 0.9);
        const gust = still ? 0 : 1 + 0.6 * Math.sin(time * 0.31) * Math.sin(time * 0.13);
        const bob = still ? 0 : 1.4 * Math.sin(time * 1.3);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(EDGE * unit, EDGE * unit);

        // where each part is now
        function place(part, i) {
            const k = still ? 1 : Math.min(1, Math.max(0, (time - part.wait) / GROW));
            if (!k) return false;
            // the stem follows the pointer slowly; everything on it rides with it
            ctx.translate(pointer.atX * stem.depth * unit, pointer.atY * stem.depth * unit);
            turnAbout(end, swing);
            // the flower runs ahead of the stem (pointer, nod); the stem flexes to close the gap,
            // pinned at its far end, and each part moves by the gap at its own spot on the stem
            const reach = end[0] - THROAT[0];
            const gapX = pointer.atX * (1 - stem.depth),
                gapY = pointer.atY * (1 - stem.depth) + bob;
            if (part.points) {
                ctx.translate(end[0] * unit, 0);
                ctx.transform(1 - gapX / reach, -gapY / reach, 0, 1, 0, 0);
                ctx.translate(-end[0] * unit, 0);
            } else {
                const hold = Math.min(1, Math.max(0, (end[0] - part.base[0]) / reach));
                ctx.translate(gapX * hold * unit, gapY * hold * unit);
            }
            if (part.points) {
                // the stem arrives from the right, ahead of everything on it
                const edge = canvas.width * (1 - k * k * (3 - 2 * k));
                ctx.beginPath();
                ctx.rect(edge - EDGE * unit, -EDGE * unit, canvas.width, canvas.height);
                ctx.clip();
                return true;
            }
            // the rest unfolds with a little overshoot
            const open = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
            const wave = still ? 0 : part.sway * gust * Math.sin(time * 1.15 + i * 1.7);
            turnAbout(
                part.base,
                wave - (part.flower ? (1 - k) ** 2 * 1.4 : 0),
                Math.max(0.001, open),
            );
            return true;
        }

        parts.forEach((part, i) => {
            ctx.save();
            if (place(part, i)) {
                // hide what lies behind, so the lines never tangle
                ctx.globalCompositeOperation = 'destination-out';
                ctx.globalAlpha = 1;
                ctx.drawImage(part.solid, part.left, part.top);
                ctx.globalCompositeOperation = 'source-over';
                ctx.drawImage(part.letters, part.left, part.top);
                // sap: a swelling of the dots that runs from the edge up into the flower
                const sap =
                    part.points && !still && time > 2
                        ? 1.25 - (((time - 2) % 4.5) / 2.2) * 1.5
                        : -1;
                if (sap > -0.1) {
                    for (const m of part.marks) {
                        const near = 1 - Math.abs(m.at - sap) / 0.09;
                        if (near > 0) put(ctx, { left: 0, top: 0 }, m, near, 0.52 + 0.5 * near);
                    }
                }
            }
            ctx.restore();
        });

        // petals come loose, tumble down and drift left
        if (still) return;
        for (let i = 0; i < 4; i++) {
            const age = time - 3 - i * 2.9;
            if (age < 0) continue;
            const life = 9 + i,
                t = (age % life) / life,
                turn = Math.floor(age / life);
            // gone by 70% of the fall, well above the bottom edge
            const alpha = Math.min(1, t * 8, (0.7 - t) * 3.5);
            if (alpha <= 0) continue;
            const x = 22 + 56 * chance(i, turn) - 26 * t + 5 * Math.sin(t * 11 + i),
                y = 58 + 66 * t * (0.4 + 0.6 * t);
            ctx.save();
            ctx.translate(x * unit - petal.left, y * unit - petal.top);
            turnAbout([14, 11], t * 7 * (i % 2 ? 1 : -1) + i);
            ctx.globalCompositeOperation = 'destination-out';
            ctx.globalAlpha = alpha;
            ctx.drawImage(petal.solid, petal.left, petal.top);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha *= 0.85;
            ctx.drawImage(petal.letters, petal.left, petal.top);
            ctx.restore();
        }
    }

    function loop(now) {
        frame = 0;
        // leaving the page removes the canvas, which ends the loop
        if (!canvas.isConnected) return stop();
        from ||= now - (matchMedia('(max-width: 860px)').matches ? SKIP * 1000 : 0);
        pointer.atX += (pointer.x - pointer.atX) * 0.05;
        pointer.atY += (pointer.y - pointer.atY) * 0.05;
        // a few dots twinkle
        if (now - flickered > 110) {
            flickered = now;
            for (let i = 0; i < 60; i++) {
                const part = parts[Math.floor(Math.random() * parts.length)];
                const m = part.marks[Math.floor(Math.random() * part.marks.length)];
                part.pen.clearRect(
                    m.x * unit - part.left - unit * 0.3,
                    m.y * unit - part.top - unit * 0.3,
                    unit * 0.6,
                    unit * 0.6,
                );
                put(part.pen, part, m, 0.25 + 0.75 * Math.random());
            }
        }
        draw((now - from) / 1000);
        if (visible) frame = requestAnimationFrame(loop);
    }

    function show() {
        if (!petal) return;
        if (calm.matches) draw(null);
        else if (visible) frame ||= requestAnimationFrame(loop);
    }

    function rebuild() {
        if (!canvas.isConnected) return stop();
        if (!unit) return;
        build();
        show();
    }

    // the nearer a part, the further it leans away from the pointer
    const follow = (event) => {
        pointer.x = (0.5 - event.clientX / innerWidth) * 3;
        pointer.y = (0.5 - event.clientY / innerHeight) * 2;
    };
    const resized = new ResizeObserver(() => {
        const ratio = devicePixelRatio || 1;
        const width = Math.round(canvas.clientWidth * ratio),
            height = Math.round(canvas.clientHeight * ratio);
        if (!width || !height || (width === canvas.width && height === canvas.height)) return;
        canvas.width = width;
        canvas.height = height;
        unit = height / (HIGH + 2 * EDGE);
        span = width / unit - EDGE;
        rebuild();
    });
    const sight = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) show();
    });
    // the ink is a theme colour, so a theme switch needs a repaint
    const themed = new MutationObserver(rebuild);
    function stop() {
        resized.disconnect();
        sight.disconnect();
        themed.disconnect();
        removeEventListener('pointermove', follow);
    }
    addEventListener('pointermove', follow, { passive: true });
    resized.observe(canvas);
    sight.observe(canvas);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
