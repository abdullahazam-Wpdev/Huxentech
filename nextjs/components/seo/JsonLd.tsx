import { withSite } from "@/lib/site";

/**
 * Structured data (JSON-LD). This is the pattern from the Next.js JSON-LD guide: data, not markup,
 * serialized with "<" escaped so it cannot break out of the script element.
 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(withSite(data)).replace(/</g, "\\u003c") }}
    />
  );
}
