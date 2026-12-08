#!/usr/bin/env node
/**
 * The blog and the social cards, checked without a build or a browser.
 *
 * Usage: node scripts/check-blog.mjs
 *
 * Posts (content/blog/*.md in English, content/blog/fa/*.md in Persian):
 * the frontmatter's rules, each slug in both languages, no H1 in the body, no
 * long dash or direction control, local images only and each one readable,
 * and a 1200x630 PNG cover of at most 1 MB whose stamp matches the post's
 * cover text. Home cards (public/og/home.<locale>.png): present, 1200x630,
 * and drawn from the home title the dictionary has now. And next.config.ts
 * redirects exactly the languages that have no blog.
 *
 * The build fails on the same post, cover and card errors (lib/blog.ts,
 * lib/share.ts); this says all of them at once, and CI runs it before the
 * build. Redrawing needs Chrome: node scripts/covers.mjs.
 * Errors print ✗ and exit 1; warnings (TODOs, lengths, Persian punctuation)
 * print · and do not.
 */

import fs from "node:fs";
import path from "node:path";
import {
  BLOG_LOCALES,
  SITE_LOCALES,
  computeStamp,
  homeCardPath,
  homeCardText,
  imageSize,
  readAllPosts,
  readDictTitles,
  readTemplate,
  staleReason,
} from "../lib/blog-files.mjs";

const ROOT = process.cwd();
const { posts, errors, warnings } = readAllPosts(ROOT);

// the home cards
let template = "";
try {
  template = readTemplate(ROOT);
} catch {
  // readAllPosts has already reported the missing template
}
let titles = {};
try {
  titles = readDictTitles(ROOT);
} catch (e) {
  errors.push({ file: "lib/i18n/dict", message: e instanceof Error ? e.message : String(e) });
}
for (const locale of SITE_LOCALES) {
  const rel = path.join("public", homeCardPath(locale));
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    errors.push({ file: rel, message: "missing, run node scripts/covers.mjs home" });
    continue;
  }
  const buf = fs.readFileSync(file);
  const size = imageSize(buf);
  if (!size || size.type !== "png") errors.push({ file: rel, message: "is not a PNG" });
  else if (size.width !== 1200 || size.height !== 630) errors.push({ file: rel, message: `is ${size.width}x${size.height}, not 1200x630` });
  if (buf.length > 1024 * 1024) errors.push({ file: rel, message: `is ${Math.round(buf.length / 1024)} KB, 1 MB at most` });
  const title = titles[locale];
  if (template && typeof title === "string") {
    const expected = computeStamp({ template, kind: "home", locale, headline: homeCardText(title, locale), label: "" }, ROOT);
    const why = staleReason(file, expected, "node scripts/covers.mjs home");
    if (why) errors.push({ file: rel, message: why });
  }
}

// the site's languages, as lib/i18n/locales.ts lists them
const localesSrc = fs.readFileSync(path.join(ROOT, "lib", "i18n", "locales.ts"), "utf-8");
const listed = /export const LOCALES = \[([^\]]*)\]/.exec(localesSrc);
const site = listed ? [...listed[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
if (site.join(",") !== SITE_LOCALES.join(",")) {
  errors.push({ file: "lib/blog-files.mjs", message: `SITE_LOCALES (${SITE_LOCALES.join(" ")}) is not LOCALES in lib/i18n/locales.ts (${site.join(" ")})` });
}

// the redirect for the languages with no blog
const config = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf-8");
const noBlog = /const NO_BLOG = "([^"]*)"/.exec(config);
const want = site.filter((l) => !BLOG_LOCALES.includes(/** @type {"en" | "fa"} */ (l)));
if (!noBlog) errors.push({ file: "next.config.ts", message: "has no NO_BLOG list for the /<locale>/blog redirects" });
else if (noBlog[1].split("|").sort().join(",") !== [...want].sort().join(",")) {
  errors.push({ file: "next.config.ts", message: `NO_BLOG is "${noBlog[1]}", it should list exactly ${want.join("|")}` });
}

for (const w of warnings) console.log(`· ${w.file}: ${w.message}`);
for (const e of errors) console.log(`✗ ${e.file}: ${e.message}`);
console.log(
  errors.length
    ? `\n${errors.length} problem(s)`
    : `✓ ${posts.length} post file(s) in ${BLOG_LOCALES.length} languages, ${SITE_LOCALES.length} home cards, the blog redirects${warnings.length ? ` (${warnings.length} warning(s))` : ""}`,
);
process.exit(errors.length ? 1 : 0);
