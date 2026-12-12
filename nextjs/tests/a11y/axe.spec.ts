/**
 * Accessibility: axe-core on ORIGINAL vs NEXT.JS. The migration must not introduce any violation the
 * original does not have. Pre-existing violations are reported (attached to the test) for follow-up.
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ORIG = process.env.ORIG_URL || "http://127.0.0.1:8765";
const NEXT = process.env.NEXT_URL || "http://127.0.0.1:3100";
const ROUTES = ["/", "/zh/", "/services/", "/services/seo/", "/industries/healthcare/", "/markets/usa/", "/work/statehive/",
  "/insights/law-firm-international-acquisition/", "/about/", "/contact/", "/free-website-audit/", "/results/", "/privacy-policy/",
  "/zh/about/", "/zh/contact/", "/zh/services/seo/", "/zh/results/"];

for (const route of ROUTES) {
  test(`axe ${route}`, async ({ browser }, info) => {
    const scan = async (base: string) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + route, { waitUntil: "load" });
      await page.waitForTimeout(500);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      await ctx.close();
      return Object.fromEntries(r.violations.map((v) => [v.id, v.nodes.length]));
    };
    const orig = await scan(ORIG);
    const next = await scan(NEXT);
    await info.attach("axe-violations.json", { body: JSON.stringify({ route, original: orig, nextjs: next }, null, 2), contentType: "application/json" });
    for (const [id, n] of Object.entries(next)) {
      expect(n, `${id}: Next.js has more violating nodes than the original`).toBeLessThanOrEqual(orig[id] ?? 0);
    }
  });
}
