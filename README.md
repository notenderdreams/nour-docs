# nour-docs

Docs site for [Nour](https://github.com/notenderdreams/nour).

```sh
bun install
bun run dev   # http://localhost:6687
```

Every page is read from `../nour/docs/*.md` (override with `NOUR_REPO`), so docs are written in the nour repo.
Add a page: write `docs/<slug>.md` in nour, then put it in `NAV` in `generator/pages.mjs`.
`content/` holds only what belongs to the site: the homepage examples and the CLI page's terminal sessions.
The build lives in `generator/` (pages, markdown, and the sidebar, CLI and homepage HTML); browser files are in `src/`.
The homepage is `src/home.html` and `src/home*.js`; its example tabs are `content/home-examples.md`.

Colours come from OV1.
