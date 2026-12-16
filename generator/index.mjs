// Static docs build. Guides come straight from the nour repo, so they never drift.
import { $ } from 'bun';
import { REPO, FROM_REPO, PAGES, file } from './pages.mjs';
import { marked, plain, resetIds } from './markdown.mjs';
import { sidebar } from './sidebar.mjs';
import { withTerminal } from './cli.mjs';
import { explorer, explain, explainSteps } from './home.mjs';

const shell = await Bun.file('src/shell.html').text();
const search = [];

await $`rm -rf dist`;

for (const [i, page] of PAGES.entries()) {
    let md = await Bun.file(
        FROM_REPO.has(page.slug) ? `${REPO}/docs/${page.slug}.md` : `content/${page.slug}.md`,
    ).text();
    // Pointers to local, gitignored specs mean nothing to a reader of the site.
    md = md.replace(/^The requirements are in `\.scratch\/.*\n/gm, '');
    resetIds();
    let body = marked.parse(md);
    if (page.slug === 'cli') body = withTerminal(body);

    for (const part of body.split(/(?=<h[1-3] id=")/)) {
        const m = part.match(/^<h[1-3] id="([^"]+)">(.*?)<\/h[1-3]>/s);
        if (!m) continue;
        search.push({
            page: page.label,
            title: plain(m[2]),
            url: `${file(page.slug)}#${m[1]}`,
            text: plain(part.slice(m[0].length).replace(/<figcaption>.*?<\/figcaption>/gs, ''))
                .replace(/\s+/g, ' ')
                .trim(),
        });
    }

    const pager = [
        [PAGES[i - 1], 'prev', 'Previous'],
        [PAGES[i + 1], 'next', 'Next'],
    ]
        .map(([p, cls, word]) =>
            p
                ? `<a class="${cls}" href="${file(p.slug)}"><small>${word}</small><span>${p.label}</span></a>`
                : '',
        )
        .join('');
    const content = `<article data-md="${page.slug}.md"${FROM_REPO.has(page.slug) ? ` data-source="https://github.com/notenderdreams/nour/blob/main/docs/${page.slug}.md"` : ''}><p class="kicker">${page.group}</p>${body}<nav class="pager">${pager}</nav></article>
<aside class="toc" aria-label="On this page"></aside>`;
    await Bun.write(
        `dist/${file(page.slug)}`,
        shell
            .replace('{{title}}', () => `${page.label} · Nour`)
            .replace('{{sidebar}}', () => sidebar)
            .replace('{{content}}', () => content),
    );
    await Bun.write(`dist/${page.slug}.md`, md);
}

const wordmark = await Bun.file('src/wordmark.html').text();
const home = (await Bun.file('src/home.html').text())
    .replace('{{explorer}}', () => explorer)
    .replace('{{explain}}', () => explain)
    .replace('{{steps}}', () => explainSteps)
    .replace('{{wordmark}}', () => wordmark);
await Bun.write(
    'dist/index.html',
    shell
        .replace('{{title}}', () => 'Nour · A C build system')
        .replace('{{sidebar}}', () => sidebar)
        .replace('{{content}}', () => home),
);

await Bun.write('dist/search.json', JSON.stringify(search));
// the browser's files: the stylesheet, the logo and every script
const scripts = await Array.fromAsync(new Bun.Glob('*.js').scan('src'));
for (const name of ['style.css', 'logo.svg', ...scripts])
    await Bun.write(`dist/${name}`, await Bun.file(`src/${name}`).bytes());
for (const name of ['geist', 'jetbrains-mono'])
    await Bun.write(
        `dist/fonts/${name}.woff2`,
        await Bun.file(
            `node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`,
        ).bytes(),
    );
console.log(`built ${PAGES.length} pages, ${search.length} sections`);
