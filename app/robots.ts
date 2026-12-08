import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

/**
 * Who may read the site. Everything here is public and meant to be found, so
 * every group allows everything; the groups exist so each kind of crawler
 * meets its own name rather than relying on "*" alone, which is the trap a
 * later Disallow under "*" would spring on all of them at once.
 */

/** AI assistants fetching a page to answer someone, and their search indexes. */
const AI_RETRIEVAL = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"];

/** The search engines. */
const SEARCH = ["Googlebot", "Bingbot", "DuckDuckBot", "Applebot"];

/**
 * Crawlers that collect text to train models. aipager is an open-source
 * developer tool that grows when assistants know about it, so they are
 * allowed (Aly's decision D1). Set to false to shut them out.
 */
const TRAINING_ALLOWED = true;
const TRAINING = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_RETRIEVAL, allow: "/" },
      { userAgent: SEARCH, allow: "/" },
      TRAINING_ALLOWED ? { userAgent: TRAINING, allow: "/" } : { userAgent: TRAINING, disallow: "/" },
      { userAgent: "*", allow: "/" },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
