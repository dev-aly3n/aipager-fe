import Link from "next/link";
import type { BlogLocale, Post } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { formatDate } from "@/lib/dates";
import { arrow, digits } from "@/lib/i18n/locales";
import { SITE } from "@/lib/seo";

/**
 * One post on the blog's index: its cover, date, reading time, title and
 * description, the whole card one link. The index sets the cards in a
 * grid (one, two or three a row), and each card fills its row's height with
 * the link to the post at its foot. The first cover is the index's first
 * picture, so it loads at once; any later one waits until it is scrolled near.
 */
export function BlogCard({ post, locale, first }: { post: Post; locale: BlogLocale; first: boolean }) {
  const t = BLOG_STRINGS[locale];
  return (
    <article className="h-full overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.015] transition-colors hover:border-white/20">
      <Link href={`/${locale}/blog/${post.slug}`} className="group flex h-full flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={post.coverUrl.replace(SITE, "")}
          width={1200}
          height={630}
          alt={post.coverTitle}
          loading={first ? "eager" : "lazy"}
          fetchPriority={first ? "high" : undefined}
          decoding="async"
          className="block h-auto w-full border-b border-white/[0.06]"
        />
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-fg-3">
            <time dateTime={post.date}>{formatDate(locale, post.date)}</time>
            <span aria-hidden>·</span>
            <span>{t.minutes.replace("{n}", digits(String(post.minutes), locale))}</span>
          </div>
          <h2 className="mt-2.5 text-[18px] font-semibold leading-[1.3] tracking-[-0.015em] text-foreground">{post.title}</h2>
          <p className="mt-2.5 line-clamp-3 text-[14.5px] leading-relaxed text-fg-2">{post.description}</p>
          <span className="mt-auto inline-block pt-4 text-[14px] text-accent underline-offset-4 group-hover:underline">
            {t.readPost} {arrow(locale)}
          </span>
        </div>
      </Link>
    </article>
  );
}
