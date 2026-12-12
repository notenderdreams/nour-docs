import { watch, existsSync } from 'node:fs';
import { REPO } from './generator/pages.mjs';

const root = import.meta.dir;
const dist = `${root}/dist`;
// `--watch`: rebuild on any source change and reload open pages
const live = process.argv.includes('--watch');
const clients = new Set();
const enc = new TextEncoder();
const send = (text) => clients.forEach((c) => c.enqueue(enc.encode(text)));
const reloader = '<script>new EventSource("/__reload").onmessage=()=>location.reload()</script>';

const server = Bun.serve({
    hostname: 'localhost',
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
console.log(`http://localhost:${server.port}`);

if (live) {
    let building = false,
        again = false,
        timer;
    const build = async () => {
        if (building) return (again = true);
        building = true;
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
        if ((await run.exited) === 0) {
            console.log(`${out.trim()} in ${Math.round(performance.now() - start)}ms, reloading`);
            send('data: reload\n\n');
        } else console.error(`build failed:\n${err}`);
        building = false;
        if (again) ((again = false), build());
    };
    // the docs that come from the nour repo are sources too
    for (const dir of ['content', 'src', 'generator', `${REPO}/docs`])
        if (existsSync(dir))
            watch(
                dir,
                { recursive: true },
                () => (clearTimeout(timer), (timer = setTimeout(build, 80))),
            );
    setInterval(() => send(': ping\n\n'), 15000);
    build();
}
