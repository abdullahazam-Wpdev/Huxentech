#!/usr/bin/env node
/**
 * Layout geometry parity: after load, every element's box (x, y, width, height) in the ORIGINAL and the
 * NEXT.JS page must match within 0.5 px. Also reports horizontal scroller offsets.
 *   node tests/structure/layout-geometry.mjs firefox 1440 /about/,/insights/
 */
import { chromium, firefox, webkit } from '@playwright/test';
const [bn = 'chromium', vw = '1440', routes = '/'] = process.argv.slice(2);
const ORIG = process.env.ORIG_URL || 'http://127.0.0.1:8765', NEXT = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const L = { chromium, firefox, webkit }[bn];
const b = await L.launch();
let bad = 0;
async function boxes(base, route) {
  const ctx = await b.newContext({ viewport: { width: +vw, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(base + route, { waitUntil: 'load', timeout: 90000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    // freeze CSS animations (e.g. the infinite xspin rings) at t=0 so both pages are measured at the same phase
    document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; });
    const out = [];
    const els = document.querySelectorAll('body *');
    for (const el of els) {
      if (el.closest('script,style,next-route-announcer') || (el.tagName === 'DIV' && el.hasAttribute('hidden') && el.parentElement === document.body)) continue;
      const b = el.getBoundingClientRect();
      out.push([el.tagName, Math.round(b.x * 2) / 2, Math.round((b.y + scrollY) * 2) / 2, Math.round(b.width * 2) / 2, Math.round(b.height * 2) / 2]);
    }
    const scrollers = [...els].filter((e) => e.scrollWidth > e.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX)).map((e) => [e.className.toString().slice(0, 30), e.scrollLeft]);
    return { out, scrollers };
  });
  await ctx.close();
  return r;
}
for (const route of routes.split(',')) {
  const a = await boxes(ORIG, route), n = await boxes(NEXT, route);
  const diffs = [];
  const len = Math.min(a.out.length, n.out.length);
  for (let i = 0; i < len; i++) {
    const x = a.out[i], y = n.out[i];
    if (x[0] !== y[0] || x.slice(1).some((v, k) => Math.abs(v - y[k + 1]) > 0.5)) diffs.push({ i, orig: x, next: y });
  }
  const ok = !diffs.length && a.out.length === n.out.length;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'DIFF'} ${bn} ${vw} ${route} elements ${a.out.length}/${n.out.length} mismatched ${diffs.length}${diffs.length ? ' first ' + JSON.stringify(diffs.slice(0, 3)) : ''}\n     scrollers orig ${JSON.stringify(a.scrollers)} next ${JSON.stringify(n.scrollers)}`);
}
await b.close();
process.exit(bad ? 1 : 0);
