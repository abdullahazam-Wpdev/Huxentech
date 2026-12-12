/**
 * Behavioural parity: the same interaction probes run against the ORIGINAL site and the NEXT.JS build,
 * with motion enabled, and their observable results must match.
 *   ORIG_URL=http://127.0.0.1:8765 NEXT_URL=http://127.0.0.1:3100 npx playwright test tests/functional
 */
import { test, expect, type Page } from "@playwright/test";

const ORIG = process.env.ORIG_URL || "http://127.0.0.1:8765";
const NEXT = process.env.NEXT_URL || "http://127.0.0.1:3100";

type Probe = Record<string, unknown>;

async function open(page: Page, base: string, route: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(base + route, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  return errors;
}

/** Static runtime state after load (no interaction). */
async function runtimeState(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const w = window as unknown as { ScrollTrigger?: { getAll(): unknown[] }; gsap?: unknown };
    return {
      gsap: !!w.gsap,
      scrollTriggers: w.ScrollTrigger ? w.ScrollTrigger.getAll().length : 0,
      splitWords: document.querySelectorAll("[data-split] .w").length,
      manifestoWords: document.querySelectorAll(".xmanifesto .mw").length,
      lenis: document.documentElement.classList.contains("lenis"),
      dots: document.querySelectorAll(".mc + .dots button").length,
      lightbox: document.querySelectorAll("dialog.xlb").length,
      fieldCanvas: (() => { const c = document.getElementById("field") as HTMLCanvasElement | null; return c ? [c.width > 0, c.height > 0] : null; })(),
      ptop: !!document.getElementById("ptop"),
    };
  });
}

async function headerOnScroll(page: Page): Promise<Probe> {
  await page.evaluate(() => scrollTo(0, 400));
  await page.waitForTimeout(700);
  const r = await page.evaluate(() => {
    const nav = document.querySelector("#nav, .inner-header");
    const ptop = document.getElementById("ptop");
    return { scrolled: nav?.classList.contains("scrolled") ?? null, hidebar: document.body.classList.contains("hidebar"), progressMoved: ptop ? ptop.style.transform !== "scaleX(0)" : null };
  });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  return r;
}

async function megaMenu(page: Page): Promise<Probe> {
  const drop = page.locator(".mega-drop summary").first();
  if (!(await drop.count()) || !(await drop.isVisible())) return { mega: "n/a" };
  await drop.click();
  const open1 = await page.evaluate(() => [...document.querySelectorAll<HTMLDetailsElement>(".mega-drop")].filter((d) => d.open).length);
  await page.keyboard.press("Escape");
  const open2 = await page.evaluate(() => [...document.querySelectorAll<HTMLDetailsElement>(".mega-drop")].filter((d) => d.open).length);
  return { megaOpenAfterClick: open1, megaOpenAfterEscape: open2, megaTop: await page.evaluate(() => !!document.documentElement.style.getPropertyValue("--mega-top")) };
}

async function mobileMenu(page: Page): Promise<Probe> {
  const btn = page.locator("#menuBtn, .inner-menu").first();
  if (!(await btn.count()) || !(await btn.isVisible())) return { mobileMenu: "n/a" };
  await btn.click();
  await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ open: !!document.querySelector("#nav.open, .inner-header.open"), expanded: document.querySelector("#menuBtn, .inner-menu")?.getAttribute("aria-expanded") }));
  await btn.click();
  await page.waitForTimeout(200);
  return { ...r, closedAgain: await page.evaluate(() => !document.querySelector("#nav.open, .inner-header.open")) };
}

