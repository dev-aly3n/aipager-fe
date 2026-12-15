import type { Metadata } from "next";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { AIPAGER_VERSION, RELEASE_DATE } from "@/lib/version";

/**
 * What every page says about itself to search engines, link previews and AI
 * crawlers, in one place: the head (title, description, canonical, hreflang,
 * Open Graph, Twitter), the sitemap's alternates and dates, and the JSON-LD.
 * Read at build time only; the pages are static.
 *
 * The head and the sitemap both take their hreflang from languagesFor, so
 * the two can never disagree about which pages are translations of which.
 */

export const SITE = "https://aipager.run";
export const ORG_ID = `${SITE}/#organization`;
export const SOFTWARE_ID = `${SITE}/#software`;

const GITHUB = "https://github.com/dev-aly3n/aipager";
const PYPI = "https://pypi.org/project/aipager/";
const X = "https://x.com/aipager";
const HASHNODE = "https://aipager.hashnode.dev";
const X_HANDLE = "@aipager";

/**
 * Open Graph names a language as language_TERRITORY, not as the BCP 47 tag
 * the site uses in its paths. Arabic has no single territory, and ar_AR is
 * the form Facebook itself lists for it.
 */
export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  es: "es_ES",
  ru: "ru_RU",
  "pt-BR": "pt_BR",
  "zh-Hans": "zh_CN",
  fr: "fr_FR",
  de: "de_DE",
  ko: "ko_KR",
  ar: "ar_AR",
  id: "id_ID",
  uk: "uk_UA",
  it: "it_IT",
  tr: "tr_TR",
  fa: "fa_IR",
  vi: "vi_VN",
};

/**
 * The last day the site's own words changed (anything outside content/docs
 * and the synced version), as YYYY-MM-DD. Set by hand in the commit that
 * changes site copy, so the sitemap's lastmod never claims a change that did
 * not happen and never misses one that did.
 */
export const SITE_UPDATED = "2026-12-08";

export { RELEASE_DATE };

/** The later of the release day and the site-copy day: when a home or docs page last changed. */
export function siteLastModified(): string {
  return RELEASE_DATE > SITE_UPDATED ? RELEASE_DATE : SITE_UPDATED;
}

/**
 * The same page in each language of `set`, plus x-default for a reader whose
 * language is none of them, which is the English page. `path` is everything
 * after the locale ("" for a home page, "/docs/hooks", "/blog/<slug>").
 */
export function languagesFor(path: string, set: readonly Locale[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of set) out[l] = `${SITE}/${l}${path}`;
  out["x-default"] = `${SITE}/en${path}`;
  return out;
}

/**
 * A page title with the brand after it ("Troubleshooting · aipager"), unless
 * the title already names it: a home title starts with "aipager", and a post
 * title may end with it, and "… with aipager · aipager" reads as a stutter.
 * The match is a plain substring, so a title that holds "aipager" only
 * inside a longer token ("aipager-audit.jsonl") also gets no suffix; the
 * brand is still visible there, which is why that is acceptable.
 */
export function brandTitle(title: string): string {
  return /aipager/i.test(title) ? title : `${title} · aipager`;
}

/** A share image, used for both Open Graph and Twitter. */
export type ShareImage = { url: string; width: number; height: number; alt: string; type?: string };

type PageMetaInput = {
  locale: Locale;
  /** everything after /<locale>, "" for the home page */
  path: string;
  /** the page's own title; pageMeta adds " · aipager" when it lacks the brand */
  title: string;
  description: string;
  /** the languages this page exists in */
  set: readonly Locale[];
  images: ShareImage[];
  type?: "website" | "article";
  /** a feed for this page's language, as an absolute URL */
  rss?: { url: string; title: string };
  article?: { published: string; modified: string; authors: string[]; tags: string[] };
};

/**
 * A page's whole head. Next replaces a parent's openGraph and twitter objects
 * wholesale when a page sets its own, so every page sets all of it here and
 * none inherits a generic title or URL from the layout (which is how every
 * docs page used to share as "aipager: Claude Code, paging you" with the
 * home page's URL).
 */
