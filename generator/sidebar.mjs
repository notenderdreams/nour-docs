// The sidebar: the pages, grouped.
import { NAV, ICONS, file } from './pages.mjs';

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
export const sidebar = NAV.map(
    ([group, items], i) => `<div class="group" style="--i:${i}" data-group="${group}">
<button class="group-head" aria-expanded="true">${group}${icon('<path d="m8 10 4 4 4-4"/>')}</button>
<div class="group-body"><div>${items.map(([slug, label]) => `<a class="nav" href="${file(slug)}">${icon(ICONS[slug] ?? ICONS.manifest)}<span>${label}</span></a>`).join('')}</div></div>
</div>`,
).join('');
