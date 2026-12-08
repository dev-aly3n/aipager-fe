// @ts-check
/**
 * The blog's files, read the same way by the site (lib/blog.ts, lib/share.ts)
 * and by the scripts that check and draw them (scripts/check-blog.mjs,
 * scripts/covers.mjs). Plain JavaScript with no dependencies so Node runs it
 * as it is; `@ts-check` and the JSDoc below hold it to the same strict types
 * as the TypeScript that imports it.
 *
 * A post is Markdown with a small frontmatter block:
 *
 *   ---
 *   title: How I control Claude Code from my phone with Telegram
 *   description: …
 *   date: 2026-12-07
 *   updated: 2026-12-07          (optional, defaults to date)
 *   slug: claude-code-from-my-phone-with-telegram
 *   cover: /blog/covers/claude-code-from-my-phone-with-telegram.en.png
 *   coverTitle: …                (optional, the shorter text on the cover)
 *   tags: [claude-code, telegram]
 *   ---
 *
 * One `key: value` per line, split at the first ": ". A value may sit in one
 * pair of double quotes (which may not appear inside it). Dates stay
 * strings. A hand-rolled reader rather than a YAML library: the format is
 * this small, YAML would turn a date into a Date, and the common library
 * types what it reads as `any`.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { BLOG_LOCALES, BLOG_NAME } from "./blog-locales.mjs";

/** @typedef {"en" | "fa"} BlogLocale */

export { BLOG_LOCALES, BLOG_NAME };

/** Every language the site speaks (lib/i18n/locales.ts), for the home cards. */
export const SITE_LOCALES = /** @type {const} */ (["en", "es", "ru", "pt-BR", "zh-Hans", "fr", "de", "ko", "ar", "id", "uk", "it", "tr", "fa", "vi"]);

/** @param {string} [root] */
export function blogDir(root = process.cwd()) {
  return path.join(root, "content", "blog");
}

/**
 * Where each language's posts live: English at the top of content/blog,
 * Persian in its own folder, the way content/docs keeps translations.
 * @param {BlogLocale} locale
 * @param {string} [root]
 */
export function folderOf(locale, root = process.cwd()) {
  return locale === "en" ? blogDir(root) : path.join(blogDir(root), locale);
}

/**
 * @typedef {object} Frontmatter
 * @property {string} title
 * @property {string} description
 * @property {string} date
 * @property {string} updated
 * @property {string} slug
 * @property {string} cover
 * @property {string} coverTitle
 * @property {string[]} tags
 */

/**
 * @typedef {object} PostFile
 * @property {BlogLocale} locale
 * @property {string} file      absolute path
 * @property {Frontmatter} data
 * @property {string} body      the Markdown after the frontmatter, comments included
 */

/** @typedef {{ file: string, message: string }} Problem */

const KEYS = ["title", "description", "date", "updated", "slug", "cover", "coverTitle", "tags"];
const REQUIRED = ["title", "description", "date", "slug", "cover", "tags"];
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Direction controls: never in text a person may copy (same set as check-rtl). */
export const CONTROLS = /[‎‏؜‪-‮⁦-⁩]/;

/** @param {string} iso */
function isDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/** HTML comments are notes for the writer, never part of the post. @param {string} md */
export function stripComments(md) {
  return md.replace(/<!--[\s\S]*?-->/g, "");
}

/**
 * Reads one post file. Every rule broken is an error; a post with errors
 * has no `post`.
 * @param {string} text
 * @param {string} file
 * @param {BlogLocale} locale
 * @returns {{ post: PostFile | null, errors: Problem[], warnings: Problem[] }}
 */
