#!/usr/bin/env node
/**
 * Round 3 §7/§8 page-by-page review of every page (EN + ZH), from the HTML source:
 * title / description / H1 uniqueness, content length, enquiry CTA, closest sibling similarity,
 * placeholder text, affirmative guarantee claims, numeric claims (for fact review), English left in Chinese copy,
 * structured data validity, image alt attributes. Writes docs/round3/page-review.json and prints flags.
 *   node tests/structure/page-review.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const routesSrc = fs.readFileSync(path.join(SRC, 'nextjs/lib/routes.generated.ts'), 'utf8');
const ROUTES = JSON.parse(routesSrc.slice(routesSrc.indexOf('= [') + 2, routesSrc.lastIndexOf(']') + 1));
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const group = (r) => (r.route.replace(/^\/zh/, '').split('/').filter(Boolean)[0] || 'home');

// character-trigram Jaccard similarity (works for Chinese and English)
const grams = (t) => { const s = new Set(); const x = t.replace(/\s+/g, ''); for (let i = 0; i < x.length - 2; i++) s.add(x.slice(i, i + 3)); return s; };
const sim = (a, b) => { let i = 0; for (const g of a) if (b.has(g)) i++; return i / (a.size + b.size - i || 1); };

// Latin words allowed in Chinese copy (brands, products, technical terms)
const ALLOW = /^(HUXENTECH|HuxenTech|Willdou|AI|SEO|GEO|Google|Meta|Ads|Facebook|Instagram|LinkedIn|TikTok|Shopify|WordPress|Merchant|Center|Business|Profile|Maps|B2B|B2C|OEM|ODM|RFQ|CMS|CRM|UX|UI|URL|HTTPS?|H1|FAQ|GDPR|UK|PDPA|PIPEDA|CCPA|CPRA|ADA|ACL|CNIL|PECR|Impressum|Mentions|légales|GST|KK|Global|Constructions|TimberMax|Fujian|Jinkaili|StateHive|Lumina|Blooms|VoltBridge|Auto|Search|Console|Web|search|EV|Privacy|Act|WhatsApp|X|GA4|Studio|Cookie|vs|info|huxentech|com|yourbrand|willdou|ai|en|Sydney|Melbourne|Kuala|Lumpur|Ltd|Inc|SaaS|API|PDF|App|iOS|Android|VIP|CTA|KPI|ROI|PPC|ROAS|CPC|CPA|CTR|IP|Wi|Fi|IT|HR|DTC|D2C|USD|CAD|GBP|EUR|AUD|SGD|MYR|Mandarin|Malay|Tamil|English|French|German|PDPC)$/;

const pages = ROUTES.map((r) => {
  const html = fs.readFileSync(path.join(SRC, r.file), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const text = strip(main);
  const zh = r.lang === 'zh-Hans';
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const h1s = [...main.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1]));
  const ctaRe = zh ? /href="\/zh\/(contact|free-website-audit)\/(#[^"]*)?"/ : /href="\/(contact|free-website-audit)\/(#[^"]*)?"/;
  const flags = [];
  if (!h1s.length || h1s.length > 1) flags.push(`h1 count ${h1s.length}`);
  if (!ctaRe.test(html)) flags.push('no enquiry CTA');
  for (const m of text.matchAll(/lorem ipsum|\bTODO\b|\bTBD\b|placeholder|sample testimonial|\bSample\b|示例客户|待补充|XXX/gi)) flags.push(`placeholder: "${m[0]}"`);
  // affirmative guarantees (disclaimers such as "not guaranteed" / 不承诺 / 不能保证 are fine)
  for (const m of text.matchAll(/.{0,30}(guarantee[ds]?|保证|确保排名|包上首页|稳上首页).{0,30}/gi)) {
    if (!/(not|never|no |cannot|can'?t|without|不|无法|能保证排名或)/i.test(m[0])) flags.push(`guarantee?: "${m[0].trim()}"`);
  }
  const numbers = [...text.matchAll(/(\d[\d,.]*\s?(%|\+|万|years?|年|projects?|clients?|个项目|位客户|家客户))/gi)].map((m) => m[0]);
  const latin = zh ? [...new Set((text.match(/[A-Za-z][A-Za-z'’-]{1,}/g) || []).filter((w) => !ALLOW.test(w)))] : [];
  if (latin.length) flags.push(`English in Chinese copy: ${latin.slice(0, 8).join(', ')}`);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { JSON.parse(m[1]); return 'ok'; } catch { return 'invalid'; } });
  if (ld.includes('invalid')) flags.push('invalid JSON-LD');
  const noAlt = (html.match(/<img\b(?![^>]*\salt=)[^>]*>/g) || []).length;
  if (noAlt) flags.push(`${noAlt} img without alt`);
  return { route: r.route, lang: zh ? 'zh' : 'en', group: group(r), title, desc, h1: h1s[0] || '', chars: text.length, numbers, ld: ld.length, flags, _g: grams(text) };
});

// uniqueness of metadata + closest sibling in the same group/language
const dup = (k) => { const m = new Map(); pages.forEach((p) => m.set(p[k], (m.get(p[k]) || 0) + 1)); return m; };
const dT = dup('title'), dD = dup('desc'), dH = dup('h1');
for (const p of pages) {
  if (dT.get(p.title) > 1) p.flags.push('duplicate title');
  if (dD.get(p.desc) > 1) p.flags.push('duplicate description');
  if (dH.get(p.h1) > 1) p.flags.push('duplicate H1');
  let best = 0, who = '';
  for (const q of pages) if (q !== p && q.lang === p.lang && q.group === p.group) { const s = sim(p._g, q._g); if (s > best) { best = s; who = q.route; } }
  p.closest = who ? { route: who, similarity: +best.toFixed(2) } : null;
  if (best > 0.6) p.flags.push(`very similar to ${who} (${Math.round(best * 100)}%)`);
}
const out = pages.map((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== '_g')));
fs.mkdirSync(path.join(SRC, 'nextjs/docs/round3'), { recursive: true });
fs.writeFileSync(path.join(SRC, 'nextjs/docs/round3/page-review.json'), JSON.stringify(out, null, 1));
const flagged = out.filter((p) => p.flags.length);
for (const p of flagged) console.log(`${p.route}\n   ${p.flags.join('\n   ')}`);
const nums = out.filter((p) => p.numbers.length);
console.log(`\nNumeric claims to review (${nums.length} pages):`);
const agg = new Map(); for (const p of nums) for (const n of p.numbers) agg.set(n, (agg.get(n) || 0) + 1);
console.log([...agg].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n}×${c}`).join('  '));
console.log(`\nPage review: ${out.length} pages, ${flagged.length} flagged`);
