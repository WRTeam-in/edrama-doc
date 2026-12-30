#!/usr/bin/env node
/**
 * Builds the documentation that ships in the download: plain HTML pages that open with a
 * double-click, without a server and without JavaScript, and the source they are made from.
 *
 *   npm run build:html              writes dist/Documentation/
 *   npm run build:html -- <folder>  writes <folder>/ instead (an earlier copy there is replaced)
 *
 *   index.html        every page of the documentation, by section
 *   <section>/*.html  one page per topic, the same folders as docs/
 *   css/style.css     the one style sheet
 *   images/, fonts/   the screenshots, the logos and the two typefaces
 *   source/           this website's source: the pages (.mdx) and what builds them
 *
 * The pages come from docs/*.mdx, their order from sidebars.js. A link to a page, a heading or a
 * picture that doesn't exist stops the build.
 */
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, posix, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createElement} from 'react';
import * as runtime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {evaluate} from '@mdx-js/mdx';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import GithubSlugger from 'github-slugger';
import {visit, SKIP} from 'unist-util-visit';
import {pageComponents} from './components.mjs';
import {pretty} from './pretty.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] || join(ROOT, 'dist/Documentation'));
const MARKER = 'eDrama Documentation';

// The sections, in reading order, under the names the website's menu gives them.
const SECTIONS = {
  start: 'Introduction',
  install: 'Server installation',
  appsetup: 'Mobile app setup',
  website: 'Website setup',
  admin: 'Admin Panel',
  creator: 'Creator Portal',
  app: 'Viewer App',
  money: 'Monetization',
  integrations: 'Integrations',
  help: 'Help',
};

// What builds the website; nothing else of the repository goes into the download.
const SOURCE = [
  'docs',
  'html',
  'scripts/screens-manifest.mjs',
  'src',
  'static',
  'docusaurus.config.js',
  'package-lock.json',
  'package.json',
  'sidebars.js',
];

const NOTES = {tip: 'Tip', note: 'Note', info: 'Info', warning: 'Warning', caution: 'Caution', danger: 'Danger'};

const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (node) => (node.value ?? (node.children || []).map(text).join(''));

/* ---------- The pages and their order ---------- */

function readPage(id) {
  const [, header, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(`docs/${id}.mdx`));
  const field = (name) => {
    const line = new RegExp(`^${name}: "(.*)"$`, 'm').exec(header);
    if (!line) throw new Error(`docs/${id}.mdx has no ${name}`);
    return line[1];
  };
  return {id, file: `${id}.html`, title: field('title'), label: field('sidebar_label'), description: field('description'), body};
}

async function readSections() {
  const source = read('sidebars.js');
  const {default: sidebars} = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  const unnamed = Object.keys(sidebars).filter((key) => !SECTIONS[key]);
  if (unnamed.length) throw new Error(`Name these sections in html/build.mjs: ${unnamed.join(', ')}`);

  return Object.entries(SECTIONS).map(([key, name]) => {
    const pages = [];
    const items = (list) =>
      list.map((item) => {
        if (item.type === 'category') return {name: item.label, items: items(item.items)};
        if (item.type === 'ref') return {ref: item.id, label: item.label};
        const page = {...readPage(item), section: name};
        pages.push(page);
        return page;
      });
    return {name, items: items(sidebars[key]), pages};
  });
}

/* ---------- Markdown ---------- */

