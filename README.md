# nour-docs

The docs site for [Nour](https://github.com/notenderdreams/nour), live at
**https://nour.enderdreams.me**.

This repo is the site: its look, its build and its homepage. The docs themselves are written in the
nour repo, in `docs/`, next to the code they describe.

## How it works

```
nour/docs/*.md  ──push to main──▶  GitHub Action  ──deploy hook──▶  Cloudflare Pages
nour-docs       ──push to master───────────────────────────────────▶  Cloudflare Pages
                                                                       │
                       clones nour, runs bun run build, serves dist/  ◀┘
```

- Every page is read from `../nour/docs/<slug>.md`. Set `NOUR_REPO` to use a nour checkout somewhere
  else.
- A push to nour's `main` that changes `docs/` runs `.github/workflows/docs.yml` there. It calls
  Cloudflare's deploy hook, stored as the `DOCS_DEPLOY_HOOK` secret in the nour repo.
- A push to this repo's `master` deploys by itself: Cloudflare watches this repo.
- Either way the site is live about a minute later.

## Edit a page

1. Edit `docs/<page>.md` in the nour repo.
2. Preview it with `bun run dev` in nour-docs (see [Work on the site](#work-on-the-site) for the
   first setup). It reloads when nour's docs change.
3. Push nour's `main`.

Saving a file deploys nothing, and neither does a push to another branch. Only `main` counts.

## Add a page

1. Write `docs/<slug>.md` in nour.
2. Add `['<slug>', 'Label']` to `NAV` in `generator/pages.mjs`, in the group it belongs to.
3. Add an icon for it to `ICONS` in the same file: the inner SVG of a 24×24 stroke icon.
4. Push both repos.

## Work on the site

Clone both repos into the same folder: the site reads its pages from `../nour/docs`.

```sh
git clone https://github.com/notenderdreams/nour
git clone https://github.com/notenderdreams/nour-docs
cd nour-docs
bun install
bun run dev     # http://localhost:6687, also on your Wi-Fi address for phones
bun run build   # writes dist/
bun run fmt     # Prettier
```

| Where | What |
| --- | --- |
| `generator/` | The build: pages, markdown, sidebar, CLI page and homepage HTML |
| `src/` | What the browser loads: `shell.html` (every page), `home.html`, scripts, `style.css` |
| `content/` | Only the site's own text: homepage examples and the CLI page's terminal sessions |
| `serve.mjs` | The dev server |
| `scripts/` | Terminal demos of the dev server's log styles |

Colours come from OV1.

## Cloudflare Pages settings

If the project ever needs to be set up again:

| Setting | Value |
| --- | --- |
| Production branch | `master` |
| Framework preset | None |
| Build command | `bun install && git clone --depth 1 https://github.com/notenderdreams/nour .nour && NOUR_REPO=.nour bun run build` |
| Build output directory | `dist` |
| Environment variable | `BUN_VERSION` = `1.4.0` |
| Custom domain | `nour.enderdreams.me`: a CNAME at Namecheap, host `nour`, value `nour-docs.pages.dev` |
| Deploy hook | Settings → Builds → Deploy hooks, branch `master`. Its URL goes in nour's `DOCS_DEPLOY_HOOK` secret |

Cloudflare serves pages without `.html`: `testing.html` redirects to `/testing`.
