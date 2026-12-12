# Migration report: original HTML vs Next.js

Verification run 2026-12-12 against the final content, which includes the Round 2 Chinese changes. Both sites were served locally: the original static files on :8765 and the `next build` + `next start` production build on :3100. All results below are measured. Raw data: [`dom-parity.json`](dom-parity.json), [`zh-round2-acceptance.json`](zh-round2-acceptance.json), [`visual-regression/report.json`](visual-regression/report.json), [`performance.md`](performance.md).

## Summary

| Check | Scope | Result |
|---|---|---|
| DOM parity: every element, attribute and text node of `<body>` | all 132 routes | **132/132 identical** |
| Pixel diff (stitched viewport tiles, pixelmatch), Chromium | all 132 routes at 1440 + 390; 25 key routes at 1920, 1600, 1366, 1280, 1024, 768, 430, 375, 320 | **489/489 pass** (≤ 0.1% differing pixels; almost all at 0.000%) |
| Pixel diff, Firefox | 25 key routes at 1440, 768, 390 | 69/75 pass. All 6 flagged pages (0.10–0.97%) have **identical layout geometry** (see below) |
| Layout geometry, every element's box within 0.5 px (CSS animations frozen) | flagged Firefox pages + Chinese pages in Chromium | **0 mismatched elements** |
| Behaviour parity: runtime state, header, mega menu, mobile menu, tabs, carousels, accordions, count-ups, forms, Willdou demo, zero console errors | 13 desktop + 3 mobile routes × Chromium, Firefox | **pass** |
| Accessibility: axe-core WCAG 2.1 A/AA, no new violations vs the original | 17 routes × Chromium, Firefox | **pass** |
| React Strict Mode cleanup: dev state equals production | 10 routes | **10/10** |
| Mobile overflow: no horizontal scroll, no clipped or off-screen text | all 132 routes at 320, 375, 390 | **0 issues** |
| Round 2 Chinese acceptance | all 66 Chinese routes + homepage requirements | **530/530** |
| `next build`, `tsc --noEmit`, `eslint` | | clean |

### Firefox pixel flags
The six flagged pages contain infinite CSS rotations (`xspin`, on the orbit and avatar rings). These keep running under reduced motion, so the two captures catch them at different phases. Measured with animations frozen, every element on those pages matches in position and size, 7,350 elements in total. The flags are capture timing, not layout.

### WebKit (Safari): not run
Playwright's WebKit build needs Ubuntu system libraries (libgtk-4, libicu74, …) that are absent on this Fedora development sandbox, and installing host packages was out of reach. No WebKit result is claimed. The HTML is DOM-identical to the original and the CSS is byte-identical, so Safari receives exactly what it received before, but that is reasoning, not a test result. Run `npx playwright test --project=webkit` and `node tests/visual/compare.mjs --browsers webkit` on a macOS or Ubuntu machine to close this out.

## Core Web Vitals (lab)
Mobile profile: 390×844, 4× CPU slowdown, 150 ms RTT / 1.6 Mbps. Median of 3 runs. Reduced motion is on, so LCP reflects the static paint. See [`performance.md`](performance.md) for the full table.

- **CLS:** at most 0.068 on every route (target ≤ 0.1) ✅
- **INP:** 40–120 ms (target ≤ 200 ms) ✅
- **LCP**, where Chrome reports it (homepages, Chinese pages): 796–1,288 ms (target ≤ 2.5 s) ✅
- **English inner pages:** Chrome emits **no LCP entry, for the original and the migration alike**. The H1 is visible and unanimated, and the cause was not identified. FCP on those pages is 852–2,036 ms on Next.js versus 1,640–1,888 ms on the original. This is an open item to investigate with field data (CrUX / Vercel Speed Insights) after launch.
- **TBT** is higher on several Next.js pages (React hydration). INP is still well within target.
- **Transfer size:** Chinese pages grow from about 60–80 KB to about 160 KB. That is the React runtime, which the static Chinese pages never needed.

## Defects found and fixed during verification
1. **Chinese inner pages were missing the mega-menu runtime.** The original loads `navigation.js` there. The behaviour suite caught it, the generator now adds `NavigationRuntime` to every Chinese layout, and the test is re-verified.
2. **Test-harness defects, not site defects:**
   - an hreflang regex captured the origin as part of the path;
   - a click on a disabled carousel button hung the suite;
   - a browser that failed to launch crashed the report writer.
