#!/usr/bin/env node
/**
 * Core Web Vitals lab measurement (Chromium + CDP throttling), original vs Next.js.
 *   node tests/perf/vitals.mjs [--routes /,/services/] [--runs 3]
 * Profile: 390x844 mobile viewport, 4x CPU slowdown, 150 ms RTT / 1.6 Mbps down / 750 kbps up.
 * LCP + CLS via PerformanceObserver; INP from Event Timing entries of a scripted tap on the menu button;
 * TBT = sum of (long task - 50 ms) before the page settles. Median of N runs is reported.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const ORIG = process.env.ORIG_URL || 'http://127.0.0.1:8765';
const NEXT = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const ROUTES = (args.routes || '/,/zh/,/services/,/services/seo/,/about/,/contact/,/free-website-audit/,/insights/law-firm-international-acquisition/,/zh/about/,/zh/services/seo/').split(',');
const RUNS = +(args.runs || 3);
const OUT = path.resolve(process.cwd(), args.out || 'perf-report');

const OBS = `(() => {
  window.__v = { lcp: 0, fcp: 0, cls: 0, tbt: 0, inp: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__v.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.lcp = e.renderTime || e.loadTime || e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__v.inp = Math.max(window.__v.inp, e.duration); }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
})();`;

async function measure(browser, url) {
  // reducedMotion: hero text otherwise animates in from a clipped/transparent state, which Chrome never reports as LCP (both builds)
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: process.env.RM === '0' ? 'no-preference' : 'reduce' });
  await ctx.addInitScript(OBS);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  const loadMs = Date.now() - t;
  await page.waitForTimeout(3000);
  const btn = page.locator('#menuBtn, .inner-menu').first();
  if (await btn.count() && await btn.isVisible()) { await btn.tap(); await page.waitForTimeout(600); }
  const v = await page.evaluate(() => window.__v);
  const bytes = await page.evaluate(() => performance.getEntriesByType('resource').reduce((s, e) => s + (e.transferSize || 0), 0) + (performance.getEntriesByType('navigation')[0]?.transferSize || 0));
  await ctx.close();
  return { ...v, loadMs, kb: Math.round(bytes / 1024) };
}
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

const browser = await chromium.launch({ args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] });
const rows = [];
for (const route of ROUTES) {
  const r = {};
  for (const [name, base] of [['original', ORIG], ['nextjs', NEXT]]) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, base + route));
    r[name] = Object.fromEntries(['fcp', 'lcp', 'cls', 'inp', 'tbt', 'loadMs', 'kb'].map((k) => [k, +median(runs.map((x) => x[k])).toFixed(k === 'cls' ? 3 : 0)]));
  }
  rows.push({ route, ...r });
  console.log(route.padEnd(48), 'orig', JSON.stringify(r.original), '\n'.padEnd(50), 'next', JSON.stringify(r.nextjs));
}
await browser.close();
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'vitals.json'), JSON.stringify(rows, null, 1));
const ok = (v, t) => (v <= t ? '✅' : '❌');
const md = ['| Route | FCP orig → next (ms) | LCP orig → next (ms) | CLS orig → next | INP orig → next (ms) | TBT orig → next (ms) | Transfer orig → next (KB) |', '|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| \`${r.route}\` | ${r.original.fcp} → ${r.nextjs.fcp} | ${r.original.lcp} → **${r.nextjs.lcp}** ${ok(r.nextjs.lcp, 2500)} | ${r.original.cls} → **${r.nextjs.cls}** ${ok(r.nextjs.cls, 0.1)} | ${r.original.inp} → **${r.nextjs.inp}** ${ok(r.nextjs.inp, 200)} | ${r.original.tbt} → ${r.nextjs.tbt} | ${r.original.kb} → ${r.nextjs.kb} |`)].join('\n');
fs.writeFileSync(path.join(OUT, 'vitals.md'), md + '\n');
console.log('\n' + md);
