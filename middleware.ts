import { NextResponse, type NextRequest } from "next/server";
import { BLOG_LOCALES } from "@/lib/blog-locales.mjs";
import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from "@/lib/i18n/locales";

/**
 * Addresses without a language go to the reader's: the one they picked here
 * before, else the best match for what their browser asks for, else English.
 * That covers the bare root and the sections people type or share without a
 * language (/blog, a post, /vs and its page). The blog is written in English
 * and Persian only, so a reader of another language lands on the English
 * blog. Every other path already names its language.
 */
export function middleware(req: NextRequest) {
  const saved = req.cookies.get("lang")?.value;
  const locale = saved && isLocale(saved) ? saved : fromHeader(req.headers.get("accept-language"));
  const url = req.nextUrl.clone();
  url.pathname = withLocale(req.nextUrl.pathname, locale);
  return NextResponse.redirect(url);
}

/** Where a language-less path lives in this language. */
function withLocale(path: string, locale: Locale) {
  if (path === "/") return `/${locale}`;
  if (path === "/blog" || path.startsWith("/blog/")) {
    const blog = (BLOG_LOCALES as readonly string[]).includes(locale) ? locale : DEFAULT_LOCALE;
    return `/${blog}${path}`;
  }
  // /vs has no index of its own yet: its one page is the Remote Control comparison
  if (path === "/vs" || path === "/vs/") return `/${locale}/vs/claude-code-remote-control`;
  return `/${locale}${path}`;
}

function fromHeader(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    const exact = LOCALES.find((l) => l.toLowerCase() === tag);
    if (exact) return exact;
    // "pt-PT" and "pt" both land on the Portuguese we have; "zh-TW" does not
    // get Simplified Chinese, since the script differs.
    const base = tag.split("-")[0];
    const near = LOCALES.find((l) => l.toLowerCase() === base || l.toLowerCase().startsWith(`${base}-`));
    if (near && !(base === "zh" && !tag.startsWith("zh-hans") && tag !== "zh")) return near;
  }
  return DEFAULT_LOCALE;
}

// One segment only: /blog/<post> and /blog/rss.xml. The files in public/blog
// (covers/, img/) sit a folder deeper and must be served, not redirected.
export const config = { matcher: ["/", "/blog", "/blog/:slug", "/vs", "/vs/:slug"] };
