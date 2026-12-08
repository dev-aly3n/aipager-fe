import type { MetadataRoute } from "next";
import { BLOG_LOCALES, blogUpdated, postParams, getPost } from "@/lib/blog";
import { listSlugs } from "@/lib/docs";
import { LOCALES } from "@/lib/i18n/locales";
import { languagesFor, SITE, SITE_UPDATED, siteLastModified } from "@/lib/seo";
import { CHECKED, VS_LOCALES, VS_PATH } from "@/lib/vs-remote-control";

/**
 * Every page in every language, each one pointing at its own translations
 * (and at English as x-default) so a search engine offers a reader the
 * language they read in.
 *
 * The date is the day those pages last changed, never the build's clock:
 * every home and docs page shows the aipager version, and the docs change
 * only through a release sync, so they all change on the release day, or on
 * the day the site's own copy last changed if that is later. Two builds of
 * one commit write the same file.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/docs", ...listSlugs().map((slug) => `/docs/${slug}`)];
  const lastModified = siteLastModified();
  const site: MetadataRoute.Sitemap = LOCALES.flatMap((locale) =>
    paths.map((path) => ({
      url: `${SITE}/${locale}${path}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
      alternates: { languages: languagesFor(path, LOCALES) },
    })),
  );
  // The blog, in its two languages: each index changes when its newest
  // post does, each post on its own updated date.
  const indexes: MetadataRoute.Sitemap = BLOG_LOCALES.map((locale) => ({
    url: `${SITE}/${locale}/blog`,
    lastModified: blogUpdated(locale) ?? SITE_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.6,
    alternates: { languages: languagesFor("/blog", BLOG_LOCALES) },
  }));
  const posts: MetadataRoute.Sitemap = postParams().flatMap(({ locale, slug }) => {
    const post = getPost(locale, slug);
    if (!post) return [];
    return [
      {
        url: `${SITE}/${locale}/blog/${slug}`,
        lastModified: post.updated,
        changeFrequency: "monthly" as const,
        priority: 0.6,
        alternates: { languages: languagesFor(`/blog/${slug}`, BLOG_LOCALES) },
      },
    ];
  });
  // the comparison page, in every language, dated the day it was checked
  const vs: MetadataRoute.Sitemap = VS_LOCALES.map((locale) => ({
    url: `${SITE}/${locale}${VS_PATH}`,
    lastModified: CHECKED,
    changeFrequency: "monthly" as const,
    priority: 0.8,
    alternates: { languages: languagesFor(VS_PATH, VS_LOCALES) },
  }));
  return [...site, ...indexes, ...posts, ...vs];
}
