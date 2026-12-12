# nour-docs

Docs site for [Nour](https://github.com/notenderdreams/nour).

```sh
bun install
bun run dev   # http://localhost:6687
```

Guides are read from `../nour/docs/*.md` (override with `NOUR_REPO`). The other pages are in `content/`.
Add a page: put it in `NAV` in `generator/pages.mjs`.
The build lives in `generator/` (pages, markdown, and the sidebar, CLI and homepage HTML); browser files are in `src/`.
The homepage is `src/home.html` and `src/home*.js`; its example tabs are `content/home-examples.md`.

Colours come from OV1.
