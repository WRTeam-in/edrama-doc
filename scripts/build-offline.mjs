/**
 * Builds the offline documentation for the CodeCanyon download: unzip it and double-click index.html.
 *
 *   npm run build:offline            writes dist/eDrama-Documentation/ and dist/eDrama-Documentation.zip
 *
 * It builds the website once (which checks every link and makes the search index), then builds the same
 * pages again as a single index.html that runs from disk without a server.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const web = path.join(dist, '.web');
const name = 'eDrama-Documentation';
const out = path.join(dist, name);

const build = (dir, env) =>
  execFileSync('npx', ['docusaurus', 'build', '--out-dir', dir], {cwd: root, stdio: 'inherit', env: {...process.env, ...env}});

fs.rmSync(dist, {recursive: true, force: true});
execFileSync('node', ['scripts/screens-manifest.mjs'], {cwd: root, stdio: 'inherit'});
build(web, {DOCS_OFFLINE: '', DOCS_BASE_URL: '/'});

// The search plugin's file holds five lists: page titles, headings, descriptions, keywords, text.
const [titles, headings, , , texts] = JSON.parse(fs.readFileSync(path.join(web, 'search-index.json'), 'utf8')).map((x) => x.documents);
const pageTitle = new Map(titles.map((d) => [d.u, d.t]));
const headingText = new Map(headings.map((d) => [d.u + d.h, d.t]));
const entries = new Map();
for (const d of titles) entries.set(d.u, {u: d.u, h: '', p: d.t, t: '', b: ''});
for (const d of headings) entries.set(d.u + d.h, {u: d.u, h: d.h, p: pageTitle.get(d.u) || '', t: d.t, b: ''});
for (const d of texts) {
  const key = d.u + (d.h || '');
  const entry = entries.get(key) || {u: d.u, h: d.h || '', p: pageTitle.get(d.u) || '', t: headingText.get(key) || '', b: ''};
  entry.b = `${entry.b} ${d.t}`.trim();
  entries.set(key, entry);
}
fs.writeFileSync(path.join(root, 'offline', 'search-index.json'), JSON.stringify([...entries.values()]));

build(out, {DOCS_OFFLINE: 'true'});
fs.rmSync(web, {recursive: true, force: true});

const index = path.join(out, 'index.html');
fs.writeFileSync(
  index,
  fs.readFileSync(index, 'utf8')
    .replace('<html >', '<html lang="en">')
    .replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>eDrama Documentation</title>\n<link rel="icon" href="./img/brand/favicon.png">')
    .replace('<div id="__docusaurus"></div>', '<noscript>Turn on JavaScript in your browser to read this documentation.</noscript><div id="__docusaurus"></div>'),
);

execFileSync('zip', ['-qrX', `${name}.zip`, name, '-x', '*.DS_Store'], {cwd: dist});
console.log(`Offline documentation: ${path.join(dist, `${name}.zip`)} (${titles.length} pages)`);