async function components(page: Page): Promise<Probe> {
  const out: Probe = {};
  // tabs
  const tabs = page.locator("[data-tabs] [data-tab]");
  if ((await tabs.count()) > 1) {
    await tabs.nth(1).scrollIntoViewIfNeeded();
    await tabs.nth(1).click({ timeout: 10000 });
    out.tabs = await page.evaluate(() => { const box = document.querySelector("[data-tabs]")!; return [...box.querySelectorAll<HTMLElement>("[data-panel]")].map((p) => p.hidden); });
  }
  // carousel next button
  const next = page.locator("[data-carousel] .xcar-next").first();
  if ((await next.count()) && (await next.isVisible()) && !(await next.isEnabled())) out.carouselNextDisabled = true; // content fits: nothing to advance
  else if ((await next.count()) && (await next.isVisible())) {
    await next.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => document.querySelector<HTMLElement>("[data-carousel] .xcar-track")!.scrollLeft);
    await next.click({ timeout: 10000 });
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => document.querySelector<HTMLElement>("[data-carousel] .xcar-track")!.scrollLeft);
    out.carouselAdvanced = after > before;
  }
  // FAQ accordion
  const faq = page.locator(".xfaq details summary, .faq details summary").first();
  if ((await faq.count()) && (await faq.isVisible())) {
    await faq.scrollIntoViewIfNeeded();
    const was = await page.evaluate(() => (document.querySelector(".xfaq details, .faq details") as HTMLDetailsElement).open);
    await faq.click({ timeout: 10000 });
    await page.waitForTimeout(800);
    out.faqToggled = (await page.evaluate(() => (document.querySelector(".xfaq details, .faq details") as HTMLDetailsElement).open)) !== was;
  }
  // count-ups end on their original text
  const counts = page.locator("[data-count]");
  if (await counts.count()) {
    await counts.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(2600);
    out.countFinal = await page.evaluate(() => [...document.querySelectorAll("[data-count]")].slice(0, 6).map((e) => e.textContent));
  }
  // forms: submit is intercepted (mailto), page does not navigate
  const form = page.locator("form[data-mailto], form.contact-form").first();
  if (await form.count()) {
    out.formIntercepted = await page.evaluate(() => {
      const f = document.querySelector<HTMLFormElement>("form[data-mailto], form.contact-form")!;
      const ev = new Event("submit", { cancelable: true });
      f.reportValidity = () => false; // stop before location change; we only check the handler is attached
      f.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
  }
  return out;
}

async function willdou(page: Page): Promise<Probe> {
  if (!(await page.locator("#dash").count())) return {};
  const btn = page.locator('#dash .wd-nav button[data-go="seo"]');
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await page.waitForTimeout(1900);
  return { wdTitle: await page.locator("#wdTitle").textContent(), wdScore: await page.locator("#wdScore").textContent(), wdSeoOn: await page.locator('.wd-view[data-v="seo"]').evaluate((e) => e.classList.contains("on")) };
}

const DESKTOP = ["/", "/zh/", "/services/", "/services/seo/", "/about/", "/contact/", "/free-website-audit/", "/insights/law-firm-international-acquisition/", "/work/", "/markets/usa/", "/zh/about/", "/zh/contact/", "/zh/results/"];
const MOBILE = ["/", "/services/seo/", "/zh/services/"];

for (const route of DESKTOP) {
  test(`desktop parity ${route}`, async ({ browser }) => {
    const run = async (base: string) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const errors = await open(page, base, route);
      const r = { state: await runtimeState(page), header: await headerOnScroll(page), mega: await megaMenu(page), comp: await components(page), wd: await willdou(page) };
      await ctx.close();
      return { r, errors };
    };
    const a = await run(ORIG);
    const b = await run(NEXT);
    expect(b.r).toEqual(a.r);
    expect(b.errors, "Next.js console/page errors").toEqual([]);
  });
}

for (const route of MOBILE) {
  test(`mobile parity ${route}`, async ({ browser }) => {
    const run = async (base: string) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
      const page = await ctx.newPage();
      const errors = await open(page, base, route);
      const r = { state: await runtimeState(page), menu: await mobileMenu(page), header: await headerOnScroll(page) };
      await ctx.close();
      return { r, errors };
    };
    const a = await run(ORIG);
    const b = await run(NEXT);
    expect(b.r).toEqual(a.r);
    expect(b.errors, "Next.js console/page errors").toEqual([]);
  });
}
