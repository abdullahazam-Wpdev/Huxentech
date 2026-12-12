# Migration checklist

Status key: ✅ done and verified · ⏳ needs owner action

## Phase 1 — Analysis & protection
- ✅ Original HTML untouched. The work lives on branch `nextjs-migration`, in the folder `nextjs/`. The generator only reads the originals.
- ✅ Inventory: 132 pages (66 EN, 66 ZH) in 8 asset groups, mapped to 10 root layouts (see [docs/route-inventory.md](docs/route-inventory.md)).
- ✅ Runtime inventory: homepage inline script (EN/ZH differ only in 5 strings), `pages.js`, `navigation.js`, `inner-shell.js`, `site.js`, `results.js`, `contact-form.js`, and the home dropdown snippet.

## Phase 2 — Baseline
- ✅ Original served locally (:8765). The Playwright baseline is captured on every visual run, under identical deterministic conditions for both sites.

## Phase 3 — Scaffold
- ✅ Next.js 16.5.1, React 19.3.1, TypeScript strict, App Router, ESLint, no Tailwind.
- ✅ `public/media` and `public/assets/fonts` are copies; the originals stay in place.
- ✅ Route groups with one root layout per `<html>`/`<body>`/stylesheet family, so each family keeps its exact CSS order.

## Phase 4 — Components
- ✅ Shared chrome as Server Components (SvgDefs, FieldCanvas, ProgressTop, topbars, headers, footers). Variant props (language links) are proven by the generator.
- ✅ The homepage is split into 10 section components per locale.

## Phase 5 — Pages
- ✅ All 132 routes are generated from the parse5 DOM. URLs are unchanged, with `trailingSlash: true`. No redirects were needed.
- ✅ No iframe, and no `dangerouslySetInnerHTML` for markup.

## Phase 6 — Animations & interactivity
- ✅ The WebGL field, dust, GSAP 3.12.5, ScrollTrigger, Lenis 1.1.13, tabs, carousels, stacking cards, pinned horizontal scroll, lightbox, accordions, count-ups, clocks, manifesto, split headings, Willdou demo, mega menu, mobile menus, results carousels and mailto forms are all ported 1:1 to TypeScript.
- ✅ Disposable `Scope` cleanup, verified under React Strict Mode: the dev state equals production on 8 routes, with no console or hydration errors.

## Phase 7 — SEO
- ✅ Metadata API with the original titles, descriptions, canonicals, hreflang, OG and Twitter tags.
- ✅ JSON-LD carried over: Organization, WebSite, WebPage, BreadcrumbList, FAQPage, Service, Article, CreativeWork.
- ✅ Real-content additions: WebSite + WebPage on the homepages; canonical, OG, WebPage and visible-breadcrumb BreadcrumbList on the Chinese pages.
- ✅ `robots.ts` and `sitemap.ts` match the originals.
- ✅ Staging can't be indexed: meta `noindex` plus `X-Robots-Tag` unless `INDEXABLE=1` on Vercel production.

## Phase 8 — Visual regression
- ✅ DOM parity: 132/132 routes identical (`docs/dom-parity.json`).
- ✅ Pixel diffs: Chromium 489/489 (11 viewports); Firefox 69/75, with the 6 flags proven to be animation phase by geometry parity. ⚠️ WebKit could not run on this machine. See [docs/MIGRATION_REPORT.md](docs/MIGRATION_REPORT.md).

## Phase 9 — QA
- ✅ Behavioural parity suite (Chromium, Firefox). ⚠️ WebKit not run (missing host libraries).
- ✅ axe-core: no new violations compared with the original.
- ✅ Core Web Vitals measured in the lab ([docs/MIGRATION_REPORT.md](docs/MIGRATION_REPORT.md)).
- ✅ `next build`, `tsc --noEmit` and `eslint` all pass.

## Phase 10 — Delivery
- ✅ README with architecture, testing and deployment instructions.
- ✅ Deployment approved by the owner: the Next.js app is deployed to its own Vercel project, and the static site is updated through `main`.

## Round 2 (Chinese content, links, SEO)
- ✅ See [../docs/ZH-ROUND2.md](../docs/ZH-ROUND2.md); 530/530 acceptance checks pass ([docs/zh-round2-acceptance.json](docs/zh-round2-acceptance.json)).