/** `## Title {#id}` gives a heading its own address; every other one gets it from its words. */
const protectHeadingIds = (body) => body.replace(/^(#{1,6} .*) \{#([\w-]+)\}$/gm, '$1 \\{#$2}');

/** `:::tip[Title]` becomes a coloured note. A colon in a sentence is only a colon. */
function remarkNotes() {
  return (tree, file) => {
    visit(tree, ['textDirective', 'leafDirective'], (node, index, parent) => {
      parent.children[index] = {type: 'text', value: String(file).slice(node.position.start.offset, node.position.end.offset)};
      return [SKIP, index];
    });
    visit(tree, 'containerDirective', (node) => {
      if (!NOTES[node.name]) throw new Error(`Unknown note ":::${node.name}"`);
      const titled = node.children[0]?.data?.directiveLabel;
      const title = titled ? node.children.shift().children : [{type: 'text', value: NOTES[node.name]}];
      node.children.unshift({type: 'paragraph', children: title, data: {hProperties: {className: ['note-title']}}});
      node.data = {hName: 'aside', hProperties: {className: ['note', `note-${node.name}`]}};
    });
  };
}

const element = (tagName, properties, children) => ({type: 'element', tagName, properties, children});

function rehypePage({headings}) {
  return (tree) => {
    const slugger = new GithubSlugger();
    visit(tree, 'element', (node, index, parent) => {
      if (/^h[1-6]$/.test(node.tagName)) {
        const last = node.children.at(-1);
        const own = last?.type === 'text' && / ?\{#([\w-]+)\}$/.exec(last.value);
        if (own) last.value = last.value.slice(0, own.index);
        node.properties.id = own ? own[1] : slugger.slug(text(node));
        headings.push({level: Number(node.tagName[1]), id: node.properties.id, title: text(node)});
      }
      if (node.tagName === 'pre') {
        const title = /title="([^"]*)"/.exec(node.children[0]?.data?.meta || '')?.[1];
        if (title) {
          parent.children[index] = element('figure', {className: ['code']}, [element('figcaption', {}, [{type: 'text', value: title}]), node]);
          return [SKIP, index + 1];
        }
      }
      if (node.tagName === 'table') {
        // Markdown always writes a header row; one without words is left out.
        node.children = node.children.filter((part) => part.tagName !== 'thead' || text(part).trim());
        parent.children[index] = element('div', {className: ['table']}, [node]);
        return [SKIP, index + 1];
      }
      // A list with boxes can be ticked while the page is open.
      if (node.tagName === 'input') node.properties = {type: 'checkbox', 'aria-label': 'Done'};
    });
    // An answer that folds is written open, so a reader and a search see every word.
    visit(tree, 'mdxJsxFlowElement', (node) => {
      if (node.name === 'details') node.attributes.push({type: 'mdxJsxAttribute', name: 'open', value: null});
    });
  };
}

/* ---------- Links ---------- */

/** Turns a link as the pages write it into the file it leads to, and remembers it for the check at the end. */
function linker(page, pages, links) {
  return (target) => {
    if (/^(https?:|mailto:)/.test(target)) return target;
    // "?store=play" opens a tab on the website; here every tab is already open.
    const [address, anchor] = target.split('#');
    const path = address.replace(/\?.*$/, '');
    let id = page.id;
    if (path.startsWith('/docs/')) id = path.slice('/docs/'.length).replace(/\/$/, '');
    else if (path.endsWith('.mdx')) id = posix.join(posix.dirname(page.id), path.slice(0, -'.mdx'.length));
    else if (path) throw new Error(`can't follow the link "${target}"`);
    if (!pages.has(id)) throw new Error(`the link "${target}" leads to no page`);
    links.push({from: page.file, to: pages.get(id).file, anchor});
    const file = id === page.id && anchor ? '' : posix.relative(posix.dirname(page.file), pages.get(id).file);
    return anchor ? `${file}#${anchor}` : file;
  };
}

/* ---------- The page around the text ---------- */

function documentHtml({root, title, description, current, sections, main, className}) {
  const menu = sections
    .map(({name, pages}) => `<li><a href="${root}${pages[0].file}"${name === current ? ' aria-current="true"' : ''}>${escape(name)}</a></li>`)
    .join('');
  return pretty(`<!DOCTYPE html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="icon" href="${root}images/brand/favicon.png"><link rel="stylesheet" href="${root}css/style.css">
</head><body class="${className}">
<a class="skip-link" href="#page-content">Skip to the content</a>
<header><a class="logo" href="${root}index.html"><picture>
<source srcset="${root}images/brand/logo-dark.png" media="(prefers-color-scheme: dark)">
<img src="${root}images/brand/logo-light.png" alt="eDrama documentation: all pages" height="28"></picture></a>
<nav aria-label="Sections"><ul><li><a href="${root}index.html"${current ? '' : ' aria-current="page"'}>All pages</a></li>${menu}</ul></nav></header>
${main}
<footer><p>eDrama documentation, made by <a href="https://www.wrteam.in/">WRTeam</a>. Questions: <a href="${root}help/support.html">Support</a>.</p></footer>
</body></html>`);
}

function pageHtml(page, {content, headings, sections, pages}) {
  const root = '../'.repeat(page.file.split('/').length - 1);
  const section = sections.find(({name}) => name === page.section);
  const pageMenu = (items) =>
    `<ul>${items
      .map((item) => {
        if (item.items) return `<li><p>${escape(item.name)}</p>${pageMenu(item.items)}</li>`;
        const target = item.ref ? pages.get(item.ref) : item;
        const here = target.id === page.id ? ' aria-current="page"' : '';
        return `<li><a href="${root}${target.file}"${here}>${escape(item.label)}</a></li>`;
      })
      .join('')}</ul>`;

  const parts = headings.filter(({level}) => level === 2 || level === 3);
  const contents = parts.length
    ? `<nav class="on-this-page" aria-label="On this page"><p>On this page</p><ul>${parts
        .map(({level, id, title}) => `<li class="level-${level}"><a href="#${id}">${escape(title)}</a></li>`)
        .join('')}</ul></nav>`
    : '';

  const at = section.pages.indexOf(page);
  const step = (other, label, className) => (other ? `<li class="${className}">${label}: <a href="${root}${other.file}">${escape(other.label)}</a></li>` : '');

  return documentHtml({
    root,
    title: `${page.title} · ${MARKER}`,
    description: page.description,
    current: page.section,
    sections,
    className: 'page',
    main: `<main id="page-content"><p class="where"><a href="${root}index.html">All pages</a> › ${escape(page.section)} <span class="to-section-pages">· <a href="#section-pages">Pages in this section</a></span></p>
<h1>${escape(page.title)}</h1>${contents}<article>${content}</article>
<nav class="next" aria-label="Next and previous page"><ul>${step(section.pages[at - 1], 'Previous', 'previous')}${step(section.pages[at + 1], 'Next', 'following')}</ul></nav></main>
<nav class="section-pages" id="section-pages" aria-label="Pages in this section"><h2>${escape(page.section)}</h2>${pageMenu(section.items)}</nav>`,
  });
}

function indexHtml(sections, pages) {
  const list = (items) =>
    `<dl>${items
      .filter((item) => !item.items && !item.ref)
      .map((page) => `<div><dt><a href="${page.file}">${escape(page.label)}</a></dt><dd>${escape(page.description)}</dd></div>`)
      .join('')}</dl>${items
      .filter((item) => item.items)
      .map((group) => `<h3>${escape(group.name)}</h3>${list(group.items)}`)
      .join('')}`;
  const to = (id, words) => `<a href="${pages.get(id).file}">${words}</a>`;
  return documentHtml({
    root: '',
    title: MARKER,
    description: 'The complete guide to eDrama: server installation, the mobile app, the website, the Admin Panel, the Creator Portal and monetization.',
    sections,
    className: 'home',
    main: `<main id="page-content"><h1>eDrama documentation</h1>
<p class="lead">Install the server, publish your branded app, run the Admin Panel and the Creator Portal, and set up coins, VIP and ads.</p>
<ul class="cards">
<li><h2>${to('installation/overview', 'Install eDrama')}</h2><p>What your server needs, then the three-step web installer.</p></li>
<li><h2>${to('getting-started/launch-checklist', 'Launch checklist')}</h2><p>Every step from an empty server to a live app, in order.</p></li>
<li><h2>${to('help/troubleshooting', 'Troubleshooting')}</h2><p>Symptoms, causes and the fix, step by step.</p></li>
</ul>
<p>Every page is listed below. To find a word on a page, use your browser's own search (Ctrl + F, or ⌘ + F on a Mac). The pages are also in the
<code>source</code> folder as Markdown, with everything that builds the documentation website: see <code>source/README.md</code>.</p>
${sections.map(({name, items}) => `<section><h2>${escape(name)}</h2>${list(items)}</section>`).join('')}</main>`,
  });
}

/* ---------- Build ---------- */

async function renderPage(page, context) {
  const {pages, links, screens} = context;
  const headings = [];
  const link = linker(page, pages, links);
  const {default: Content} = await evaluate(protectHeadingIds(page.body), {
    ...runtime,
    remarkPlugins: [remarkGfm, remarkDirective, remarkNotes],
    rehypePlugins: [[rehypePage, {headings}]],
  });
  const root = '../'.repeat(page.file.split('/').length - 1);
  return {headings, content: renderToStaticMarkup(createElement(Content, {components: pageComponents({link, root, screens})}))};
}

/** Every address on every page: the file is there, and so is the place on it. */
function brokenLinks(written, links) {
  const ids = new Map([...written].map(([file, html]) => [file, new Set([...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id))]));
  const broken = links.filter(({to, anchor}) => anchor && !ids.get(to).has(anchor)).map(({from, to, anchor}) => `${from}: ${to}#${anchor}`);
  for (const [file, html] of written) {
    for (const [, address] of html.matchAll(/ (?:href|src|srcset)="([^"]*)"/g)) {
      if (/^(https?:|mailto:)/.test(address)) continue;
      const [path, anchor] = address.split('#');
      const target = path ? posix.join(posix.dirname(file), path) : file;
      const found = path ? existsSync(join(OUT, target)) : true;
      if (!found || (anchor && !ids.get(target)?.has(anchor))) broken.push(`${file}: ${address}`);
    }
  }
  return [...new Set(broken)];
}

