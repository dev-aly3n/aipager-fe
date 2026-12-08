import Link from "next/link";
import { BlogCta } from "@/components/blog-cta";
import { DocsContent } from "@/components/docs-content";
import { DocsToc } from "@/components/docs-toc";
import { AUTHOR } from "@/lib/author";
import { BLOG_NAME, type BlogLocale, type Post } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { formatDate } from "@/lib/dates";
import { dictOf } from "@/lib/i18n";
import { digits } from "@/lib/i18n/locales";

/**
 * One post: where it sits, its title and lede, who wrote it and when, the
 * body in the docs' own typography, and how to try what it describes. The
 * contents list sits beside it on a wide screen, as on a docs page.
 */
export function BlogPost({ post, locale }: { post: Post; locale: BlogLocale }) {
  const t = BLOG_STRINGS[locale];
  const d = dictOf(locale);
  return (
    <div className="mx-auto grid max-w-[76rem] gap-12 px-5 py-12 sm:px-8 xl:grid-cols-[minmax(0,1fr)_13rem]">
      <article className="min-w-0 max-w-3xl">
        <nav className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-fg-3" aria-label="Breadcrumb">
          <Link href={`/${locale}/blog`} className="transition-colors hover:text-foreground">
            {BLOG_NAME[locale]}
          </Link>
        </nav>
        <h1 className="mt-4 text-[clamp(30px,3.6vw,44px)] font-semibold leading-[1.1] tracking-[-0.035em]">{post.title}</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-fg-2">{post.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-white/[0.07] py-3 text-[13.5px] text-fg-3">
          <span>
            {t.by}{" "}
            <a href={AUTHOR.url} rel="author" className="text-fg-2 underline underline-offset-4 hover:text-foreground">
              {AUTHOR.name}
            </a>
          </span>
          <time dateTime={post.date}>{formatDate(locale, post.date)}</time>
          {/* the same "Updated" line the docs pages carry (dictionary docs.updated) */}
          {post.updated !== post.date && (
            <span>
              {d.docs.updated.split("{date}")[0]}
              <time dateTime={post.updated}>{formatDate(locale, post.updated)}</time>
              {d.docs.updated.split("{date}")[1] ?? ""}
            </span>
          )}
          <span>{t.minutes.replace("{n}", digits(String(post.minutes), locale))}</span>
        </div>

        <div className="docs mt-10">
          <DocsContent source={post.source} copy={{ label: d.cta.copy, done: d.install.copied }} anchorLabel={t.anchor} images={post.images} />
        </div>

        <BlogCta locale={locale} />
      </article>

      <aside className="hidden xl:block">
        <div className="sticky top-[88px] max-h-[calc(100vh-7rem)] overflow-y-auto pb-10">
          <DocsToc heads={post.headings} label={t.onThisPage} />
        </div>
      </aside>
    </div>
  );
}
