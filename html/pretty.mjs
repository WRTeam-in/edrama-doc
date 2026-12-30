/** Writes HTML the way a person would: one element per line, indented, with long text wrapped. */
import {parse} from 'parse5';

const WIDTH = 140;
const VOID = new Set(['br', 'hr', 'img', 'input', 'link', 'meta', 'source']);
const BLOCK = new Set(
  ('html head body title meta link header footer main nav section article aside div figure figcaption picture source img ' +
    'h1 h2 h3 h4 h5 h6 p pre ul ol li table caption thead tbody tr th td details summary blockquote hr').split(' '),
);
// Stands for a space where a line may end. A space inside a tag, or in code that keeps its spaces, stays as it is.
const BREAK = '\u0001';

const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const escapeAttribute = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const isText = (node) => node.nodeName === '#text';
// The numbers on a screenshot are placed on it one by one, so each reads best on a line of its own.
const isMarker = (node) => node.nodeName === 'a' && node.attrs.some(({name, value}) => name === 'class' && value === 'marker');
const isBlock = (node) => BLOCK.has(node.nodeName) || isMarker(node);
const hasBlock = (node) => node.childNodes.some((child) => isBlock(child) || (child.childNodes && hasBlock(child)));

function open(node) {
  const attributes = node.attrs.map(({name, value}) => (value === '' && name !== 'alt' ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`));
  return `<${node.nodeName}${attributes.join('')}>`;
}

function inline(node, keepSpaces = false) {
  if (isText(node)) {
    return keepSpaces ? escapeText(node.value) : escapeText(node.value).replace(/[ \n\t]+/g, BREAK);
  }
  if (VOID.has(node.nodeName)) return open(node);
  return `${open(node)}${node.childNodes.map((child) => inline(child, keepSpaces)).join('')}</${node.nodeName}>`;
}

function wrap(text, indent) {
  const lines = [];
  let line = '';
  for (const word of text.split(BREAK)) {
    if (line && indent.length + line.length + 1 + word.length > WIDTH) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.map((one) => indent + one).join('\n');
}

const trim = (text) => text.replace(new RegExp(`^${BREAK}+|${BREAK}+$`, 'g'), '');

function block(node, indent) {
  if (VOID.has(node.nodeName)) return indent + open(node);
  if (node.nodeName === 'pre') return `${indent}${open(node)}${node.childNodes.map((child) => inline(child, true)).join('')}</pre>`;

  const close = `</${node.nodeName}>`;
  if (!hasBlock(node)) {
    const text = trim(node.childNodes.map((child) => inline(child)).join(''));
    const line = `${open(node)}${text}${close}`;
    if (indent.length + line.length <= WIDTH || node.nodeName === 'title') return indent + line.replaceAll(BREAK, ' ');
    return `${indent}${open(node)}\n${wrap(text, `${indent}  `)}\n${indent}${close}`;
  }

  // Text beside blocks, such as a list item's words above its own list, gets lines of its own.
  const parts = [];
  let run = '';
  const endRun = () => {
    if (trim(run)) parts.push(wrap(trim(run), `${indent}  `));
    run = '';
  };
  for (const child of node.childNodes) {
    if (isBlock(child) || (child.childNodes && hasBlock(child))) {
      endRun();
      parts.push(block(child, `${indent}  `));
    } else {
      run += inline(child);
    }
  }
  endRun();
  return `${indent}${open(node)}\n${parts.join('\n')}\n${indent}${close}`;
}

export function pretty(html) {
  const root = parse(html).childNodes.find((node) => node.nodeName === 'html');
  // The document's own tag needs no indentation, nor do head and body.
  const [head, body] = ['head', 'body'].map((name) => block(root.childNodes.find((node) => node.nodeName === name), ''));
  return `<!DOCTYPE html>\n${open(root)}\n${head}\n${body}\n</html>\n`;
}