export function parsePost(text, file, locale) {
  /** @type {Problem[]} */
  const errors = [];
  /** @type {Problem[]} */
  const warnings = [];
  const rel = path.relative(process.cwd(), file);
  const err = (/** @type {string} */ message) => errors.push({ file: rel, message });
  const warn = (/** @type {string} */ message) => warnings.push({ file: rel, message });

  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) {
    err("no frontmatter block (--- … --- at the top)");
    return { post: null, errors, warnings };
  }
  /** @type {Map<string, string | string[]>} */
  const raw = new Map();
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const at = line.indexOf(": ");
    if (at < 1) {
      err(`frontmatter line is not "key: value": ${line}`);
      continue;
    }
    const key = line.slice(0, at).trim();
    let value = line.slice(at + 2).trim();
    if (!KEYS.includes(key)) err(`unknown frontmatter key "${key}"`);
    if (raw.has(key)) err(`frontmatter key "${key}" appears twice`);
    if (key === "tags") {
      const list = /^\[(.*)\]$/.exec(value);
      if (!list) {
        err("tags must be written [a, b]");
        continue;
      }
      raw.set(key, list[1].split(",").map((t) => t.trim()).filter((t) => t !== "" || (err("an empty tag"), false)));
      continue;
    }
    if (value.startsWith('"')) {
      if (!value.endsWith('"') || value.length < 2 || value.slice(1, -1).includes('"')) {
        err(`frontmatter "${key}" has unbalanced quotes`);
        continue;
      }
      value = value.slice(1, -1);
    }
    raw.set(key, value);
  }
  for (const key of REQUIRED) if (!raw.has(key)) err(`frontmatter "${key}" is missing`);

  const str = (/** @type {string} */ key) => {
    const v = raw.get(key);
    return typeof v === "string" ? v : "";
  };
  const tagsRaw = raw.get("tags");
  const tags = Array.isArray(tagsRaw) ? tagsRaw : [];
  const data = {
    title: str("title"),
    description: str("description"),
    date: str("date"),
    updated: str("updated") || str("date"),
    slug: str("slug"),
    cover: str("cover"),
    coverTitle: str("coverTitle") || str("title"),
    tags,
  };

  const name = path.basename(file, ".md");
  if (data.title.length > 110) err(`title is ${data.title.length} characters, 110 at most`);
  if (raw.has("date") && !isDate(data.date)) err(`date "${data.date}" is not a real YYYY-MM-DD`);
  if (raw.has("updated") && !isDate(data.updated)) err(`updated "${data.updated}" is not a real YYYY-MM-DD`);
  if (isDate(data.date) && isDate(data.updated) && data.updated < data.date) err(`updated ${data.updated} is before date ${data.date}`);
  if (raw.has("slug") && !SLUG.test(data.slug)) err(`slug "${data.slug}" is not lower-case words joined by hyphens`);
  if (raw.has("slug") && data.slug !== name) err(`slug "${data.slug}" is not the file name "${name}"`);
  const cover = `/blog/covers/${name}.${locale}.png`;
  if (raw.has("cover") && data.cover !== cover) err(`cover must be ${cover}`);
  if (raw.has("tags") && (tags.length < 1 || tags.length > 5)) err(`${tags.length} tags, 1 to 5 allowed`);
  const len = [...data.description].length;
  if (raw.has("description") && (len < 50 || len > 170)) warn(`description is ${len} characters (50 to 170 reads best in a result)`);

  const body = text.slice(m[0].length);
  if (/^# /m.test(codeless(body))) err("the body has an H1; the page draws the title as the only H1");
  if (text.includes("—")) err("a long dash (U+2014); the house style has none");
  if (CONTROLS.test(text)) err("a direction control character; the page sets the direction, and a copied command would break");
  for (const todo of body.matchAll(/<!--\s*(TODO[^>]*?)-->/g)) warn(todo[1].trim().slice(0, 120));
  for (const img of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)) {
    if (/^https?:/i.test(img[1])) err(`an image from another site (${img[1]}); images live in public/blog/img`);
  }
  if (locale === "fa") {
    const prose = proseOf(body);
    if (/[؀-ۿ][?,;]|[?,;][؀-ۿ]/.test(prose)) warn("Latin ? , or ; next to Persian letters; Persian uses ؟ ، ؛");
    if (/[0-9]/.test(prose)) warn("Latin digits in Persian prose (outside code)");
    if (prose.includes("!")) warn("an exclamation mark; the house style has none");
  }
  return { post: errors.length ? null : { locale, file, data, body }, errors, warnings };
}

/** The body without fenced code blocks, so a "# comment" in a shell block is not an H1. @param {string} md */
function codeless(md) {
  return md.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "");
}

