#!/usr/bin/env node
/**
 * Round 3 §8 production SEO audit of a DEPLOYED site, every route:
 * HTTP status, title + description (present, unique), one H1, self-referencing canonical (never cross-language),
 * reciprocal hreflang (en / zh-Hans / x-default), Open Graph + Twitter tags, valid JSON-LD, robots directive,
 * img alt attributes; plus robots.txt, sitemap coverage and trailing-slash redirect behaviour.
 *   BASE=https://huxentech-nextjs.vercel.app node tests/structure/seo-audit.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = (process.env.BASE || 'https://huxentech-nextjs.vercel.app').replace(/\/$/, '');
const routesSrc = fs.readFileSync(path.join(APP, 'lib/routes.generated.ts'), 'utf8');
const ROUTES = JSON.parse(routesSrc.slice(routesSrc.indexOf('= [') + 2, routesSrc.lastIndexOf(']') + 1));
const attr = (html, re) => (html.match(re) || [])[1];
const pathOf = (u) => { try { return new URL(u).pathname; } catch { return null; } };

const pages = {};
await Promise.all(ROUTES.map(async (r) => {
  const res = await fetch(BASE + r.route, { redirect: 'manual' });
  pages[r.route] = { status: res.status, html: await res.text(), lang: r.lang };
}));

const issues = [];
const titles = new Map(), descs = new Map();
for (const r of ROUTES) {
  const { status, html } = pages[r.route];
  const bad = (m) => issues.push(`${r.route}: ${m}`);
  if (status !== 200) { bad(`HTTP ${status}`); continue; }
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const desc = attr(html, /<meta name="description" content="([^"]*)"/);
  if (!title) bad('no title'); else titles.set(title, [...(titles.get(title) || []), r.route]);
  if (!desc) bad('no meta description'); else descs.set(desc, [...(descs.get(desc) || []), r.route]);
  const h1 = (html.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) bad(`${h1} H1`);
  const canon = pathOf(attr(html, /<link rel="canonical" href="([^"]+)"/i));
  if (canon !== r.route) bad(`canonical ${canon}`);
  const alt = (lang) => pathOf(attr(html, new RegExp(`<link rel="alternate" hrefLang="${lang}" href="([^"]+)"`, 'i')));
  const en = alt('en'), zh = alt('zh-Hans'), xd = alt('x-default');
  if (!en || !zh || !xd) bad('hreflang set incomplete');
  else {
    if ((r.lang === 'en' ? en : zh) !== r.route) bad('hreflang does not include self');
    const other = pages[r.lang === 'en' ? zh : en];
    if (!other) bad('hreflang target not a known page');
    else {
      const back = pathOf(attr(other.html, new RegExp(`<link rel="alternate" hrefLang="${r.lang === 'en' ? 'en' : 'zh-Hans'}" href="([^"]+)"`, 'i')));
      if (back !== r.route) bad(`hreflang not reciprocal (${back})`);
    }
  }
  for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) if (!html.includes(`property="${p}"`)) bad(`missing ${p}`);
  if (!html.includes('name="twitter:card"')) bad('missing twitter:card');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { bad('invalid JSON-LD'); } }
  if (!/<meta name="robots" content="[^"]+"/.test(html)) bad('no robots meta');
  const noAlt = (html.match(/<img\b(?![^>]*\salt=)[^>]*>/g) || []).length; if (noAlt) bad(`${noAlt} img without alt`);
}
for (const [t, rs] of titles) if (rs.length > 1) issues.push(`duplicate title "${t}": ${rs.join(', ')}`);
for (const [d, rs] of descs) if (rs.length > 1) issues.push(`duplicate description: ${rs.join(', ')}`);

const robots = await (await fetch(BASE + '/robots.txt')).text();
const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => pathOf(m[1]));
const missing = ROUTES.filter((r) => !locs.includes(r.route)).map((r) => r.route);
const redirect = await fetch(BASE + '/about', { redirect: 'manual' });
const notFound = await fetch(BASE + '/no-such-page/', { redirect: 'manual' });
console.log(`robots.txt: ${/Allow: \//i.test(robots) && !/Disallow: \/\s*$/im.test(robots) ? 'allows all' : 'CHECK'}; sitemap line: ${/Sitemap:/i.test(robots)}`);
console.log(`sitemap: ${locs.length} URLs; missing routes: ${missing.length}`);
console.log(`/about -> ${redirect.status} ${redirect.headers.get('location') || ''}; unknown page -> ${notFound.status}`);
for (const i of issues) console.log('ISSUE', i);
console.log(`\nSEO audit ${BASE}: ${ROUTES.length} pages, ${issues.length} issue(s)`);
process.exit(issues.length || missing.length ? 1 : 0);
