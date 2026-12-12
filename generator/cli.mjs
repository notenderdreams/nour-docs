import { readFileSync } from 'node:fs';
import { esc } from './markdown.mjs';

// CLI page: a command in the table opens a terminal that runs it. Each section of cli-sessions.md is
// a command and a session recorded from a real run; terminal.js types the commands and prints the output.
const tint = (line) =>
    esc(line)
        .replace(/^( *)(ok|✓|Created)(?= )/, '$1<span class="g">$2</span>')
        .replace(/^( *)(cached|info:)(?= )/, '$1<span class="b">$2</span>')
        .replace(/^( *)(error:)(?= )/, '$1<span class="r">$2</span>')
        .replace(/^( *)(Running)(?= )/, '$1<span class="o">$2</span>')
        .replace(/^nour build(?= )/, '<span class="w">$&</span>')
        .replace(/\bfetch\b/, '<em>fetch</em>')
        .replace(/^#.*/, '<span class="d">$&</span>');
// where `cd` leaves the prompt
const cd = (from, to) =>
    to
        .split('/')
        .reduce(
            (at, part) => (part === '..' ? at.slice(0, at.lastIndexOf('/')) : `${at}/${part}`),
            from,
        );
// A labelled command starts a step, which the terminal's timeline lists; each step remembers its
// directory, so it can also be played on its own.
const sessions = readFileSync('content/cli-sessions.md', 'utf8')
    .split(/^## /m)
    .slice(1)
    .map((part) => {
        const [cmd, alias, does, dir] = part
            .slice(0, part.indexOf('\n'))
            .split(' | ')
            .map((s) => s.trim());
        let at = dir;
        const steps = [];
        for (const line of part.match(/```session\n([\s\S]*?)\n```/)[1].split('\n')) {
            if (!line.startsWith('$ ')) {
                steps.at(-1).lines.push({ h: tint(line) });
                continue;
            }
            const [c, label] = line.slice(2).split(' | ');
            if (label || !steps.length) steps.push({ label: label ?? '', dir: at, lines: [] });
            const step = steps.at(-1);
            step.lines.push({ c, dir: at });
            if (!step.show && c.startsWith('nour')) step.show = c;
            if (c.startsWith('cd ')) at = cd(at, c.slice(3));
            step.end = at;
        }
        for (const step of steps) step.show ??= step.lines.find((l) => l.c).c;
        return { cmd, alias, does, steps };
    });
const terminal = `<dialog class="term" aria-label="Terminal" data-sessions="${esc(JSON.stringify(sessions))}"><div class="termbar"><span class="dir"></span><button type="button" class="close" aria-label="Close"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button></div><div class="termbody"><pre class="out" tabindex="-1" autofocus></pre><ol class="runs" aria-label="Steps"></ol></div></dialog>`;
// each command in the table runs its session; the table itself stays as it is
export const withTerminal = (html) =>
    html.replace(
        /<!-- terminal -->\s*(<div class="table"><table>[\s\S]*?<\/table><\/div>)/,
        (_, table) =>
            table.replace(/<tr><td><code>nour (.*?)<\/code><\/td>/g, (row, name) => {
                const i = sessions.findIndex((s) => esc(s.cmd) === name);
                return i < 0
                    ? row
                    : `<tr data-run="${i}"><td><button type="button" class="run"><code>nour ${name}</code></button></td>`;
            }) + terminal,
    );
