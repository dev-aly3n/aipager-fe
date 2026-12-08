import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogPost } from "@/components/blog-post";
import { JsonLd } from "@/components/json-ld";
import { AUTHOR } from "@/lib/author";
import { BLOG_LOCALES, BLOG_NAME, getPost, isBlogLocale, postParams } from "@/lib/blog";
import { blogPosting, breadcrumbs, pageMeta, SITE } from "@/lib/seo";

/**
 * Complete {locale, slug} pairs, whatever the parent language: Next merges
 * each with the root layout's locale, and a pair without its slug would stop
 * the whole route from being prerendered.
 */
export function generateStaticParams() {
  return postParams();
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isBlogLocale(locale)) return {};
  const post = getPost(locale, slug);
  if (!post) return {};
  return pageMeta({
    locale,
    path: `/blog/${slug}`,
    title: post.title,
    description: post.description,
    set: BLOG_LOCALES,
    type: "article",
    images: [{ url: post.coverUrl, width: 1200, height: 630, alt: post.coverTitle, type: "image/png" }],
    rss: { url: `${SITE}/${locale}/blog/rss.xml`, title: `${BLOG_NAME[locale]} · aipager` },
    article: { published: post.date, modified: post.updated, authors: [AUTHOR.url], tags: post.tags },
  });
}

export default async function PostPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isBlogLocale(locale)) notFound();
  const post = getPost(locale, slug);
  if (!post) notFound();
  const url = `${SITE}/${locale}/blog/${slug}`;
  return (
    <>
      <JsonLd
        data={blogPosting({
          url,
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.updated,
          image: post.coverUrl,
          inLanguage: locale,
          author: { name: AUTHOR.name, url: AUTHOR.url, sameAs: [...AUTHOR.sameAs] },
          keywords: post.tags,
          wordCount: post.words,
        })}
      />
      <JsonLd
        data={breadcrumbs([
          { name: BLOG_NAME[locale], url: `${SITE}/${locale}/blog` },
          { name: post.title, url },
        ])}
      />
      <BlogPost post={post} locale={locale} />
    </>
  );
}
