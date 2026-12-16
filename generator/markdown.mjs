// Markdown to HTML, with syntax highlighting. Dark theme colours come from OV1's code editor.
import { Marked } from 'marked';
import { createHighlighter, bundledThemes } from 'shiki';
import { PAGES, file } from './pages.mjs';

const LANGS = ['c', 'sh', 'lua', 'toml', 'json', 'text'];
// Terminal output and session logs (unlabeled, text, terminal, output, session fences).
const consoleLang = {
    name: 'console',
    scopeName: 'source.console',
    patterns: [
        { match: '^\\s*#.*$', name: 'comment.line.console' },
        {
            match: '^(\\s*)(\\$)(\\s+)(\\S+)',
            captures: {
                2: { name: 'keyword.operator.console' },
                4: { name: 'entity.name.function.console' },
            },
        },
        { match: '✓|\\b(?:ok|passed|PASS)\\b', name: 'string.ok.console' },
        { match: '✗|\\b(?:failed?|error|FAIL)\\b', name: 'invalid.illegal.console' },
        {
            match: '\\b(?:fetch|compiled|reused|linked|nour)\\b',
            name: 'entity.name.function.console',
        },
        { match: '"[^"]*"', name: 'string.quoted.console' },
        { match: '\\b\\d[\\d.]*(?:\\s?(?:MiB|KiB|GiB|ms|s|%))?', name: 'constant.numeric.console' },
        { match: '[\\w.-]+/[\\w./-]*', name: 'support.type.console' },
        { match: '·|->|→', name: 'punctuation.console' },
    ],
};
// manifests are often fenced as c
const MANIFEST =
    /^\s*(?:Executable|Library|Test|Project|Git|Toolchain|Action|Module|Profile)\s+\w+\s*=/m;
const CONSOLE = ['text', 'terminal', 'output', 'session'];
// Dark syntax colours from OV1's code editor; comments are lightened so they stay readable.
const token = (foreground, ...scope) => ({ scope, settings: { foreground } });
const ov1 = {
    name: 'ov1',
    type: 'dark',
    colors: { 'editor.background': '#1f1f1f', 'editor.foreground': '#a9b1d6' },
    tokenColors: [
        token('#7a82a8', 'comment', 'punctuation.definition.comment'),
        token('#bb9af7', 'keyword', 'storage'),
        token('#f7768e', 'invalid'),
        token('#9ece6a', 'string'),
        token('#7aa2f7', 'entity.name.function', 'support.function'),
        token('#0db9d7', 'entity.name.type', 'storage.type', 'support.type'),
        token('#ff9e64', 'constant'),
        token('#c0caf5', 'variable'),
        token('#89ddff', 'punctuation', 'keyword.operator'),
        // the nour manifest language (generator/nour.tmLanguage.json)
        token('#bb9af7', 'storage.type.nour'),
        token('#7dcfff', 'variable.other.property.nour'),
        token('#e0af68', 'variable.other.reference.nour', 'keyword.operator.reference.nour'),
        token('#ff9e64', 'constant.language.nour', 'constant.numeric.nour'),
        token('#73daca', 'variable.parameter.nour'),
        token('#7a82a8', 'comment.line.documentation.nour'),
        token('#bb9af7', 'keyword.control.directive.nour'),
    ],
};
const githubLight = (await bundledThemes['github-light']()).default;
const light = {
    ...githubLight,
    name: 'github-light-nour',
    tokenColors: [
        ...githubLight.tokenColors,
        token(
            '#d73a49',
            'storage.type.nour',
            'keyword.control.directive.nour',
            'keyword.operator.nour',
        ),
        token('#6f42c1', 'entity.name.type.nour', 'support.function.nour'),
        token(
            '#005cc5',
            'variable.other.property.nour',
            'constant.language.nour',
            'constant.numeric.nour',
        ),
        token('#e36209', 'variable.other.reference.nour', 'keyword.operator.reference.nour'),
        token('#22863a', 'variable.parameter.nour'),
        token('#032f62', 'string.quoted.double.nour', 'string.quoted.other.nour'),
        token(
            '#6a737d',
            'comment.line.documentation.nour',
            'comment.line.double-slash.nour',
            'comment.block.nour',
        ),
        token('#24292e', 'punctuation.nour'),
    ],
};
const nour = await Bun.file(new URL('./nour.tmLanguage.json', import.meta.url)).json();
export const hl = await createHighlighter({
    themes: [light, ov1],
    langs: [...LANGS, nour, consoleLang],
});
export const esc = (s) =>
    s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const plain = (html) =>
    html
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');

let ids;
// each page numbers its own headings
export const resetIds = () => {
    ids = new Set();
};
export const marked = new Marked({
    renderer: {
        heading({ tokens, depth }) {
            const html = this.parser.parseInline(tokens);
            let id =
                plain(html)
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '') || 'section';
            for (let base = id, n = 2; ids.has(id); n++) id = `${base}-${n}`;
            ids.add(id);
            return `<h${depth} id="${id}"><a class="anchor" href="#${id}">${html}</a></h${depth}>\n`;
        },
        code({ text, lang = '' }) {
            const name = lang.split(/\s/)[0] || 'text';
            const real = CONSOLE.includes(name)
                ? 'console'
                : name === 'nour' || (name === 'c' && MANIFEST.test(text))
                  ? 'nour'
                  : name === 'bash'
                    ? 'sh'
                    : LANGS.includes(name)
                      ? name
                      : 'text';
            let code = hl.codeToHtml(text, {
                lang: real,
                themes: { light: 'github-light-nour', dark: 'ov1' },
                defaultColor: false,
            });
            if (name === 'terminal') code = code.replace('  ok ', '  <b class="ok">ok</b> ');
            return `<figure class="code"><figcaption><span>${esc(name)}</span><button class="copy" aria-label="Copy code"></button></figcaption>${code}</figure>\n`;
        },
        table(token) {
            const row = (cells, tag) =>
                `<tr>${cells.map((c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
            return `<div class="table"><table><thead>${row(token.header, 'th')}</thead><tbody>${token.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>\n`;
        },
        link({ href, tokens }) {
            const local = href.match(/^(?:\.\/)?([\w-]+)\.md(#.*)?$/);
            if (local && PAGES.some((p) => p.slug === local[1]))
                href = file(local[1]) + (local[2] ?? '');
            return `<a href="${esc(href)}">${this.parser.parseInline(tokens)}</a>`;
        },
    },
});

export const shine = (code, lang) =>
    hl.codeToHtml(code, {
        lang,
        themes: { light: 'github-light-nour', dark: 'ov1' },
        defaultColor: false,
    });
