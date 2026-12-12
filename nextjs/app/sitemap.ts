import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { ROUTES } from "@/lib/routes.generated";

// Same URL set as the original sitemap.xml: the English pages (homepage first).
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.filter((r) => r.lang === "en")
    .sort((a, b) => (a.route === "/" ? -1 : b.route === "/" ? 1 : 0))
    .map((r) => ({ url: `${SITE}${r.route}`, lastModified }));
}
