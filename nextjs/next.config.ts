import type { NextConfig } from "next";

const indexable =
  process.env.INDEXABLE === "1" && (process.env.VERCEL_ENV === undefined || process.env.VERCEL_ENV === "production");

const nextConfig: NextConfig = {
  // Original URLs all end in "/" (directory index.html files).
  trailingSlash: true,
  poweredByHeader: false,
  async headers() {
    return [
      // Same caching policy as the original vercel.json
      { source: "/assets/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Staging / preview / dev must never be indexed.
          ...(indexable ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
