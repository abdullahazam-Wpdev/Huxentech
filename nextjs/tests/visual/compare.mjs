#!/usr/bin/env node
/**
 * Visual regression: ORIGINAL static site vs NEXT.JS migration.
 *
 *   ORIG_URL=http://127.0.0.1:8765 NEXT_URL=http://127.0.0.1:3100 \
 *   node tests/visual/compare.mjs --browsers chromium,firefox,webkit --viewports 1440,390 --routes key|all|/about/,/zh/ [--out dir] [--jobs 4]
 *
 * Determinism: both sides get the same seeded Math.random, a fixed clock, reduced motion (static final
 * animation states; the field renders a fixed frame at t=2), the same viewport and a full lazy-load pass.
 * Output: <out>/<browser>/<vw>/<slug>/{orig,next,diff}.png for mismatches, side-by-side composites,
 * report.json and report.html.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '../..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']] : a), []));
const ORIG = process.env.ORIG_URL || 'http://127.0.0.1:8765';
const NEXT = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const OUT = path.resolve(APP, args.out || 'visual-report');
const JOBS = +(args.jobs || 2);
const THRESH = +(args.fail || 0.1); // % of differing pixels that counts as a failure
const BROWSERS = (args.browsers || 'chromium').split(',');
const VIEWPORTS = (args.viewports || '1920,1600,1440,1366,1280,1024,768,430,390,375,320').split(',').map(Number);
const HEIGHT = (w) => (w >= 1280 ? 900 : w >= 768 ? 1024 : 844);

const routesSrc = fs.readFileSync(path.join(APP, 'lib/routes.generated.ts'), 'utf8');
const ALL = JSON.parse(routesSrc.slice(routesSrc.indexOf('= [') + 2, routesSrc.lastIndexOf(']') + 1)).map((r) => r.route);
export const KEY = ['/', '/zh/', '/services/', '/services/seo/', '/industries/', '/industries/healthcare/', '/markets/', '/markets/usa/', '/work/',
  '/work/statehive/', '/insights/', '/insights/law-firm-international-acquisition/', '/about/', '/contact/', '/free-website-audit/', '/results/',
  '/testimonials/', '/privacy-policy/', '/solutions/overseas-chinese-business/', '/zh/about/', '/zh/contact/', '/zh/services/', '/zh/results/',
  '/zh/services/seo/', '/zh/privacy-policy/'];
const ROUTES = args.routes === 'all' ? ALL : args.routes && args.routes !== 'key' ? args.routes.split(',') : KEY;
for (const r of ROUTES) if (!ALL.includes(r)) throw new Error(`unknown route ${r}`);

// Seeded PRNG, re-seeded when #field / #dust request a context: both builds generate their random geometry right
// after that call, so other Math.random consumers (framework code) cannot shift the sequence.
const SEED = `(() => { let s = 0; const seed = (v) => { s = v; }; seed(0x2f6e2b1);
  Math.random = function () { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) { if (this.id === 'field' && !this.__seeded) { this.__seeded = 1; seed(0x1234567); } if (this.id === 'dust' && !this.__seeded) { this.__seeded = 1; seed(0x7654321); } return gc.apply(this, a); };
})();`;

async function capture(browser, base, route, vw) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: HEIGHT(vw) }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'UTC' });
  await ctx.addInitScript(SEED);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00Z'));
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || /hydrat/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 300)));
  const res = await page.goto(base + route, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  // lazy-load pass: walk the page, then return to the top
  await page.evaluate(async () => {
    const step = innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 5000); }))));
  });
  await page.waitForTimeout(700);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // stitched viewport tiles: what a visitor sees at each scroll position (field choreography, sticky header, ...)
  const vh = HEIGHT(vw);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const max = Math.max(0, total - vh);
  const out = new PNG({ width: vw, height: total });
  for (let y = 0; y < total; y += vh) {
    const sy = Math.min(y, max);
    await page.evaluate((v) => scrollTo(0, v), sy);
    // settle: decode every image in view (decoding="async" images can paint a frame late), then let
    // IntersectionObserver callbacks + the render loop run before capturing
    await page.evaluate(async () => {
      // only images the browser has actually loaded (lazy images in horizontal carousels may never load);
      // each decode is capped so a stalled image can never hang the run
      const inView = [...document.images].filter((i) => { const b = i.getBoundingClientRect(); return i.complete && i.naturalWidth > 0 && b.bottom > -50 && b.top < innerHeight + 50; });
      await Promise.all(inView.map((i) => Promise.race([i.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))])));
      for (let k = 0; k < 3; k++) await new Promise((r) => requestAnimationFrame(r));
    });
    await page.waitForTimeout(250);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const tile = PNG.sync.read(await page.screenshot({ animations: 'disabled', caret: 'hide', timeout: 60000 }));
    const off = y - sy; // rows already covered when the last tile is clamped to the bottom
    PNG.bitblt(tile, out, 0, off, Math.min(vw, tile.width), Math.min(tile.height - off, total - y), 0, y);
  }
  const status = res ? res.status() : 0;
  await ctx.close();
  return { png: out, errors, status };
}

function pad(img, w, h) {
  if (img.width === w && img.height === h) return img;
  const o = new PNG({ width: w, height: h });
  o.data.fill(0);
  for (let i = 3; i < o.data.length; i += 4) o.data[i] = 255; // opaque black padding
  PNG.bitblt(img, o, 0, 0, img.width, img.height, 0, 0);
  return o;
}
function downscale(img, f) {
  const w = Math.max(1, Math.floor(img.width / f)), h = Math.max(1, Math.floor(img.height / f));
  const o = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((Math.floor(y * f) * img.width) + Math.floor(x * f)) * 4, di = (y * w + x) * 4;
    o.data[di] = img.data[si]; o.data[di + 1] = img.data[si + 1]; o.data[di + 2] = img.data[si + 2]; o.data[di + 3] = 255;
  }
  return o;
}
function sideBySide(imgs, gap = 16) {
  const w = imgs.reduce((s, i) => s + i.width, 0) + gap * (imgs.length - 1), h = Math.max(...imgs.map((i) => i.height));
  const o = new PNG({ width: w, height: h });
  for (let i = 0; i < o.data.length; i += 4) { o.data[i] = 255; o.data[i + 1] = 0; o.data[i + 2] = 255; o.data[i + 3] = 255; }
  let x = 0;
  for (const im of imgs) { PNG.bitblt(im, o, 0, 0, im.width, im.height, x, 0); x += im.width + gap; }
  return o;
}
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\/|\/$/g, '').replace(/\//g, '__'));
const write = (f, png) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, PNG.sync.write(png)); };

const LAUNCH = { chromium, firefox, webkit };
const results = [];
for (const bn of BROWSERS) {
  // one browser per worker: WebGL pages rendering in software share a GPU process, which starves screenshots
  const launch = () => LAUNCH[bn].launch(bn === 'chromium' ? { args: (process.env.PW_GL_ARGS || '--enable-gpu --use-angle=gl --ignore-gpu-blocklist').split(' ') } : {});
  const jobs = [];
  for (const vw of VIEWPORTS) for (const route of ROUTES) jobs.push({ vw, route });
  let next = 0;
  const worker = async () => {
    let browser;
    try { browser = await launch(); }
    catch (e) { // e.g. WebKit without its host libraries: record every job as not run instead of crashing the report
      while (next < jobs.length) { const { vw, route } = jobs[next++]; results.push({ browser: bn, vw, route, fail: true, error: 'browser failed to launch: ' + String(e.message).split('\n')[0] }); }
      console.log(`ERR  ${bn} could not launch`); return;
    }
    while (next < jobs.length) {
      const { vw, route } = jobs[next++];
      const t = Date.now();
      try {
        const compare = async () => {
          const a = await capture(browser, ORIG, route, vw);
          const b = await capture(browser, NEXT, route, vw);
          const W = Math.max(a.png.width, b.png.width), H = Math.max(a.png.height, b.png.height);
          const A = pad(a.png, W, H), B = pad(b.png, W, H);
          const D = new PNG({ width: W, height: H });
          const diff = pixelmatch(A.data, B.data, D.data, W, H, { threshold: 0.1, includeAA: false, alpha: 0.2 });
          return { a, b, A, B, D, diff, pct: (diff / (W * H)) * 100 };
        };
        let c = await compare();
        let firstAttemptPct = null;
        if (c.pct > THRESH && c.a.png.height === c.b.png.height) { firstAttemptPct = +c.pct.toFixed(4); c = await compare(); } // capture-timing retry (recorded)
        const { a, b, A, B, D, diff, pct } = c;
        const dir = path.join(OUT, bn, String(vw), slug(route));
        const fail = pct > THRESH || a.png.height !== b.png.height || b.status !== 200;
        fs.rmSync(dir, { recursive: true, force: true });
        const f = vw >= 1024 ? 4 : 2;
        write(path.join(dir, 'side.png'), sideBySide([downscale(A, f), downscale(B, f), downscale(D, f)]));
        if (fail) { write(path.join(dir, 'orig.png'), a.png); write(path.join(dir, 'next.png'), b.png); write(path.join(dir, 'diff.png'), D); }
        const r = { browser: bn, vw, route, diffPixels: diff, diffPct: +pct.toFixed(4), origSize: [a.png.width, a.png.height], nextSize: [b.png.width, b.png.height], status: b.status, firstAttemptPct, origErrors: a.errors, nextErrors: b.errors, fail, ms: Date.now() - t };
        results.push(r);
        console.log(`${fail ? 'FAIL' : 'ok  '} ${bn} ${vw} ${route} ${pct.toFixed(3)}% ${a.png.height}/${b.png.height}${b.errors.length ? ' errors:' + b.errors.length : ''}`);
      } catch (e) {
        results.push({ browser: bn, vw, route, fail: true, error: String(e.message || e).slice(0, 400) });
        console.log(`ERR  ${bn} ${vw} ${route} ${String(e.message || e).slice(0, 200)}`);
      }
    }
    await browser.close();
  };
  await Promise.all(Array.from({ length: JOBS }, worker));
}

/* ------------------------------------------------ reports (merged with earlier runs) */
fs.mkdirSync(OUT, { recursive: true });
const RJ = path.join(OUT, 'report.json');
const prev = fs.existsSync(RJ) ? JSON.parse(fs.readFileSync(RJ, 'utf8')) : [];
const key = (r) => `${r.browser}|${r.vw}|${r.route}`;
const merged = new Map(prev.map((r) => [key(r), r]));
results.forEach((r) => merged.set(key(r), r));
const all = [...merged.values()].sort((a, b) => key(a).localeCompare(key(b)));
fs.writeFileSync(RJ, JSON.stringify(all, null, 1));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rows = all.map((r) => `<tr class="${r.fail ? 'f' : 'p'}"><td>${r.browser}</td><td>${r.vw}</td><td><a href="${r.browser}/${r.vw}/${slug(r.route)}/side.png">${esc(r.route)}</a></td><td>${r.diffPct ?? '—'}%</td><td>${r.origSize ? r.origSize.join('×') : ''}</td><td>${r.nextSize ? r.nextSize.join('×') : ''}</td><td>${r.fail ? 'FAIL' : 'pass'}</td><td>${esc([...(r.nextErrors || []), r.error || ''].filter(Boolean).join(' | '))}</td></tr>`).join('\n');
const pass = all.filter((r) => !r.fail).length;
fs.writeFileSync(path.join(OUT, 'report.html'), `<!doctype html><meta charset="utf-8"><title>Visual regression report</title>
<style>body{font:14px system-ui;margin:24px;background:#fff;color:#111}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}tr.f td{background:#fff1f1}tr.p td:nth-child(7){color:#0a7a2f}</style>
<h1>Original vs Next.js — visual regression</h1><p>${pass}/${all.length} comparisons pass (failure = more than ${THRESH}% pixels differ, page height differs, or non-200). Generated ${new Date().toISOString()}.</p>
<p>Each link opens a side-by-side image: <b>original | Next.js | pixel diff</b> (downscaled).</p>
<table><tr><th>Browser</th><th>Width</th><th>Route</th><th>Diff</th><th>Original</th><th>Next.js</th><th>Result</th><th>Console errors (Next.js)</th></tr>${rows}</table>`);
console.log(`\n${results.filter((r) => !r.fail).length}/${results.length} pass this run; report: ${path.relative(APP, path.join(OUT, 'report.html'))}`);
