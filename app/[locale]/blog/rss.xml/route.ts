import { AUTHOR } from "@/lib/author";
import { BLOG_LOCALES, BLOG_NAME, blogUpdated, isBlogLocale, listPosts } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { SITE, SITE_UPDATED } from "@/lib/seo";

/**
 * One RSS 2.0 feed per blog language, built once like every page here: a
 * route handler does not inherit the layout's languages, so it names its own,
 * and force-static keeps it from ever being rendered per request.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_LOCALES.map((locale) => ({ locale }));
}

/** @param s text for an XML element or attribute */
function xml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** RFC 822, as RSS wants it: "Mon, 07 Dec 2026 00:00:00 GMT". */
function rfc822(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toUTCString();
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isBlogLocale(locale)) return new Response("Not found", { status: 404 });
  const t = BLOG_STRINGS[locale];
  const home = `${SITE}/${locale}/blog`;
  const self = `${home}/rss.xml`;
  const items = listPosts(locale).map((p) => {
    const link = `${home}/${p.slug}`;
    return [
      "    <item>",
      `      <title>${xml(p.title)}</title>`,
      `      <link>${link}</link>`,
      `      <guid isPermaLink="true">${link}</guid>`,
      `      <pubDate>${rfc822(p.date)}</pubDate>`,
      `      <description>${xml(p.description)}</description>`,
      ...p.tags.map((tag) => `      <category>${xml(tag)}</category>`),
      `      <dc:creator>${xml(AUTHOR.name)}</dc:creator>`,
      `      <enclosure url="${xml(p.coverUrl)}" length="${p.coverBytes}" type="image/png"/>`,
      "    </item>",
    ].join("\n");
  });
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${xml(`${BLOG_NAME[locale]} · aipager`)}</title>`,
    `    <link>${home}</link>`,
    `    <description>${xml(t.feed)}</description>`,
    `    <language>${locale}</language>`,
    `    <lastBuildDate>${rfc822(blogUpdated(locale) ?? SITE_UPDATED)}</lastBuildDate>`,
    `    <atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
