import type { BlogLocale } from "@/lib/blog";

/**
 * The blog's own words, in the two languages it is written in. They live
 * here rather than in the fifteen-language dictionary because only English
 * and Persian ever show them. Persian numbers go through the page's own
 * digits (lib/i18n/locales.ts `digits`) where they are drawn.
 */
export type BlogStrings = {
  /** the index page's heading and lede */
  title: string;
  lead: string;
  /** the index's meta description */
  description: string;
  /** the feed's description */
  feed: string;
  by: string;
  /** reading time; {n} is the number of minutes */
  minutes: string;
  readPost: string;
  onThisPage: string;
  anchor: string;
  cta: { title: string; lead: string; home: string; agent: string; github: string };
  empty: string;
};

export const BLOG_STRINGS: Record<BlogLocale, BlogStrings> = {
  en: {
    title: "Blog",
    lead: "Notes on running Claude Code from Telegram with aipager: how it is set up, what it is good for, and what it changes about the working day.",
    description: "Notes on running Claude Code from Telegram with aipager: setup, everyday use and what it changes about working with Claude Code from your phone.",
    feed: "Notes on running Claude Code from Telegram with aipager.",
    by: "By",
    minutes: "{n} min read",
    readPost: "Read the post",
    onThisPage: "On this page",
    anchor: "Link to this section",
    cta: {
      title: "Try it on your own computer",
      lead: "Linux or macOS. You need Claude Code logged in and a bot of your own from @BotFather. These are the four lines from the README:",
      home: "What aipager does",
      agent: "Let your agent install it",
      github: "aipager on GitHub",
    },
    empty: "No posts yet.",
  },
  fa: {
    title: "وبلاگ",
    lead: "یادداشت‌هایی دربارهٔ کار با Claude Code از تلگرام با aipager: راه‌اندازی، کارهای روزمره و اینکه کار روزانه با آن چه فرقی می‌کند.",
    description: "یادداشت‌هایی دربارهٔ کار با Claude Code از تلگرام با aipager: راه‌اندازی، استفادهٔ روزمره و کار با Claude Code از گوشی.",
    feed: "یادداشت‌هایی دربارهٔ کار با Claude Code از تلگرام با aipager.",
    by: "نوشتهٔ",
    minutes: "{n} دقیقه مطالعه",
    readPost: "خواندن مطلب",
    onThisPage: "در این صفحه",
    anchor: "لینک به این بخش",
    cta: {
      title: "روی کامپیوتر خودتان امتحانش کنید",
      lead: "لینوکس یا macOS. لازم است Claude Code وارد حساب شده باشد و یک ربات مال خودتان از @BotFather داشته باشید. این چهار خط از README است:",
      home: "aipager چه کار می‌کند",
      agent: "بگذارید ایجنت خودتان نصبش کند",
      github: "aipager در GitHub",
    },
    empty: "هنوز مطلبی نیست.",
  },
};
