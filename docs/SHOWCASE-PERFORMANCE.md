# Showcase and performance follow-up

Deployed on 15 December 2026 to https://www.huxentech.com/work/ and its Chinese equivalent.

The previous HUXENTECH portfolio API returned 90 entries. Six matched the six existing case studies; one other entry duplicated the same Guyang website. The remaining 83 entries were added as website showcases using their original portfolio images and website addresses. Images were converted to WebP; their total transfer size on disk is about 6.3 MB versus 16.7 MB for the originals, and they load lazily. The existing grid and sector filters remain in place; a show-more button reveals the collection in groups of 12. A no-JavaScript fallback shows all cards.

STLEA, Sleeping Stream and Xiaohui In China did not open successfully in browser tests on 15 December. Their cards open the original project image instead of the unavailable website. The original website addresses are retained in `build/content/showcase-legacy.json` for later review. A successful HTTP response from other websites is not an independent verification of current ownership, client authorization or historical results.

The exact GSAP, ScrollTrigger and Lenis files previously loaded from external CDNs are now served from the site's server. The inner-page glow animation measures cards near the viewport instead of every card on every frame. In a mobile-sized browser on the Chinese SEO page, off-screen glow-card geometry checks fell from approximately 210–235 per second to zero while the page was at the top. English and Chinese homes and representative Chinese inner pages retained their animation libraries and scrolling triggers in browser tests. The site layout and animation design were preserved.

The 89-card English and Chinese galleries were tested at 390 and 1440 CSS pixels, including filters, show-more, and the no-JavaScript fallback. All 83 new image URLs returned HTTP 200 and an image content type. Contact-form success and error states were checked using simulated server responses; no new enquiries were sent. The generated Next.js app passed type checking.

Loading measurements varied in a small lab sample and do not establish a real-user loading-time improvement or a Core Web Vitals score. No full physical-device, country-specific connectivity or production field-data assessment was performed.
