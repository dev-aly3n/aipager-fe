#!/usr/bin/env node
/**
 * Tells search engines that share IndexNow (Bing, and the engines and AI
 * assistants built on Bing's index, Yandex and others) which pages changed,
 * so they fetch them again now rather than on their next crawl.
 *
 * Usage: node scripts/indexnow.mjs [--dry-run] [--sitemap <url>] [url ...]
 *   url ...          the pages to submit; each must be on https://aipager.run/
 *   (no url)         every <loc> in the sitemap
 *   --sitemap <url>  where to read it (default https://aipager.run/sitemap.xml)
 *   --dry-run        print the JSON that would be sent, and send nothing
 *
 * The key is public by design: it is the one file in public/ named
 * <key>.txt that holds exactly its own name, which is how the engines check
 * the site really sent the list. Run by the sync workflow once a release is
 * live, and by hand after a blog deploy. INDEXNOW_ENDPOINT overrides where
 * it posts (default https://api.indexnow.org/indexnow).
 * Exits 0 when the endpoint answers 200 or 202, 1 otherwise.
 */

import fs from "node:fs";
import path from "node:path";

const HOST = "aipager.run";
const SITE = `https://${HOST}/`;
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";

const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
let sitemap = `${SITE}sitemap.xml`;
/** @type {string[]} */
const given = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--dry-run") continue;
  if (args[i] === "--sitemap") {
    sitemap = args[i + 1] ?? "";
    i += 1;
    continue;
  }
  given.push(args[i]);
}

/**
 * @param {string} msg
 * @returns {never}
 */
function fail(msg) {
  console.log(`✗ ${msg}`);
  process.exit(1);
}

// the key: exactly one file in public/ that holds its own name
const pub = path.join(process.cwd(), "public");
const keys = fs
  .readdirSync(pub)
  .filter((f) => /^[A-Za-z0-9-]{8,128}\.txt$/.test(f))
  .filter((f) => fs.readFileSync(path.join(pub, f), "utf-8").trim() === f.slice(0, -4));
if (keys.length === 0) fail("no IndexNow key in public/ (a <key>.txt whose content is <key>)");
if (keys.length > 1) fail(`more than one IndexNow key in public/: ${keys.join(", ")}`);
const key = keys[0].slice(0, -4);

let urls = given;
for (const u of urls) if (!u.startsWith(SITE)) fail(`${u} is not on ${SITE}`);
if (!urls.length) {
  if (!sitemap) fail("--sitemap needs a URL");
  const res = await fetch(sitemap, { signal: AbortSignal.timeout(30_000) }).catch((e) => fail(`${sitemap}: ${e instanceof Error ? e.message : String(e)}`));
  if (!res.ok) fail(`${sitemap} answered ${res.status}`);
  const xml = await res.text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (!urls.length) fail(`${sitemap} lists no <loc>`);
  for (const u of urls) if (!u.startsWith(SITE)) fail(`the sitemap lists ${u}, which is not on ${SITE}`);
}

const payload = { host: HOST, key, keyLocation: `${SITE}${key}.txt`, urlList: urls };
if (dry) {
  console.log(JSON.stringify(payload, null, 2));
  console.log(`· dry run: ${urls.length} URL(s), nothing sent`);
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
  // a hung endpoint fails the run in half a minute rather than undici's default
  signal: AbortSignal.timeout(30_000),
}).catch((e) => fail(`${ENDPOINT}: ${e instanceof Error ? e.message : String(e)}`));
if (res.status === 200 || res.status === 202) {
  console.log(`✓ ${urls.length} URL(s) submitted to ${ENDPOINT} (${res.status})`);
  process.exit(0);
}
fail(`${ENDPOINT} answered ${res.status} ${(await res.text()).slice(0, 200)}`);
