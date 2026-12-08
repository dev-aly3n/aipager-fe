import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { BLOG_LOCALES, imageSize, proseOf, readAllPosts, stripComments, type PostFile } from "@/lib/blog-files.mjs";
import { headingsOf, type Head } from "@/lib/docs";
import { SITE } from "@/lib/seo";

/**
 * The blog, read once at build time from content/blog (English) and
 * content/blog/fa (Persian). Every rule in lib/blog-files.mjs is checked
 * first, covers and their stamps included, and any error stops the build
 * with the whole list: a post never ships half right.
 */

export { BLOG_LOCALES, BLOG_NAME } from "@/lib/blog-files.mjs";
export type BlogLocale = (typeof BLOG_LOCALES)[number];

export function isBlogLocale(value: string): value is BlogLocale {
  return (BLOG_LOCALES as readonly string[]).includes(value);
}

export type Post = {
  locale: BlogLocale;
  slug: string;
  title: string;
  description: string;
  date: string;
  updated: string;
  coverTitle: string;
  tags: string[];
  /** the Markdown to render, writer's comments removed */
  source: string;
  headings: Head[];
  words: number;
  minutes: number;
  /** absolute, with the file's own hash so a redrawn cover is a new URL */
  coverUrl: string;
  coverBytes: number;
  /** each local image's intrinsic size, by its src */
  images: Record<string, { width: number; height: number }>;
};

/** Words a minute: English prose, and Persian's longer words. */
const WPM: Record<BlogLocale, number> = { en: 230, fa: 200 };

/** Words a reader reads: no code, comments, image paths or link targets. */
function countWords(md: string, locale: BlogLocale): number {
  const seg = new Intl.Segmenter(locale, { granularity: "word" });
  let n = 0;
  for (const s of seg.segment(proseOf(md))) if (s.isWordLike) n += 1;
  return n;
}

function toPost(file: PostFile): Post {
  const root = process.cwd();
  const source = stripComments(file.body);
  const coverFile = path.join(root, "public", file.data.cover);
  const cover = fs.readFileSync(coverFile);
  const images: Record<string, { width: number; height: number }> = {};
  for (const m of source.matchAll(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)) {
    const size = imageSize(fs.readFileSync(path.join(root, "public", m[1])));
    if (size) images[m[1]] = { width: size.width, height: size.height };
  }
  const words = countWords(source, file.locale);
  return {
    locale: file.locale,
    slug: file.data.slug,
    title: file.data.title,
    description: file.data.description,
    date: file.data.date,
    updated: file.data.updated,
    coverTitle: file.data.coverTitle,
    tags: file.data.tags,
    source,
    headings: headingsOf(source),
    words,
    minutes: Math.max(1, Math.round(words / WPM[file.locale])),
    coverUrl: `${SITE}${file.data.cover}?v=${crypto.createHash("sha256").update(cover).digest("hex").slice(0, 10)}`,
    coverBytes: cover.length,
    images,
  };
}

let loaded: Post[] | null = null;

function all(): Post[] {
  if (loaded) return loaded;
  const { posts, errors } = readAllPosts();
  if (errors.length) {
    throw new Error(`content/blog has ${errors.length} problem(s), run node scripts/check-blog.mjs:\n${errors.map((e) => `  ✗ ${e.file}: ${e.message}`).join("\n")}`);
  }
  loaded = posts.map(toPost);
  return loaded;
}

/** A language's posts, newest first (then by slug, so the order never wobbles). */
export function listPosts(locale: BlogLocale): Post[] {
  return all()
    .filter((p) => p.locale === locale)
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
}

export function getPost(locale: BlogLocale, slug: string): Post | null {
  return all().find((p) => p.locale === locale && p.slug === slug) ?? null;
}

/** Every post page there is, as complete {locale, slug} pairs. */
export function postParams(): { locale: BlogLocale; slug: string }[] {
  return all().map((p) => ({ locale: p.locale, slug: p.slug }));
}

/** The day a language's blog last changed: its newest post's updated date. */
export function blogUpdated(locale: BlogLocale): string | null {
  const dates = listPosts(locale).map((p) => p.updated);
  return dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : null;
}
