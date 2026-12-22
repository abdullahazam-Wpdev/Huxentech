# Showcase and dashboard status

The supplied Daily live sites check spreadsheet contains 87 website URLs. As checked on 2026-12-15, 79 match the existing legacy showcase entries and six match the site's original detailed case studies. The two remaining domains are `gbsdcurtain.com` and `janaoris.com`. They are not in the original portfolio API, and their pages could not be loaded from the local browser or the VPS at the time of checking. A search index contains an older page for gbsdcurtain.com, but that is not an authenticated original website screenshot. Do not substitute an unrelated image or claim these two entries were added.

Both live work pages now apply the established hue rotation to all 83 legacy showcase images, including on hover. The prior production files are backed up at `/home/huxentech.com/showcase-colors-before-20261215.tar.gz`.

The live English and Chinese work pages show 86 projects. Three image-only showcase entries (STLEA, Sleeping Stream and Xiaohui In China) are hidden because no website preview is available; their source records and images are preserved.

The API host has a Laravel admin protected by its existing authentication and admin middleware. The website dashboard is installed at `https://api.huxentech.com/admin/website/overview`. It provides an admin-only editor for existing pages, structured SEO fields, saved revisions, an inquiry overview and a media library that uploads optimized WebP images. Isolated tests cover role restrictions, uploading, page editing and restoring. Production socket access and the unauthenticated login redirect were checked; a real administrator browser session has not been verified. The image library provides paths for source editing, not visual insertion. Shared header/footer controls, visual case and insight creation, and connected visits/click analytics remain outstanding. Search Console/GA4 access was previously deferred. Editing the older API CRUD screens does not automatically update the static public site.

The repository is now connected to the VPS by the `huxentech-github-deploy.timer` service. It checks GitHub `main` approximately every two minutes and publishes changed public files after making backups and checking for conflicting live edits. The `/work/` button was updated through this deployment path and verified in both languages at mobile and desktop widths.


On 2026-12-16 the website dashboard received a desktop-focused usability update: page search and language filters, direct live-page links, editor section navigation and unsaved-change warnings. The isolated publisher and access tests passed, desktop interactions were checked in a rendered test page, and the administrator account was used to verify the live overview, page list and editor. The larger CMS and analytics limitations above remain open.

On 2026-12-16 the website dashboard received a light desktop workspace redesign, with real page and inquiry counts, activity chart, quick links, and a shared navigation shell for the website editor and media library. The existing separate CRM/admin tools retain their own layout. The isolated access, upload, publishing and restore checks passed, and the live website dashboard pages were checked using the administrator account.


The shared admin screens now use the light dashboard theme. The website workspace links to existing admin sections and has filtered lists of live work and service pages. Older CMS records remain separate; notices in those screens direct administrators to the live page editor. The live work and service lists edit existing HTML pages, not individual showcase records or new pages. Isolated publication and access tests passed, and live admin lists and create forms were checked.


2026-12-22: Chinese service copy updates were deployed (commit 6ace258). The Nybon Machinery showcase (whose URL redirects to nyboncrane.com) and DEWISS were hidden in both public work pages (commit fe1333f), leaving 83 cards. A conflicting live Chinese-page edit to the DEWISS card was reconciled and backed up before deployment. The old Works database remains separate from the live showcase; dashboard-based management of individual live showcase cards is still not implemented. Basic access controls and publisher socket permissions were checked; a full security audit and security-header configuration remain outstanding.

### Live showcase manager — 22 December 2026

The website workspace now includes **Showcase projects**, a searchable list of the live English work-page cards with matching Chinese-page status. An administrator can hide a matching project from both work pages after entering their password. Both pages are checked for concurrent changes and backed up to page revision history before publication. The case-study detail page and external website are not deleted.

This is a focused card-hiding tool, not a complete project CMS: adding projects, editing their images and URLs, managing homepage cards, and publishing legacy Works records to the static website are not yet supported by this interface. Dashboard-published changes are made directly to the production pages; future GitHub changes to those pages must be reconciled with them. The deployment conflict guard prevents silently overwriting independently edited pages.

Validation: disposable-copy tests covered matching, stale versions, hiding both languages and revision restoration; isolated Laravel tests covered authentication, password checks, rendering and publication. Production routes and the live publisher were smoke-tested for reading only; no real project was hidden during verification.