/** What a reader reads as text: no code, no comments, no link targets or image paths. @param {string} md */
export function proseOf(md) {
  return codeless(stripComments(md))
    .replace(/`[^`\n]*`/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ");
}

/* ---------------- images ---------------- */

/**
 * The size an image file says it is, from its header: PNG's IHDR, or WebP's
 * VP8 / VP8L / VP8X chunk. Null for anything else.
 * @param {Buffer} buf
 * @returns {{ width: number, height: number, type: "png" | "webp" } | null}
 */
export function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.toString("ascii", 12, 16) === "IHDR") {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), type: "png" };
  }
  if (buf.length > 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const kind = buf.toString("ascii", 12, 16);
    if (kind === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3), type: "webp" };
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff), type: "webp" };
    }
    if (kind === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, type: "webp" };
  }
  return null;
}

/* ---------------- the cover page, filled ---------------- */

/** @type {Map<string, string>} */
const fontCache = new Map();

/** A font file as a data URL, read once. @param {string} root @param {string} rel */
const dataUrl = (root, rel) => {
  const file = path.join(root, rel);
  const hit = fontCache.get(file);
  if (hit) return hit;
  const type = rel.endsWith(".ttf") ? "font/ttf" : "font/woff2";
  const url = `data:${type};base64,${fs.readFileSync(file).toString("base64")}`;
  fontCache.set(file, url);
  return url;
};

const ARABIC_RANGE = "U+0600-06FF, U+0750-077F, U+0870-089F, U+08A0-08FF, U+200C-200E, U+FB50-FDFF, U+FE70-FEFC";
const VI_RANGE = "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB";
const LATIN_EXT_RANGE = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF";
const LATIN_RANGE = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

/**
 * @param {string} root @param {string} family @param {string} weight @param {string} rel @param {string} [range]
 */
const face = (root, family, weight, rel, range) =>
  `@font-face{font-family:"${family}";src:url(${dataUrl(root, rel)});font-weight:${weight};font-style:normal;${range ? `unicode-range:${range};` : ""}}`;

/**
 * The faces a language's card needs, the family stack its text uses, and
 * what to wait for before measuring. Chinese and Korean use the Mac's own
 * faces through Chrome's fallback (PingFang, Apple SD Gothic Neo).
 * @param {string} root @param {string} locale @param {string} headline
 */
function fontsFor(root, locale, headline) {
  const css = [face(root, "Geist", "400", "app/_og/geist-400.ttf"), face(root, "Geist", "600", "app/_og/geist-600.ttf"), face(root, "Geist Mono", "400", "app/_og/geist-mono-400.ttf")];
  const faces = [
    { family: "Geist", weight: "600", sample: "Claude Code" },
    { family: "Geist", weight: "400", sample: "aipager.run" },
    { family: "Geist Mono", weight: "400", sample: "curl -fsSL" },
  ];
  let family = `"Geist", sans-serif`;
  if (locale === "fa") {
    css.push(face(root, "Vazirmatn", "100 900", "public/fonts/vazirmatn-arabic-100-900.woff2", ARABIC_RANGE));
    faces.push({ family: "Vazirmatn", weight: "600", sample: headline });
    family = `"Geist", "Vazirmatn", sans-serif`;
  } else if (locale === "ar") {
    css.push(face(root, "Noto Sans Arabic", "100 900", "public/fonts/noto-sans-arabic-arabic-100-900.woff2", ARABIC_RANGE));
    faces.push({ family: "Noto Sans Arabic", weight: "600", sample: headline });
    family = `"Geist", "Noto Sans Arabic", sans-serif`;
  } else if (locale === "vi") {
    css.push(
      face(root, "Be Vietnam Pro", "600", "public/fonts/be-vietnam-pro-vietnamese-600.woff2", VI_RANGE),
      face(root, "Be Vietnam Pro", "600", "public/fonts/be-vietnam-pro-latin-ext-600.woff2", LATIN_EXT_RANGE),
      face(root, "Be Vietnam Pro", "600", "public/fonts/be-vietnam-pro-latin-600.woff2", LATIN_RANGE),
    );
    faces.push({ family: "Be Vietnam Pro", weight: "600", sample: headline });
    // Geist has no Vietnamese letters, and a word drawn half in each face
    // reads badly, so the Vietnamese face leads
    family = `"Be Vietnam Pro", "Geist", sans-serif`;
  } else if (locale === "zh-Hans") {
    family = `"Geist", "PingFang SC", "Hiragino Sans GB", sans-serif`;
  } else if (locale === "ko") {
    family = `"Geist", "Apple SD Gothic Neo", sans-serif`;
  }
  return { css: css.join("\n"), faces, family };
}

/** @param {string} s */
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The headline as HTML, "Claude Code" in the accent colour and isolated, so
 * in a right-to-left line it stays one left-to-right name.
 * @param {string} headline
 */
const headlineHtml = (headline) =>
  headline
    .split("Claude Code")
    .map(escapeHtml)
    .join('<bdi class="accent" dir="ltr">Claude Code</bdi>');

const RTL = new Set(["ar", "fa"]);

/**
 * The cover template with every slot filled for one picture: the fonts it
 * needs (inlined), its direction, line height, tracking, label and
 * headline. scripts/covers.mjs draws exactly this page, and the stamp below
 * is a hash of it, so a change to the template, the fonts or these choices
 * makes every picture stale.
 * @param {string} template
 * @param {{ locale: string, headline: string, label: string }} job
 * @param {string} [root]
 */
export function fillCover(template, { locale, headline, label }, root = process.cwd()) {
  const { css, faces, family } = fontsFor(root, locale, headline);
  const rtl = RTL.has(locale);
  const cjk = locale === "zh-Hans" || locale === "ko";
  const slots = {
    LANG: locale,
    DIR: rtl ? "rtl" : "ltr",
    FONTS: css,
    FAMILY: family,
    LINE: rtl ? "1.3" : cjk ? "1.2" : "1.06",
    // tracking pulls Latin letters together; in a joined script it would
    // pull the joins apart, and Chinese has no letters to pull
    SPACING: rtl || cjk ? "0" : "-0.04em",
    BREAK: locale === "zh-Hans" ? "normal" : "keep-all",
    LABEL: escapeHtml(label),
    HEADLINE: headlineHtml(headline),
    // inside <script>: no "<" may close it early
    FACES: JSON.stringify(faces).replace(/</g, "\\u003c"),
  };
  return template.replace(/\{\{([A-Z]+)\}\}/g, (all, key) => (key in slots ? slots[/** @type {keyof typeof slots} */ (key)] : all));
}

/* ---------------- cover stamps ---------------- */

/**
 * The fingerprint of what a cover or card was drawn from: its kind and the
 * whole filled page (template, inlined fonts, the language's settings,
 * headline and label). scripts/covers.mjs writes it into the PNG; the build
 * and check-blog compute it again, so a title edited without redrawing its
 * picture is caught before it ships.
 * @param {{ template: string, kind: "post" | "home", locale: string, headline: string, label: string }} input
 * @param {string} [root]
 */
export function computeStamp({ template, kind, locale, headline, label }, root = process.cwd()) {
  return crypto.createHash("sha256").update(`${kind}\u0000${fillCover(template, { locale, headline, label }, root)}`).digest("hex");
}

/** The keyword the stamp is stored under in the PNG's tEXt chunk. */
export const STAMP_KEY = "aipager-cover";

/**
 * The stamp a PNG carries, or null.
 * @param {Buffer} buf
 */
export function readStamp(buf) {
  let at = 8;
  while (at + 8 <= buf.length) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString("ascii", at + 4, at + 8);
    if (type === "tEXt") {
      const data = buf.subarray(at + 8, at + 8 + len);
      const nul = data.indexOf(0);
      if (nul > 0 && data.toString("latin1", 0, nul) === STAMP_KEY) return data.toString("latin1", nul + 1);
    }
    if (type === "IEND") break;
    at += 12 + len;
  }
  return null;
}

/** @param {string} [root] */
export function readTemplate(root = process.cwd()) {
  return fs.readFileSync(path.join(root, "scripts", "cover.html"), "utf-8");
}

/** @param {string} slug @param {BlogLocale} locale */
export function coverPath(slug, locale) {
  return `/blog/covers/${slug}.${locale}.png`;
}

/** @param {string} locale */
export function homeCardPath(locale) {
  return `/og/home.${locale}.png`;
}

/**
 * A home card's headline, from the language's home title: the leading
 * "aipager" and its colon go (the card shows the name in its own top row),
 * and the first letter is capitalised the way the language does it.
 * "aipager: Claude Code, paging you" → "Claude Code, paging you".
 * @param {string} title
 * @param {string} locale
 */
export function homeCardText(title, locale) {
  const rest = title.replace(/^aipager\s*[:：]\s*/u, "");
  const [first = "", ...more] = [...rest];
  return first.toLocaleUpperCase(locale) + more.join("");
}

/**
 * Each language's home title, read from its dictionary file as text (the
 * way scripts/check-dict.mjs reads them), so a script can know it without
 * compiling TypeScript.
 * @param {string} [root]
 * @returns {Record<string, string>}
 */
export function readDictTitles(root = process.cwd()) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const code of SITE_LOCALES) {
    const file = path.join(root, "lib", "i18n", "dict", `${code}.ts`);
    const src = fs.readFileSync(file, "utf-8");
    const m = /meta:\s*\{\s*title:\s*("(?:[^"\\]|\\.)*")/.exec(src);
    if (!m) throw new Error(`no meta.title in ${path.relative(root, file)}`);
    out[code] = JSON.parse(m[1]);
  }
  return out;
}

/**
 * Whether a PNG on disk carries the stamp it should, as a message for a
 * person, or null when it does.
 * @param {string} file absolute path
 * @param {string} expected
 * @param {string} redraw the command that fixes it
 */
export function staleReason(file, expected, redraw) {
  if (!fs.existsSync(file)) return `missing, run ${redraw}`;
  const got = readStamp(fs.readFileSync(file));
  if (got === null) return `has no cover stamp, run ${redraw}`;
  if (got !== expected) return `is stale (its text or the template changed), run ${redraw}`;
  return null;
}

/* ---------------- all posts ---------------- */

/**
 * Every post in every blog language, checked file by file and as a set:
 * each slug must exist in both languages, and each cover, image and stamp
 * must be in place. The build (lib/blog.ts) fails on any error; check-blog
 * prints them all.
 * @param {string} [root]
 * @returns {{ posts: PostFile[], errors: Problem[], warnings: Problem[] }}
 */
export function readAllPosts(root = process.cwd()) {
  /** @type {PostFile[]} */
  const posts = [];
  /** @type {Problem[]} */
  const errors = [];
  /** @type {Problem[]} */
  const warnings = [];
  /** @type {Record<string, Set<string>>} */
  const slugs = {};
  let template = "";
  try {
    template = readTemplate(root);
  } catch {
    errors.push({ file: "scripts/cover.html", message: "missing: covers cannot be checked" });
  }
  for (const locale of BLOG_LOCALES) {
    const dir = folderOf(locale, root);
    slugs[locale] = new Set();
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (!name.endsWith(".md")) continue;
      const file = path.join(dir, name);
      if (!fs.statSync(file).isFile()) continue;
      slugs[locale].add(name.slice(0, -3));
      const res = parsePost(fs.readFileSync(file, "utf-8"), file, locale);
      errors.push(...res.errors);
      warnings.push(...res.warnings);
      if (!res.post) continue;
      checkAssets(res.post, root, template, errors, warnings);
      posts.push(res.post);
    }
  }
  for (const locale of BLOG_LOCALES) {
    for (const slug of slugs[locale]) {
      for (const other of BLOG_LOCALES) {
        if (other !== locale && !slugs[other].has(slug)) {
          errors.push({ file: path.relative(root, path.join(folderOf(locale, root), `${slug}.md`)), message: `has no ${other} twin at ${path.relative(root, path.join(folderOf(other, root), `${slug}.md`))}` });
        }
      }
    }
  }
  return { posts, errors, warnings };
}

/**
 * @param {PostFile} post
 * @param {string} root
 * @param {string} template
 * @param {Problem[]} errors
 * @param {Problem[]} warnings
 */
function checkAssets(post, root, template, errors, warnings) {
  const rel = path.relative(root, post.file);
  const coverFile = path.join(root, "public", post.data.cover);
  const coverRel = path.relative(root, coverFile);
  if (!fs.existsSync(coverFile)) {
    errors.push({ file: coverRel, message: `missing, run node scripts/covers.mjs ${post.data.slug}` });
  } else {
    const buf = fs.readFileSync(coverFile);
    const size = imageSize(buf);
    if (!size || size.type !== "png") errors.push({ file: coverRel, message: "is not a PNG" });
    else if (size.width !== 1200 || size.height !== 630) errors.push({ file: coverRel, message: `is ${size.width}x${size.height}, not 1200x630` });
    if (buf.length > 1024 * 1024) errors.push({ file: coverRel, message: `is ${Math.round(buf.length / 1024)} KB, 1 MB at most` });
    else if (buf.length > 600 * 1024) warnings.push({ file: coverRel, message: `is ${Math.round(buf.length / 1024)} KB` });
    if (template) {
      const expected = computeStamp({ template, kind: "post", locale: post.locale, headline: post.data.coverTitle, label: BLOG_NAME[post.locale] }, root);
      const why = staleReason(coverFile, expected, `node scripts/covers.mjs ${post.data.slug}`);
      if (why) errors.push({ file: coverRel, message: why });
    }
  }
  for (const img of post.body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
    const src = img[2];
    if (/^https?:/i.test(src)) continue; // reported by parsePost
    if (!img[1].trim()) errors.push({ file: rel, message: `image ${src} has no alt text` });
    const file = path.join(root, "public", src);
    if (!src.startsWith("/") || !fs.existsSync(file)) {
      errors.push({ file: rel, message: `image ${src} is not in public/` });
      continue;
    }
    const buf = fs.readFileSync(file);
    if (!imageSize(buf)) errors.push({ file: rel, message: `image ${src} has no readable size (PNG or WebP only)` });
    if (buf.length > 400 * 1024) warnings.push({ file: rel, message: `image ${src} is ${Math.round(buf.length / 1024)} KB` });
  }
}
