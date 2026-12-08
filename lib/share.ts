import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { computeStamp, homeCardPath, homeCardText, readStamp, readTemplate } from "@/lib/blog-files.mjs";
import { dictOf } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import type { ShareImage } from "@/lib/seo";

/**
 * The social card a page in this language shares with: that language's own
 * picture (public/og/home.<locale>.png, drawn by scripts/covers.mjs from the
 * home title), so a Persian or Chinese link preview shows Persian or Chinese.
 * Next replaces a parent's openGraph and twitter objects wholesale when a
 * page sets its own, so every page names its card through pageMeta.
 *
 * The URL carries the file's own hash, so a redrawn card is a new URL and
 * Telegram, X and LinkedIn fetch it again. The build refuses a card drawn
 * from a title the dictionary no longer has.
 */
const cache = new Map<Locale, ShareImage[]>();

export function cardFor(locale: Locale): ShareImage[] {
  const hit = cache.get(locale);
  if (hit) return hit;
  const title = dictOf(locale).meta.title;
  const rel = homeCardPath(locale);
  const file = path.join(process.cwd(), "public", rel);
  if (!fs.existsSync(file)) throw new Error(`home card for ${locale} is missing (public${rel}), run node scripts/covers.mjs home`);
  const png = fs.readFileSync(file);
  const expected = computeStamp({ template: readTemplate(), kind: "home", locale, headline: homeCardText(title, locale), label: "" });
  if (readStamp(png) !== expected) throw new Error(`home card for ${locale} is stale, run node scripts/covers.mjs home`);
  const v = crypto.createHash("sha256").update(png).digest("hex").slice(0, 10);
  const images: ShareImage[] = [{ url: `${rel}?v=${v}`, width: 1200, height: 630, alt: title, type: "image/png" }];
  cache.set(locale, images);
  return images;
}
