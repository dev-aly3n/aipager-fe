import type { Json } from "@/lib/seo";

/**
 * One JSON-LD block, written into the server HTML so a crawler that never
 * runs JavaScript still reads it. Every "<" is escaped, so a string that
 * happens to contain "</script>" can never close the tag early.
 */
export function JsonLd({ data }: { data: Json }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
