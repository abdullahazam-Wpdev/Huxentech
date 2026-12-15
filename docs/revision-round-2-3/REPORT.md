# HUXENTECH revisions: verification and outstanding approvals

Verified on 14 December 2026 against https://www.huxentech.com/ and the supplied Round 2 and Round 3 documents. Round 3 supersedes conflicting Round 2 homepage wording. Existing page structures and design are retained.

## Completed

- The requested Round 3 Chinese homepage hero, service descriptions, engagement labels, process terms, Willdou disclaimer and closing CTA are present. Chinese service, industry, market and testimonial wording received targeted corrections, including the introductory content for all 12 industry and 8 market pages. This does not replace review by a native Chinese content owner.
- Corrected the language switch on all 65 English inner pages: it now opens the equivalent Chinese page, and the reverse links return to the equivalent English page. The English build and generated Next.js components retain these route-specific links. Checked all 132 pages and manually exercised representative switches on mobile and desktop.
- The two homepage Willdou links now open the public Willdou site; the previous overview address redirected directly to login.
- Visually checked representative live Chinese industry, market, contact and SEO pages. The mobile inner-page sticky header was made opaque when scrolling to keep page text from showing through; the layout, homepage and desktop header were not moved or redesigned. Screenshots are in this folder.
- Tested the 132 pages at 320, 390 and 1440 CSS pixels in headless Chromium (one initial timeout passed on retry). No document-level horizontal overflow or loaded-image errors were detected. This is a browser emulation check, not a physical-device or complete visual/accessibility audit.
- All 132 expected page URLs returned HTTP 200. Automated checks found one H1 per page, unique titles and meta descriptions, self-referencing production canonicals and reciprocal English/Simplified Chinese hreflang. The production sitemap has 132 unique URLs, contains no preview-domain URLs, and is referenced by robots.txt. A link inventory found no preview-domain or unknown internal directory links, no unmatched local fragment links, and no language-switch mismatches. Each of the eight market pages in both languages has a market/office disclosure, FAQ and contact link.
- Placeholder testimonial quotes are absent from the testimonial listing. No verified owner approval was found for other published claims or customer evidence.
- Submitted four clearly labelled QA test enquiries through the live English and Chinese contact and website-audit forms, using desktop and mobile-sized browsers. All four showed the correct success message and returned HTTP 200 with CRM storage confirmed and mail queued. The server mail log recorded four deliveries to info@huxentech.com via Dovecot. These are test records in the CRM and mailbox, not customer requests. Empty submissions were rejected with HTTP 400. The earlier deployment report documents validation and error-state tests as well.
- Regenerated the Next.js pages and passed TypeScript checking.
- A small unthrottled Chromium mobile-viewport performance sample recorded DOM content loaded between 0.9 and 1.6 seconds for the two homepages, English SEO and Chinese law page. This is a lab sample, not a field Core Web Vitals assessment.

## Deferred at the user's request

- Access to the HUXENTECH Google Search Console and GA4 properties, sitemap submission status, conversion-event configuration and analytics verification.
- Management confirmation of company facts and capabilities, client authorization and evidence for published case studies and performance screenshots, and final native Chinese copy approval. The public pages should not be described as owner-approved until those records have been reviewed.

## Further scope and limitations

- The current English and Chinese audit forms use the same fields and layout. They do not include all the additional Round 2 recommended fields (industry, multi-select target markets and an explicit consent checkbox). The Round 2 document also says consent should be determined by applicable law; that assessment was not made here. A field/layout and privacy decision remains needed if those requirements are to be implemented.
- Not every individual button, link destination, color contrast, animation, browser, physical device, or performance metric has been manually verified. The documented automated and representative tests should not be treated as a complete accessibility, speed or editorial sign-off.
