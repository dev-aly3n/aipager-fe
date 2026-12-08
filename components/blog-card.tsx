import Link from "next/link";
import type { BlogLocale, Post } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { formatDate } from "@/lib/dates";
import { arrow, digits } from "@/lib/i18n/locales";
import { SITE } from "@/lib/seo";

/**
 * One post on the blog's index: its cover, date, reading time, title and
 * description, the whole card one link. The first cover is the index's
 * largest picture, so it loads at once; any later one waits until it is
 * scrolled near.
 */
export function BlogCard({ post, locale, first }: { post: Post; locale: BlogLocale; first: boolean }) {
  const t = BLOG_STRINGS[locale];
  return (
    <article className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.015] transition-colors hover:border-white/20">
      <Link href={`/${locale}/blog/${post.slug}`} className="group block">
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
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-fg-3">
            <time dateTime={post.date}>{formatDate(locale, post.date)}</time>
            <span aria-hidden>·</span>
            <span>{t.minutes.replace("{n}", digits(String(post.minutes), locale))}</span>
          </div>
          <h2 className="mt-3 text-[clamp(21px,2.2vw,26px)] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground">{post.title}</h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">{post.description}</p>
          <span className="mt-5 inline-block text-[14px] text-accent underline-offset-4 group-hover:underline">
            {t.readPost} {arrow(locale)}
          </span>
        </div>
      </Link>
    </article>
  );
}
