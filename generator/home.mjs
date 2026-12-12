import { readFileSync } from 'node:fs';
import { file } from './pages.mjs';
import { esc, marked, shine, resetIds } from './markdown.mjs';

// Homepage: each example in home-examples.md is `## Name | command`, a manifest, and the output
// recorded from a real run.
resetIds();
const paint = (line) =>
    esc(line)
        .replace(/^( *)(ok|✓)(?= )/, '$1<b>$2</b>')
        .replace(/\bfetch\b/, '<em>fetch</em>')
        .replace(/^#.*/, '<i>$&</i>');
const examples = readFileSync('content/home-examples.md', 'utf8')
    .split(/^## /m)
    .slice(1)
    .map((part) => {
        const [name, command] = part.slice(0, part.indexOf('\n')).split(' | ');
        const [, manifest, output] = part.match(
            /(```nour\n[\s\S]*?\n```)\n\s*```output\n([\s\S]*?)\n```/,
        );
        return {
            name,
            command,
            code: marked.parse(manifest),
            output: output.split('\n'),
        };
    });
export const explorer = `<div class="tabs" role="tablist" aria-label="Examples"><i></i>${examples.map((e) => `<button role="tab">${e.name}</button>`).join('')}</div>
<div class="panels">${examples.map((e) => `<div class="panel" role="tabpanel">${e.code}<pre class="session"><span class="cmd" style="--i:0">$ ${esc(e.command)}</span>\n${e.output.map((l, i) => `<span style="--i:${Math.min(i + 1, 6)}">${paint(l)}</span>`).join('\n')}</pre></div>`).join('')}</div>`;
// "How it works": the same small project at each stage. The C, the symbols and the bytes come from
// a real run on a Mac. A step names its input pane, the wires (input line -> output line) and the
// lines nour added; home-explain.js draws the wires.
const listing = (lines) =>
    `<pre><code>${lines.map((l) => `<span class="line">${l}</span>`).join('\n')}</code></pre>`;
const dim = (s) => `<span class="dim">${s}</span>`;
const PANES = [
    [
        'project.nour',
        'you write',
        shine(
            `Executable app = {
  .root    = "src/main.c",
  .sources = { "src/*.c" },
  .cflags  = { "-O2", "-Wall" },
};

Project demo = {
  .targets = { &app },
};`,
            'nour',
        ),
    ],
    [
        '.nour/project.nour.c',
        'generated C',
        shine(
            `#line 1 "./project.nour"
Executable app = {
  .kind = T_EXECUTABLE,
  .name = "app",
#line 2 "./project.nour"
  .root    = "src/main.c",
  .sources = (const char*[]){ "src/*.c", NULL },
  .cflags  = (const char*[]){ "-O2", "-Wall", NULL },
};
Project demo = {
  .targets = (void*[]){ &app, NULL },
};
Project *nour_get_project(void) { return &demo; }`,
            'c',
        ),
    ],
    [
        '.nour/libnour.so',
        'shared library',
        listing([
            dim('$ nm -g libnour.so'),
            `${dim('0000000000004028')} D _app`,
            `${dim('00000000000040a8')} D _demo`,
            `${dim('0000000000000410')} T <span class="hot">_nour_get_project</span>`,
            '',
            dim('cffa edfe 0c00 0001 0000 0000 0600 0000'),
            dim('0f00 0000 d003 0000 8500 1000 0000 0000'),
            dim('1900 0000 3801 0000 5f5f 5445 5854 0000'),
            dim('0040 0000 0000 0000 0000 0000 0000 0000'),
        ]),
    ],
    [
        'Project',
        'in memory',
        listing([
            `project = <span class="hot">nour_get_project</span>()`,
            '',
            `Project <b>demo</b>`,
            `${dim('└─')} .targets[0]  Executable <b>app</b>`,
            `     .root     "src/main.c"`,
            `     .sources  "src/*.c"`,
            `     .cflags   "-O2" "-Wall"`,
        ]),
    ],
    [
        'build/debug/app',
        'your program',
        listing([
            `${dim('compile')}  src/a.c     ${dim('→')} a.o`,
            `${dim('compile')}  src/b.c     ${dim('→')} b.o`,
            `${dim('compile')}  src/main.c  ${dim('→')} main.o`,
            `${dim('link')}     3 objects   ${dim('→')} <b>build/debug/app</b>`,
            '',
            `  <span class="ok">ok</span>   app   3 compiled, 0 reused, linked (0.1s)`,
        ]),
    ],
];
const STEPS = [
    {
        verb: 'rewrite',
        stay: 6000,
        tool: 'nour',
        links: [
            [0, 1],
            [1, 5],
            [2, 6],
            [3, 7],
            [6, 9],
            [7, 10],
        ],
        adds: [0, 2, 3, 4, 12],
        text: 'Each declaration becomes a plain C struct. nour fills in what you left out, and its <b>#line</b> markers make a compile error point at your <b>project.nour</b>, not this file.',
    },
    {
        verb: 'compile',
        stay: 4000,
        tool: 'cc -shared -fPIC',
        links: [
            [1, 1],
            [9, 2],
            [12, 3],
        ],
        adds: [],
        text: 'Your own C compiler builds that into a shared library. It exports one function, <b>nour_get_project</b>. When project.nour has not changed, this step is skipped.',
    },
    {
        verb: 'load',
        stay: 4000,
        tool: 'dlopen',
        links: [
            [3, 0],
            [2, 2],
            [1, 3],
        ],
        adds: [],
        text: 'nour loads the library and calls that function. Your manifest is now ordinary data: targets, sources and flags, with nothing left to parse.',
    },
    {
        verb: 'build',
        tool: 'nour',
        links: [
            [5, 0],
            [5, 1],
            [5, 2],
            [3, 3],
        ],
        adds: [],
        text: 'nour walks that data. Each source compiles to an object, and the objects link into your program. Next time, only what changed is compiled.',
    },
];
export const explain = `<div class="ticks" role="tablist" aria-label="Steps">${STEPS.map((s, i) => `<button role="tab"><b>0${i + 1}</b> ${s.verb}</button>`).join('')}<button type="button" class="replay" aria-label="Replay" title="Replay"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1L9 5L2 9Z"/></svg></button></div>
<div class="stage">${PANES.map(([name, note, body], i) => `<div class="pane ${i ? 'next' : 'l'}"><p class="name">${esc(name)}<span>${note}</span></p>${body}</div>`).join('')}<div class="gutter"><b>${STEPS[0].verb}</b><small>${STEPS[0].tool}</small></div><svg class="links" aria-hidden="true"></svg></div>
<p class="caption" aria-live="polite">${STEPS[0].text}</p>`;
export const explainSteps = esc(JSON.stringify(STEPS));