export function pageMeta(input: PageMetaInput): Metadata {
  const { locale, path, description, set, images, type = "website", rss, article } = input;
  const title = brandTitle(input.title);
  const url = `${SITE}/${locale}${path}`;
  const alternateLocale = set.filter((l) => l !== locale).map((l) => OG_LOCALE[l]);
  const base = {
    title,
    description,
    url,
    siteName: "aipager",
    locale: OG_LOCALE[locale],
    alternateLocale,
    images,
  };
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: languagesFor(path, set),
      ...(rss ? { types: { "application/rss+xml": [{ url: rss.url, title: rss.title }] } } : {}),
    },
    openGraph:
      type === "article" && article
        ? {
            ...base,
            type: "article",
            publishedTime: article.published,
            modifiedTime: article.modified,
            authors: article.authors,
            tags: article.tags,
          }
        : { ...base, type: "website" },
    twitter: {
      card: "summary_large_image",
      site: X_HANDLE,
      creator: X_HANDLE,
      title,
      description,
      images,
    },
  };
}

/* ---------------- JSON-LD ---------------- */

/** Anything JSON.stringify writes as it is: the shape every JSON-LD block has. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

/** Who makes aipager. The same @id on every page, so it is one entity, not 300. */
export function organization(): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "aipager",
    url: SITE,
    logo: `${SITE}/apple-icon.png`,
    sameAs: [GITHUB, PYPI, X, HASHNODE],
  };
}

/**
 * aipager itself, described in this page's language. No ratings: there are
 * no first-party reviews to base one on.
 */
export function softwareApplication(locale: Locale, description: string): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": SOFTWARE_ID,
    name: "aipager",
    description,
    url: `${SITE}/${locale}`,
    inLanguage: locale,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux, macOS",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    softwareVersion: AIPAGER_VERSION,
    license: "https://opensource.org/licenses/MIT",
    downloadUrl: PYPI,
    installUrl: `${SITE}/en#install`,
    publisher: { "@id": ORG_ID },
  };
}

/**
 * A page's questions, word for word as the page shows them. `url` is the page
 * they sit on (the home page when left out), so each page's FAQ has its own @id.
 */
export function faqPage(locale: Locale, items: readonly { q: string; a: string }[], url = `${SITE}/${locale}`): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: locale,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** The trail a page's visible breadcrumb shows, each step with its absolute URL. */
export function breadcrumbs(items: readonly { name: string; url: string }[]): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export type PostLd = {
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  image: string;
  inLanguage: Locale;
  author: { name: string; url: string; sameAs: string[] };
  keywords: string[];
  wordCount: number;
};

function person(author: PostLd["author"]): JsonObject {
  return { "@type": "Person", name: author.name, url: author.url, sameAs: author.sameAs };
}

/** A blog index and the posts on it. */
export function blog(input: { url: string; name: string; description: string; locale: Locale; posts: PostLd[] }): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${input.url}#blog`,
    url: input.url,
    name: input.name,
    description: input.description,
    inLanguage: input.locale,
    publisher: { "@id": ORG_ID },
    blogPost: input.posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.headline,
      url: p.url,
      datePublished: p.datePublished,
      dateModified: p.dateModified,
      author: person(p.author),
    })),
  };
}

/** One post. */
export function blogPosting(p: PostLd): JsonObject {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${p.url}#post`,
    headline: p.headline,
    description: p.description,
    datePublished: p.datePublished,
    dateModified: p.dateModified,
    author: person(p.author),
    publisher: { "@id": ORG_ID },
    image: [p.image],
    inLanguage: p.inLanguage,
    mainEntityOfPage: { "@type": "WebPage", "@id": p.url },
    url: p.url,
    keywords: p.keywords.join(", "),
    wordCount: p.wordCount,
  };
}

/** Every language: the set a home or docs page exists in. */
export const ALL: readonly Locale[] = LOCALES;
