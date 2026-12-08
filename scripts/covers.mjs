#!/usr/bin/env node
/**
 * Draws the blog covers and the home pages' social cards, in the system's
 * own Chrome, from scripts/cover.html.
 *
 * Usage: node scripts/covers.mjs [all|home|<slug> ...] [--keep]
 *   all      every post's covers (en and fa) and the 15 home cards (default)
 *   home     the 15 home cards, public/og/home.<locale>.png
 *   <slug>   that post's covers, public/blog/covers/<slug>.<locale>.png
 *   --keep   leave each job's temporary folder (the filled HTML) behind
 *
 * A real browser rather than Satori because Satori cannot lay out right to
 * left text: Persian and Arabic headlines came out with their words in the
 * wrong order. The pictures are committed, so the build and CI never need a
 * browser; each PNG carries a stamp of what it was drawn from, and the build
 * (lib/blog.ts, lib/share.ts) and scripts/check-blog.mjs refuse a stale one.
 *
 * Chrome is found at CHROME_PATH, else the usual macOS place. It runs
 * headless with a throwaway profile, so it never touches your own.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  BLOG_LOCALES,
  BLOG_NAME,
  STAMP_KEY,
  SITE_LOCALES,
  computeStamp,
  fillCover,
  folderOf,
  homeCardPath,
  homeCardText,
  imageSize,
  parsePost,
  readDictTitles,
  readTemplate,
} from "../lib/blog-files.mjs";

const ROOT = process.cwd();
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const args = process.argv.slice(2);
const keep = args.includes("--keep");
const wanted = args.filter((a) => !a.startsWith("--"));
const targets = wanted.length ? wanted : ["all"];

if (!fs.existsSync(CHROME)) {
  console.log(`✗ no Chrome at ${CHROME}: install Google Chrome or set CHROME_PATH`);
  process.exit(1);
}
if (!fs.existsSync(path.join(ROOT, "scripts", "cover.html"))) {
  console.log("✗ run this from the site's root: scripts/cover.html is not here");
  process.exit(1);
}

const template = readTemplate(ROOT);

/* ---------------- PNG stamp ---------------- */

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
/** @param {Buffer} buf */
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * The PNG with a tEXt chunk holding the stamp, put just before IEND (any
 * stamp it already had is dropped).
 * @param {Buffer} png @param {string} stamp
 */
function withStamp(png, stamp) {
  /** @type {Buffer[]} */
  const parts = [png.subarray(0, 8)];
  let at = 8;
  while (at + 8 <= png.length) {
    const len = png.readUInt32BE(at);
    const type = png.toString("ascii", at + 4, at + 8);
    const chunk = png.subarray(at, at + 12 + len);
    at += 12 + len;
    if (type === "tEXt" && chunk.subarray(8, 8 + STAMP_KEY.length).toString("latin1") === STAMP_KEY) continue;
    if (type === "IEND") {
      const data = Buffer.concat([Buffer.from(STAMP_KEY, "latin1"), Buffer.from([0]), Buffer.from(stamp, "latin1")]);
      const head = Buffer.alloc(8);
      head.writeUInt32BE(data.length, 0);
      head.write("tEXt", 4, "ascii");
      const crc = Buffer.alloc(4);
      crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
      parts.push(head, data, crc);
    }
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

/* ---------------- drawing ---------------- */

/**
 * @param {string[]} extra @param {string} url @param {string} profile @param {number} height
 */
function chrome(extra, url, profile, height) {
  return execFileSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      `--window-size=1200,${height}`,
      "--virtual-time-budget=15000",
      `--user-data-dir=${profile}`,
      ...extra,
      url,
    ],
    { timeout: 60_000, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

/**
 * @param {{ kind: "post" | "home", locale: string, headline: string, label: string, out: string }} job
 * @returns {boolean}
 */
function draw(job) {
  const rel = path.relative(ROOT, job.out);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aipager-cover-"));
  try {
    const html = path.join(tmp, "cover.html");
    fs.writeFileSync(html, fillCover(template, job, ROOT));
    const url = pathToFileURL(html).href;
    const profile = path.join(tmp, "profile");
    const dom = chrome(["--dump-dom"], url, profile, 630);
    const status = /<html[^>]*data-status="([^"]+)"/.exec(dom)?.[1] ?? "no-status";
    const size = /<html[^>]*data-size="([^"]+)"/.exec(dom)?.[1] ?? "?";
    if (status !== "ok") {
      console.log(`✗ ${rel}: ${status} (headline "${job.headline}")`);
      return false;
    }
    const shot = path.join(tmp, "shot.png");
    let height = 630;
    let png = Buffer.alloc(0);
    // Headless Chrome has drawn a few pixels short of the window on some
    // versions; one corrected try, then give up loudly.
    for (let tries = 0; tries < 2; tries += 1) {
      chrome([`--screenshot=${shot}`], url, profile, height);
      png = fs.readFileSync(shot);
      const dim = imageSize(png);
      if (dim && dim.width === 1200 && dim.height === 630) break;
      if (!dim || tries === 1) {
        console.log(`✗ ${rel}: Chrome drew ${dim ? `${dim.width}x${dim.height}` : "something that is not a PNG"}, not 1200x630`);
        return false;
      }
      height += 630 - dim.height;
    }
    const stamp = computeStamp({ template, kind: job.kind, locale: job.locale, headline: job.headline, label: job.label }, ROOT);
    fs.mkdirSync(path.dirname(job.out), { recursive: true });
    fs.writeFileSync(job.out, withStamp(png, stamp));
    console.log(`✓ ${rel}  ${size}px  ${Math.round(fs.statSync(job.out).size / 1024)} KB`);
    return true;
  } catch (e) {
    console.log(`✗ ${rel}: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`);
    return false;
  } finally {
    if (keep) console.log(`  kept ${tmp}`);
    else fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** @type {{ kind: "post" | "home", locale: string, headline: string, label: string, out: string }[]} */
const jobs = [];
let bad = 0;

if (targets.includes("all") || targets.includes("home")) {
  const titles = readDictTitles(ROOT);
  for (const locale of SITE_LOCALES) {
    jobs.push({ kind: "home", locale, headline: homeCardText(titles[locale], locale), label: "", out: path.join(ROOT, "public", homeCardPath(locale)) });
  }
}

const slugs = targets.filter((t) => t !== "all" && t !== "home");
for (const locale of BLOG_LOCALES) {
  const dir = folderOf(locale, ROOT);
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith(".md")) continue;
    const slug = name.slice(0, -3);
    if (!targets.includes("all") && !slugs.includes(slug)) continue;
    const file = path.join(dir, name);
    const { post, errors } = parsePost(fs.readFileSync(file, "utf-8"), file, locale);
    if (!post) {
      bad += 1;
      for (const e of errors) console.log(`✗ ${e.file}: ${e.message}`);
      continue;
    }
    jobs.push({ kind: "post", locale, headline: post.data.coverTitle, label: BLOG_NAME[locale], out: path.join(ROOT, "public", post.data.cover) });
  }
}
for (const slug of slugs) {
  if (!jobs.some((j) => j.kind === "post" && j.out.includes(`/${slug}.`))) {
    bad += 1;
    console.log(`✗ no post called ${slug} in content/blog`);
  }
}

for (const job of jobs) if (!draw(job)) bad += 1;
console.log(bad ? `\n${bad} picture(s) not drawn` : `\n✓ ${jobs.length} picture(s) drawn`);
process.exit(bad ? 1 : 0);
