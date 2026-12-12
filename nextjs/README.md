# HUXENTECH — Next.js migration

A **technical migration** of the HUXENTECH static site to **Next.js 16.5.1 (App Router) + React 19 + TypeScript**. It is not a redesign. Markup, CSS, graphics, copy, animations and URLs match the original. This is verified for every route, not assumed (see [Verification](#verification)).

The original static site in the repository root is **unchanged**. This app lives in `nextjs/` on the `nextjs-migration` branch.

---

## Quick start

```bash
cd nextjs
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Node 22+ is required; it was developed on Node 24.

| Script | What it does |
|---|---|
| `npm run generate` | Regenerates the pages, chrome components, homepage sections and CSS copies from the original HTML. |
| `npm run build` | Runs the production build. All 132 routes are prerendered as static HTML. |
| `npm run lint` / `npm run typecheck` | Runs ESLint and the strict TypeScript check. |
| `npm run test:dom` | Checks structural parity for **all** routes (needs `npm start`). |
| `npm run test:visual` | Runs pixel-diff visual regression against the original (both servers running). |
| `npm run test:e2e` | Runs the behavioural parity and accessibility suites in Chromium, Firefox and WebKit. |
| `npm run test:perf` | Measures Core Web Vitals in the lab, original vs Next.js. |

For the comparison tests, serve the original site on :8765 and this app on :3100:

```bash
(cd .. && python3 -m http.server 8765 --bind 127.0.0.1) &
npm run build && npx next start -p 3100 -H 127.0.0.1 &
```

---

## Architecture

```
app/
  (home-en)/page.tsx            /          ┐
  (home-zh)/zh/page.tsx         /zh/       │ one root layout per original
  (en)/…/page.tsx               64 pages   │ <html lang> / <body> attributes /
  (en-about)/about/page.tsx     /about/    │ stylesheet set, so each family keeps
  (zh)/zh/…/page.tsx            58 pages   │ its exact CSS cascade and no
  (zh-legal|zh-about|zh-contact|           │ styles leak between families
   zh-services|zh-results)/…    6 pages    ┘
  robots.ts, sitemap.ts         metadata routes
components/
  shell/RootShell.tsx           <html>/<body> wrapper used by every root layout
  chrome/                       shared site chrome, Server Components, prop-driven:
                                SvgDefs, FieldCanvas, ProgressTop, EnTopbar(zhHref), EnHeader,
                                EnFooter, ZhTopbar, ZhHeader(enHref, zhHref), ZhFooter, Home{En,Zh}*
  home/{en,zh}/*Section.tsx     homepage split into 10 section components per locale
  runtime/*Runtime.tsx          the ONLY Client Components; they render nothing and run the runtimes
  seo/JsonLd.tsx                structured data
lib/
  runtime/                      the original scripts, ported to TypeScript modules
    scope.ts                    disposable scope: listeners, rAF, timers, observers, DOM changes
    field.ts                    WebGL concentric-dash field + 2D fallback + dust
    choreography.ts             scroll-linked field keyframes (GSAP timeline + ScrollTrigger)
    home.ts                     homepage runtime (was the index.html inline script)
    pages.ts                    inner-page runtime (was /assets/v2/pages.js)
    navigation.ts               mega menu (was /assets/navigation.js)
    zh-shell.ts                 Chinese shell, results and contact form (was inner-shell/site/results/contact-form.js)
    gsap.ts                     gsap 3.12.5 + ScrollTrigger + lenis 1.1.13 (same versions as the CDN), bundled
  site.ts                       SITE_URL / INDEXABLE switches, robots policy
  routes.generated.ts           route manifest (sitemap + tests)
styles/                         original CSS copied verbatim (home inline <style> blocks, /assets/v2/site.css, /assets/*.css)
public/                         /media and /assets/fonts copied from the original
scripts/html-to-tsx.mjs         the migration generator
tests/                          visual, structure, functional, a11y, perf
```

### How the markup was migrated

`scripts/html-to-tsx.mjs` parses each original `index.html` with **parse5**, which builds the same DOM tree a browser does, and emits TSX node by node:
- **Attributes:** converted to React props (`class`→`className`, `stroke-width`→`strokeWidth`, `style` string→object, …).
- **Text nodes:** emitted as string expressions, so **every whitespace character is preserved**.
- **Shared regions:** the SVG sprite, topbar, header and footer become shared components. The generator **proves** each page's region is identical to its component after substituting props, and fails the build otherwise.
- **The homepage:** split into section components.
- **No markup shortcuts:** no `dangerouslySetInnerHTML`, iframes or raw-HTML injection. The only `dangerouslySetInnerHTML` is the official Next.js JSON-LD pattern, which serialises data, never markup.

Generated files carry a header comment. To change content, edit the generator or the source and re-run `npm run generate`. You can also edit the TSX directly and stop regenerating.

### Server vs Client Components

Everything is a Server Component except the six components in `components/runtime/`. Each renders `null` and runs its runtime in `useEffect`, after hydration. The runtimes never change markup before hydration, so there are **no hydration mismatches**; the behavioural suite asserts zero console errors.

### Animations and cleanup

GSAP, ScrollTrigger and Lenis now come from npm at the **same versions** the original loaded from the CDN. Every animation, timing, easing and keyframe is a 1:1 port. Each runtime registers its side effects on a `Scope`, and its `dispose()` reverts all of them:
- event listeners, through an `AbortController`;
- rAF loops, timers and observers;
- `gsap.context()` / `gsap.matchMedia()` animations;
- the Lenis instance and ticker hook, and ScrollTrigger listeners;
- injected nodes (lightbox, carousel dots) and DOM rewrites (split headings, manifesto words).

React Strict Mode and Fast Refresh can therefore mount, unmount and remount the runtimes without leaking or double-binding.

### Intentional deviations from Next.js defaults (and why)

| Decision | Reason |
|---|---|
| Plain `<a>` internal links, not `<Link>` | The original is a multi-page app whose runtimes initialise once per page load. Most links cross root layouts, which forces a full reload anyway. Prefetching 50+ routes per page would also cost bandwidth. |
| `<img>`, not `next/image` | The images are already pre-sized WebP with explicit width, height and lazy loading. `next/image` rewrites markup and styles, which would break pixel parity. |
| Original CSS imported verbatim | The brief required migrating, not replacing, the CSS. Next bundles and fingerprints it. |
| Google Fonts `<link>` on Chinese pages | Kept identical to the original. `next/font` renames families and would change rendering. |
| JSON-LD rendered in `<body>` | App Router pages cannot add arbitrary `<head>` scripts. Search engines read JSON-LD anywhere in the document, and no CSS selector depends on its position (verified). |
| Next's empty `<div hidden>` metadata boundary | Framework-internal, `display:none`. The structural test ignores exactly this node. |

---

## SEO

- **Metadata API:** titles, descriptions, canonicals, hreflang alternates, Open Graph and Twitter tags come from each original `<head>`, with the same values.
- **JSON-LD:** the original structured data is carried over unchanged: Organization, WebSite, WebPage, BreadcrumbList, FAQPage, Service, Article and CreativeWork. Additions use **only content already on the page**:
  - homepages: WebSite + WebPage, from the page title and description;
  - Chinese pages: canonical, OG and Twitter tags, plus Organization and WebSite (the same data as the English pages), a `zh-Hans` WebPage, and a BreadcrumbList built from the visible breadcrumb trail (52 of 64 pages; it is skipped wherever a crumb has no matching page).

  Nothing is invented: no ratings, reviews, addresses or prices.
- **`robots.ts` / `sitemap.ts`:** same rules and URL set (the 66 English pages) as the original files.
- **Indexing is off by default.** Pages are `noindex, nofollow`, and every response carries `X-Robots-Tag: noindex, nofollow`. Both switch off only when `INDEXABLE=1` **and** the deployment is Vercel *production*. Preview and development deployments can never be indexed, even if `INDEXABLE` is set.

| Env var | Default | Purpose |
|---|---|---|
| `SITE_URL` | `https://huxentech1122.vercel.app` | Canonical origin, used for metadataBase, sitemap and JSON-LD |
| `INDEXABLE` | unset | `1` allows indexing on production only |

No secrets are needed. The app reads no other environment variables, and `.env*` files are gitignored.

---

## Verification

Measured results are in [`docs/`](docs/): `MIGRATION_REPORT.md`, `dom-parity.json`, `visual-regression/`, `performance.md`.

1. **Structure, all 132 routes (`npm run test:dom`):** the server-rendered `<body>` must equal the original element by element: tags, attributes, and every text node including whitespace.
2. **Pixels (`npm run test:visual`):** Playwright captures the original and Next.js under identical conditions:
   - a seeded `Math.random`, re-seeded right before the field generates its geometry;
   - a fixed clock;
   - reduced motion, so animations rest in their final state and the field renders a fixed frame;
   - hardware WebGL.

   It stitches viewport tiles from top to bottom, so it compares what a visitor sees at every scroll position, including the field choreography and sticky header. pixelmatch then produces diff images, side-by-side composites (`visual-report/<browser>/<width>/<route>/side.png`), and `report.html` / `report.json`. Viewports: 1920, 1600, 1440, 1366, 1280, 1024, 768, 430, 390, 375, 320.
3. **Behaviour (`tests/functional`):** the same probes run on both sites with motion enabled, and the results must be equal:
   - ScrollTrigger count, split words, Lenis;
   - header scroll state, mega menu, mobile menu;
   - tabs, carousels, accordions, count-ups, forms;
   - the Willdou demo;
   - zero console errors on the Next.js pages.
4. **Accessibility (`tests/a11y`):** axe-core (WCAG 2.1 A/AA). The migration must not add violations.
5. **Performance (`tests/perf`):** LCP, CLS, INP and TBT under mobile throttling, compared side by side.

---

## Deploying

The live site is the static project on Vercel, which deploys from the repository root. **Do not change it.** To stage the migration:

1. In Vercel, create a **new project** from the same repository, with **Root Directory** = `nextjs` and **Framework** = Next.js. Build and output settings are auto-detected.
2. Leave `INDEXABLE` unset. Previews and the staging production URL stay `noindex`.
3. Push the `nextjs-migration` branch, or set it as the project's production branch, and review the deployment.
4. **Cut-over** (only after sign-off): move the domain to the new project, then set `SITE_URL=https://<domain>` and `INDEXABLE=1` on its production environment. The URLs are identical, so no redirects are required. `trailingSlash: true` keeps the original `/path/` form and 308-redirects `/path` to `/path/`.
5. **Rollback:** move the domain back to the static project.

The repository-root `.vercelignore` keeps `nextjs/` out of the existing static deployment.
