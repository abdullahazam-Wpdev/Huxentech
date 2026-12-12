#!/usr/bin/env node
/**
 * Structural parity for EVERY route: the server-rendered <body> of the Next.js build must equal the
 * original HTML's <body>, element by element: tag names, attribute values (inline styles normalised),
 * and every text node, whitespace included. Ignored: Next's empty <div hidden> metadata boundary, <script> elements (runtime scripts are replaced
 * by bundled client components; JSON-LD moved to <body>) and comments.
 *   NEXT_URL=http://127.0.0.1:3100 node tests/structure/dom-parity.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.resolve(APP, '..');
const NEXT = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const routesSrc = fs.readFileSync(path.join(APP, 'lib/routes.generated.ts'), 'utf8');
const ROUTES = JSON.parse(routesSrc.slice(routesSrc.indexOf('= [') + 2, routesSrc.lastIndexOf(']') + 1));
const NO_WS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup', 'select', 'optgroup']);

const normStyle = (v) => v.split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(':'); return d.slice(0, i).trim().toLowerCase() + ':' + d.slice(i + 1).trim(); }).join(';');
function lines(node, parentTag, out = [], depth = 0) {
  // drop comments and merge the text nodes they separated (comments do not render)
  const kids = [];
  for (const k of node.childNodes || []) {
    if (k.nodeName === '#comment') continue;
    const last = kids[kids.length - 1];
    if (k.nodeName === '#text' && last && last.nodeName === '#text') kids[kids.length - 1] = { nodeName: '#text', value: last.value + k.value };
    else kids.push(k);
  }
  for (const c of kids) {
    if (c.nodeName === '#text') {
      // whitespace-only text between <body>-level blocks (and table rows) renders nothing (CSS 2.1 §9.2.1.1)
      if ((NO_WS.has(parentTag) || parentTag === 'body') && !c.value.trim()) continue;
      out.push(`${' '.repeat(depth)}#text ${JSON.stringify(c.value)}`);
      continue;
    }
    if (c.tagName === 'script') continue;
    // Next.js framework node: empty <div hidden> streaming-metadata boundary at body level (display:none, comments only)
    if (parentTag === 'body' && c.tagName === 'div' && (c.attrs || []).length === 1 && c.attrs[0].name === 'hidden' && (c.childNodes || []).every((k) => k.nodeName === '#comment')) continue;
    const attrs = (c.attrs || []).map((a) => [a.prefix ? `${a.prefix}:${a.name}` : a.name, a.name === 'style' ? normStyle(a.value) : a.value])
      .filter(([n, v]) => n !== 'data-split-done' && !(n === 'style' && v === '')) // empty inline style declares nothing
      .sort((a, b) => a[0].localeCompare(b[0])).map(([n, v]) => `${n}=${JSON.stringify(v)}`).join(' ');
    out.push(`${' '.repeat(depth)}<${c.tagName}${attrs ? ' ' + attrs : ''}>`);
    lines(c.tagName === 'template' ? c.content : c, c.tagName, out, depth + 1);
  }
  return out;
}
const body = (html) => { const d = parse(html); const h = d.childNodes.find((n) => n.tagName === 'html'); return h.childNodes.find((n) => n.tagName === 'body'); };
const bodyAttrs = (b) => JSON.stringify((b.attrs || []).map((a) => [a.name, a.value]).sort());
const htmlAttrs = (html) => JSON.stringify((parse(html).childNodes.find((n) => n.tagName === 'html').attrs || []).map((a) => [a.name, a.value]).sort());

let pass = 0;
const fails = [];
for (const r of ROUTES) {
  const orig = fs.readFileSync(path.join(SRC, r.file), 'utf8');
  const res = await fetch(NEXT + r.route);
  const next = await res.text();
  const A = lines(body(orig), 'body'), B = lines(body(next), 'body');
  const problems = [];
  if (res.status !== 200) problems.push(`HTTP ${res.status}`);
  if (htmlAttrs(orig) !== htmlAttrs(next)) problems.push(`<html> attrs ${htmlAttrs(orig)} vs ${htmlAttrs(next)}`);
  if (bodyAttrs(body(orig)) !== bodyAttrs(body(next))) problems.push(`<body> attrs ${bodyAttrs(body(orig))} vs ${bodyAttrs(body(next))}`);
  if (A.length !== B.length || A.some((l, i) => l !== B[i])) {
    const i = A.findIndex((l, k) => l !== B[k]);
    problems.push(`DOM differs at node ${i}/${A.length} (next has ${B.length}):\n    orig: ${(A[i] || '∅').slice(0, 220)}\n    next: ${(B[i] || '∅').slice(0, 220)}`);
  }
  if (problems.length) fails.push({ route: r.route, problems });
  else pass++;
}
for (const f of fails) console.log(`FAIL ${f.route}\n  ${f.problems.join('\n  ')}`);
console.log(`\nDOM parity: ${pass}/${ROUTES.length} routes identical`);
fs.mkdirSync(path.join(APP, 'docs'), { recursive: true });
fs.writeFileSync(path.join(APP, 'docs/dom-parity.json'), JSON.stringify({ generated: new Date().toISOString(), total: ROUTES.length, identical: pass, fails }, null, 1));
process.exit(fails.length ? 1 : 0);
