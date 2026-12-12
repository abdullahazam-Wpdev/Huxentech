import type { Metadata } from "next";

/**
 * Launch switches (same contract as the original build/build.mjs):
 *   SITE_URL   canonical origin, e.g. https://www.huxentech.com
 *   INDEXABLE  "1" to allow indexing.
 * Indexing is only ever enabled on a Vercel *production* deployment (or a non-Vercel host with
 * INDEXABLE=1). Preview / development builds always send noindex, even if INDEXABLE is set.
 */
export const SITE = (process.env.SITE_URL || "https://huxentech1122.vercel.app").replace(/\/$/, "");
const vercelEnv = process.env.VERCEL_ENV; // "production" | "preview" | "development" | undefined
export const INDEXABLE = process.env.INDEXABLE === "1" && (vercelEnv === undefined || vercelEnv === "production");

/** Robots directive for a page: the original page's directive while not indexable, otherwise index. */
export function robots(original: string): string {
  return INDEXABLE ? "index, follow, max-image-preview:large" : original;
}

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 106 128'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop stop-color='%23ab96ff'/%3E%3Cstop offset='1' stop-color='%2365a4ff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='url(%23g)' d='M0 0H34Q55 0 55 21V61H66Q70 61 70 57V0H86Q106 0 106 20V128H70Q52 128 52 110V65H40Q36 65 36 69V128H20Q0 128 0 108Z'/%3E%3C/svg%3E";

/** Shared by every root layout; pages add title/description/canonical/OG. */
export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE),
  icons: { icon: ICON },
};

/** Replace the @@SITE@@ token used in generated JSON-LD with the configured origin. */
export function withSite<T>(value: T): T {
  return JSON.parse(JSON.stringify(value).replaceAll("@@SITE@@", SITE)) as T;
}
