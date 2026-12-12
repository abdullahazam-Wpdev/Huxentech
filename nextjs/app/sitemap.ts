import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { ROUTES } from "@/lib/routes.generated";

// Every page intended for indexing (English + Chinese), each with reciprocal hreflang alternates.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const routes = new Set(ROUTES.map((r) => r.route));
  const pair = (route: string) => {
    const en = route.startsWith("/zh/") ? route.slice(3) || "/" : route;
    const zh = route.startsWith("/zh/") ? route : route === "/" ? "/zh/" : `/zh${route}`;
    return routes.has(en) && routes.has(zh) ? { en: `${SITE}${en}`, "zh-Hans": `${SITE}${zh}`, "x-default": `${SITE}${en}` } : undefined;
  };
  return [...ROUTES]
    .sort((a, b) => (a.lang === b.lang ? 0 : a.lang === "en" ? -1 : 1) || (a.route === "/" ? -1 : b.route === "/" ? 1 : 0))
    .map((r) => {
      const languages = pair(r.route);
      return { url: `${SITE}${r.route}`, lastModified, ...(languages ? { alternates: { languages } } : {}) };
    });
}
