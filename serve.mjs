import { watch } from 'node:fs';
import { REPO } from './generator/pages.mjs';

const root = import.meta.dir;
const dist = `${root}/dist`;
// `--watch`: rebuild on any source change and reload open pages
const live = process.argv.includes('--watch');
const clients = new Set();
const enc = new TextEncoder();
const send = (text) => clients.forEach((c) => c.enqueue(enc.encode(text)));
const reloader = '<script>new EventSource("/__reload").onmessage=()=>location.reload()</script>';

// one line per event: time, event, detail. Colour is a light touch and off when piped
const tint = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (tint ? `\x1b[${code}m${text}\x1b[0m` : text);
const log = (event, code, detail) => {
    const time = new Date().toTimeString().slice(0, 8);
    console.log(`${paint(2, time)}  ${paint(code, event.padEnd(9))}${detail}`);
};

const server = Bun.serve({
    hostname: process.env.HOST ?? '0.0.0.0',
    port: process.env.PORT ?? 6687,
    idleTimeout: 0,
    async fetch(req) {
        // URL parsing has already collapsed any "..", and the path is never decoded.
        const path = new URL(req.url).pathname;
        if (live && path === '/__reload') {
            let client;
            return new Response(
                new ReadableStream({
                    start: (c) => clients.add((client = c)),
                    cancel: () => clients.delete(client),
                }),
                { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } },
            );
        }
        const file = Bun.file(dist + (path.endsWith('/') ? `${path}index.html` : path));
        if (!(await file.exists())) return new Response('Not found', { status: 404 });
        if (!live) return new Response(file);
        const headers = { 'cache-control': 'no-store' };
        return file.type.startsWith('text/html')
            ? new Response((await file.text()).replace('</body>', `${reloader}</body>`), {
                  headers: { ...headers, 'content-type': file.type },
              })
            : new Response(file, { headers });
    },
});
const lan = Object.values((await import('node:os')).networkInterfaces())
    .flat()
    .find((i) => i.family === 'IPv4' && !i.internal)?.address;
console.log(
    `\nnour docs serving on\n  ${paint(36, `http://localhost:${server.port}`)}${lan ? `\n  ${paint(36, `http://${lan}:${server.port}`)}  (Wi-Fi)` : ''}${live ? '' : paint(2, '  (static, no reload)')}\n`,
);

if (live) {
    log('watching', '2;36', 'content, src, generator  (Ctrl+C to stop)');
    const tabs = () =>
        clients.size ? `${clients.size} tab${clients.size > 1 ? 's' : ''}` : 'no tabs open';

    const pending = new Set();
    let building = false,
        again = false,
        timer;
    const build = async () => {
        if (building) return (again = true);
        building = true;
        const files = [...pending];
        pending.clear();
        if (files.length)
            log(
                'change',
                '2;33',
                files.length > 1 ? `${files[0]} (+${files.length - 1} more)` : files[0],
            );
        const start = performance.now();
        const run = Bun.spawn(['bun', 'generator/index.mjs'], {
            cwd: root,
            stdout: 'pipe',
            stderr: 'pipe',
        });
        const [out, err] = await Promise.all([
            new Response(run.stdout).text(),
            new Response(run.stderr).text(),
        ]);
        const took = `${Math.round(performance.now() - start)}ms`;
        if ((await run.exited) === 0) {
            log('built', 32, `${out.trim().replace(/^built /, '')}  ${paint(2, took)}`);
            if (files.length) log('reload', '2;36', tabs());
            send('data: reload\n\n');
        } else {
            log('error', 31, `build failed  ${paint(2, took)}`);
            console.error(paint(2, err.trim().replace(/^/gm, '          ')));
        }
        building = false;
        if (again) ((again = false), build());
    };
    // the docs that come from the nour repo are sources too; Bun has no watcher of its own, and a
    // missing folder (no nour checkout) just throws
    for (const dir of ['content', 'src', 'generator', `${REPO}/docs`]) {
        try {
            watch(dir, { recursive: true }, (_, name) => {
                if (!name || name.startsWith('.') || name.endsWith('~')) return;
                pending.add(`${dir}/${name}`);
                clearTimeout(timer);
                timer = setTimeout(build, 80);
            });
        } catch {}
    }
    setInterval(() => send(': ping\n\n'), 15000);
    build();
}