function emptyOutput() {
  // Only an earlier copy of the documentation is ever replaced.
  const index = join(OUT, 'index.html');
  if (existsSync(OUT) && readdirSync(OUT).length && !(existsSync(index) && readFileSync(index, 'utf8').includes(MARKER))) {
    throw new Error(`${OUT} holds something else. Choose an empty folder.`);
  }
  rmSync(OUT, {recursive: true, force: true});
  mkdirSync(OUT, {recursive: true});
}

const visible = (source) => !basename(source).startsWith('.');

const sections = await readSections();
const pages = new Map(sections.flatMap(({pages: list}) => list.map((page) => [page.id, page])));
const unlisted = readdirSync(join(ROOT, 'docs'), {recursive: true})
  .filter((file) => file.endsWith('.mdx') && !pages.has(file.slice(0, -'.mdx'.length)));
if (unlisted.length) throw new Error(`Not in sidebars.js: ${unlisted.join(', ')}`);

const context = {pages, links: [], screens: JSON.parse(read('src/components/Screen/manifest.json'))};
const written = new Map([['index.html', indexHtml(sections, pages)]]);
for (const page of pages.values()) {
  try {
    written.set(page.file, pageHtml(page, {...(await renderPage(page, context)), sections, pages}));
  } catch (error) {
    throw new Error(`docs/${page.id}.mdx: ${error.message}`, {cause: error});
  }
}
emptyOutput();
for (const [file, html] of written) {
  mkdirSync(dirname(join(OUT, file)), {recursive: true});
  writeFileSync(join(OUT, file), html);
}

// Only the pictures and fonts these pages show; the website's others are in source/static.
const images = [...written.values()].flatMap((html) => [...html.matchAll(/ (?:src|srcset|href)="(?:\.\.\/)*(images\/[^"]+)"/g)]);
const fonts = [...read('html/style.css').matchAll(/url\('\.\.\/(fonts\/[^']+)'\)/g)];
const shown = new Set([...images, ...fonts].map(([, path]) => path));
for (const path of [...shown, 'fonts/OFL-Geist.txt', 'fonts/OFL-InstrumentSerif.txt']) {
  cpSync(join(ROOT, 'static', path.replace(/^images/, 'img')), join(OUT, path));
}
cpSync(join(ROOT, 'html/style.css'), join(OUT, 'css/style.css'));
for (const path of SOURCE) cpSync(join(ROOT, path), join(OUT, 'source', path), {recursive: true, filter: visible});
cpSync(join(ROOT, 'html/source-readme.md'), join(OUT, 'source/README.md'));

const broken = brokenLinks(written, context.links);
if (broken.length) {
  rmSync(OUT, {recursive: true});
  throw new Error(`Links that lead nowhere:\n  ${broken.join('\n  ')}`);
}
console.log(`${written.size - 1} pages and index.html written to ${OUT}`);
