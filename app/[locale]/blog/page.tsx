import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/blog-card";
import { JsonLd } from "@/components/json-ld";
import { AUTHOR } from "@/lib/author";
import { BLOG_LOCALES, BLOG_NAME, isBlogLocale, listPosts } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { blog, pageMeta, SITE } from "@/lib/seo";
import { cardFor } from "@/lib/share";

/** English and Persian only: this replaces the root layout's fifteen languages. */
export function generateStaticParams() {
  return BLOG_LOCALES.map((locale) => ({ locale }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isBlogLocale(locale)) return {};
  const t = BLOG_STRINGS[locale];
  return pageMeta({
    locale,
    path: "/blog",
    title: BLOG_NAME[locale],
    description: t.description,
    set: BLOG_LOCALES,
    images: cardFor(locale),
    rss: { url: `${SITE}/${locale}/blog/rss.xml`, title: `${BLOG_NAME[locale]} · aipager` },
  });
}

export default async function BlogIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isBlogLocale(locale)) notFound();
  const t = BLOG_STRINGS[locale];
  const posts = listPosts(locale);
  const url = `${SITE}/${locale}/blog`;
  return (
    <div className="mx-auto max-w-[75rem] px-5 py-12 sm:px-8 sm:py-16">
      <JsonLd
        data={blog({
          url,
          name: `${BLOG_NAME[locale]} · aipager`,
          description: t.description,
          locale,
          posts: posts.map((p) => ({
            url: `${url}/${p.slug}`,
            headline: p.title,
            description: p.description,
            datePublished: p.date,
            dateModified: p.updated,
            image: p.coverUrl,
            inLanguage: locale,
            author: { name: AUTHOR.name, url: AUTHOR.url, sameAs: [...AUTHOR.sameAs] },
            keywords: p.tags,
            wordCount: p.words,
          })),
        })}
      />
      <h1 className="text-[clamp(36px,4vw,52px)] font-semibold leading-[1.05] tracking-[-0.04em]">{t.title}</h1>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-fg-2">{t.lead}</p>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.length ? posts.map((post, i) => <BlogCard key={post.slug} post={post} locale={locale} first={i === 0} />) : <p className="text-fg-3">{t.empty}</p>}
      </div>
    </div>
  );
}
