#!/usr/bin/env node
/** Mobile layout check (§14): no horizontal page scroll and no text overflowing its box at phone widths, every route. */
import fs from 'node:fs';
import { chromium } from '@playwright/test';
const BASE = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const src = fs.readFileSync(new URL('../../lib/routes.generated.ts', import.meta.url), 'utf8');
const ROUTES = JSON.parse(src.slice(src.indexOf('= [') + 2, src.lastIndexOf(']') + 1)).map((r) => r.route);
const WIDTHS = (process.argv[2] || '320,375,390').split(',').map(Number);
const b = await chromium.launch();
const problems = [];
for (const w of WIDTHS) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  for (const r of ROUTES) {
    await p.goto(BASE + r, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))]));
    await p.waitForTimeout(300);
    const res = await p.evaluate(() => {
      const doc = document.documentElement, vw = doc.clientWidth;
      const out = { pageScroll: doc.scrollWidth > vw + 1 ? doc.scrollWidth : 0, text: [] };
      for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a.btn, main button, footer a, footer h2, header a, .topbar span')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[aria-hidden="true"], .wd-stage, .track, .client-track, .mc, [data-carousel], .xh-track, .marquee')) continue;
        // items inside an intentional horizontal scroller / clipping container are not overflow bugs
        let a = el.parentElement, inScroller = false;
        while (a && a !== document.body) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { inScroller = true; break; } a = a.parentElement; }
        if (inScroller) continue;
        const rc = el.getBoundingClientRect();
        if (!rc.width) continue;
        const over = el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'visible' ? 'clipped' : (rc.right > vw + 1 || rc.left < -1) ? 'offscreen' : '';
        if (over) out.text.push(`${over} <${el.tagName.toLowerCase()}> "${(el.textContent || '').trim().slice(0, 40)}" ${Math.round(rc.left)}..${Math.round(rc.right)}`);
      }
      return out;
    });
    if (res.pageScroll || res.text.length) problems.push({ w, r, ...res, text: res.text.slice(0, 4) });
  }
  await ctx.close();
}
await b.close();
for (const x of problems) console.log(`${x.w} ${x.r}${x.pageScroll ? ' PAGE SCROLLS to ' + x.pageScroll : ''}\n   ${x.text.join('\n   ')}`);
console.log(`\nmobile overflow: ${problems.length} issue(s) across ${ROUTES.length} routes × ${WIDTHS.join('/')}px`);
