# eDrama documentation: the source

This folder is the source of the eDrama documentation. You don't need it to read the documentation: open `index.html` in the folder above.

Use it to change a page or to host your own copy. Every page is a Markdown file in `docs/`, and [Docusaurus 3](https://docusaurus.io/) turns them into a website with search.

## Preview and build

You need Node.js 20 or newer.

```bash
npm install
npm start              # live preview at http://localhost:3000
npm run build          # the website, in build/
npm run build:html     # the plain HTML pages, in dist/Documentation/
```

`npm run build` and `npm run build:html` stop on a link that leads nowhere. Upload `build/` to any static host. If the website isn't at the top of its domain, name its address when you build:

```bash
DOCS_URL=https://example.com DOCS_BASE_URL=/docs-site/ npm run build
```

## What is where

| Path | What it holds |
|---|---|
| `docs/` | Every page, one `.mdx` file each |
| `sidebars.js` | The sections and the order of their pages |
| `docusaurus.config.js` | The website's name, menu, footer and search |
| `src/` | The website's styles, home page and page components (React) |
| `html/` | What writes the plain HTML pages: the build, its components and its style sheet |
| `static/` | Pictures and fonts |
| `scripts/screens-manifest.mjs` | Lists the screenshots with their size; runs before each build |

## Change a page

Edit its `.mdx` file. Text is Markdown; tags such as `<Screen>`, `<Steps>` and `<Path>` are explained at the top of their files in `src/components/`. To replace a screenshot, save the new one under the same name in `static/img/screens/`, then check that the numbered markers still point at the right places: they are percentages of the picture's width and height.
