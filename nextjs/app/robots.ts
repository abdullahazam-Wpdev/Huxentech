import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Same rules as the original robots.txt. Indexing itself is controlled per page (meta robots) and by the
// X-Robots-Tag header on non-production deployments (see next.config.ts).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
