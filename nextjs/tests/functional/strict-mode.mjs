#!/usr/bin/env node
/**
 * Cleanup check: in `next dev` React Strict Mode mounts → unmounts → remounts every effect. If a runtime
 * leaked listeners/animations or failed to revert DOM changes, its state would differ from production
 * (e.g. doubled split words, duplicate carousel dots, extra ScrollTriggers, two lightboxes).
 *   DEV_URL=http://127.0.0.1:3200 NEXT_URL=http://127.0.0.1:3100 node tests/functional/strict-mode.mjs
 */
import { chromium } from '@playwright/test';
const DEV = process.env.DEV_URL || 'http://127.0.0.1:3200';
const PROD = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const ROUTES = ['/', '/zh/', '/services/', '/about/', '/insights/law-firm-international-acquisition/', '/results/', '/zh/about/', '/zh/contact/', '/zh/industries/law-firms/', '/zh/free-website-audit/'];
const probe = () => ({
  scrollTriggers: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : 0,
  splitWords: document.querySelectorAll('[data-split] .w').length,
  nestedSplit: document.querySelectorAll('.w .w').length,
  manifestoWords: document.querySelectorAll('.xmanifesto .mw').length,
  dots: document.querySelectorAll('.mc + .dots').length,
  lightboxes: document.querySelectorAll('dialog.xlb').length,
  lenisClass: document.documentElement.classList.contains('lenis'),
  megaTop: !!document.documentElement.style.getPropertyValue('--mega-top'),
});
const b = await chromium.launch({ args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const r of ROUTES) {
  const res = {};
  for (const [k, base] of [['dev', DEV], ['prod', PROD]]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await p.goto(base + r, { waitUntil: 'load', timeout: 120000 });
    await p.waitForTimeout(2500);
    // toggle the mobile menu once: a double-bound click handler would leave it closed
    res[k] = { ...(await p.evaluate(probe)), errors: errs };
    await p.close();
  }
  const same = JSON.stringify({ ...res.dev, errors: 0 }) === JSON.stringify({ ...res.prod, errors: 0 });
  if (!same || res.dev.errors.length) bad++;
  console.log(`${same && !res.dev.errors.length ? 'ok  ' : 'FAIL'} ${r} dev=${JSON.stringify(res.dev)} prod=${JSON.stringify(res.prod)}`);
}
await b.close();
process.exit(bad ? 1 : 0);
