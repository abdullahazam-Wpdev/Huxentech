# Huxentech

Static landing page for HUXENTECH — global websites, SEO, GEO and AI-powered growth.

- `index.html` — the full single-page site (inline CSS and JS)
- `media/` — images and flags

To preview locally, open `index.html` in a browser.

## Inner pages (generated)

All English inner pages (services, industries, markets, work, insights, about, contact, legal…) are generated:

```sh
node build/build.mjs
```

- `build/content/*.mjs` — page content (services, industries, markets, case studies, articles)
- `build/pages.css`, `build/runtime.js` — inner-page styles and runtime (copied to `assets/v2/`)
- Header, footer, base styles and the WebGL field are extracted from `index.html` on every build, so inner pages always match the homepage.
- `build/source/` — content preserved from the previous inner pages.

Edit the content or templates, run the build, and commit the generated HTML. The `zh/` pages are not generated yet.
