#!/usr/bin/env node
/** Round 3 §5: contact forms in the browser — success, error, rate-limit and not-configured states, EN + ZH. */
import { chromium } from '@playwright/test';
const BASE = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const b = await chromium.launch();
let bad = 0;
const CASES = [['ok', 200, { ok: true, stored: true }], ['rate', 429, { ok: false, error: 'rate_limited' }], ['error', 500, { ok: false, error: 'server' }], ['unconfigured', 503, { ok: false, error: 'not_configured' }]];
for (const route of ['/zh/contact/', '/contact/']) {
  for (const [name, status, body] of CASES) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    let sent = null;
    await p.route('**/api/contact/', (r) => { sent = JSON.parse(r.request().postData() || '{}'); r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }); });
    await p.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(3000); // a human takes > 2.5 s; the server rejects faster submissions
    const zh = route.startsWith('/zh');
    const form = p.locator(zh ? 'form.contact-form' : 'form[data-form=contact]');
    // submit with no service first: must be blocked client-side
    await form.locator('[name=name]').fill(zh ? '测试用户' : 'Test User');
    await form.locator('[name=email]').fill('test@example.com');
    if (zh) await form.locator('select[name=services]').selectOption([]).catch(() => {});
    await form.locator('[type=submit]').click();
    await p.waitForTimeout(300);
    const blocked = sent === null;
    if (zh) await form.locator('select[name=services]').selectOption(['Google SEO']);
    else await form.locator('label:has(input[name=services][value=SEO])').click();
    await form.locator('[type=submit]').click();
    await p.waitForTimeout(1200);
    const msg = (await form.locator('.form-status,.xform-status').first().textContent()) || '';
    const expect = { ok: zh ? '提交成功' : 'Thank you', rate: zh ? '提交过于频繁' : 'Too many', error: zh ? '提交暂时未成功' : 'could not be sent', unconfigured: zh ? '邮件应用' : 'email app' }[name];
    const ok = blocked && sent && sent.services?.length === 1 && sent.t >= 2500 && sent.hp === '' && msg.includes(expect);
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${route} ${name}: blockedWithoutService=${blocked} payload=${sent ? JSON.stringify({ form: sent.form, lang: sent.lang, services: sent.services }) : null} status="${msg.slice(0, 40)}"`);
    await p.close();
  }
}
await b.close();
process.exit(bad ? 1 : 0);
