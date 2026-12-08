#!/usr/bin/env node
/**
 * Measures every mermaid diagram the docs draw and records its natural size
 * in lib/diagram-sizes.json, so each page can reserve the diagram's exact box
 * before mermaid loads and nothing below it moves when it arrives.
 *
 * Usage: node scripts/diagram-sizes.mjs [base-url]
 *   defaults to http://localhost:3212 (a built site: npm run build, then
 *   npm run start -- -p 3212). Rebuild afterwards so the pages use the sizes.
 *
 * Each language's diagram has its own text, so its own shape; the sizes are
 * read from the rendered SVG's viewBox in Chrome, never typed by hand. The
 * pages to visit are every docs page whose markdown holds a mermaid fence.
 * Entries are keyed by a hash of the diagram's source (lib/diagram-sizes.ts),
 * so a diagram that changes upstream simply has no entry until this runs
 * again: it still draws, at its own shape. macOS-only, like check-locales:
 * Chrome and puppeteer-core come from this Mac. CHROME_PATH and
 * PUPPETEER_FROM (a package.json whose node_modules has puppeteer-core)
 * override the defaults. scripts/check-diagrams.mjs says when to run this.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(process.env.PUPPETEER_FROM || "/Users/aly3n/webProjects/github-profile/aly3n.dev/package.json");
const puppeteer = require("puppeteer-core");

const ROOT = process.cwd();
const BASE = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3212";
const OUT = path.join(ROOT, "lib", "diagram-sizes.json");
const LOCALES = ["en", "es", "ru", "pt-BR", "zh-Hans", "fr", "de", "ko", "ar", "id", "uk", "it", "tr", "fa", "vi"];

// every docs page with a mermaid fence, in every language (a language without
// its own page falls back to the English one, which is measured too)
const DOCS = path.join(ROOT, "content", "docs");
const slugs = fs
  .readdirSync(DOCS)
  .filter((f) => f.endsWith(".md") && f !== "README.md" && fs.readFileSync(path.join(DOCS, f), "utf-8").includes("```mermaid"))
  .map((f) => f.slice(0, -3));
const urls = LOCALES.flatMap((l) => slugs.map((s) => `${BASE}/${l}/docs/${s}`));

const b = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "shell",
  args: ["--no-sandbox"],
});

/** @type {Record<string, { width: number, height: number }>} */
const sizes = {};
let bad = 0;
try {
  for (const url of urls) {
    const p = await b.newPage();
    await p.setViewport({ width: 1440, height: 900 });
    const res = await p.goto(url, { waitUntil: "load", timeout: 90000 });
    if (!res || res.status() !== 200) {
      bad += 1;
      console.log(`✗ ${url}: HTTP ${res?.status()}`);
      await p.close();
      continue;
    }
    // the page's own fonts first, then every diagram on it drawn
    await p.evaluate(() => document.fonts.ready);
    const blocks = await p.$$eval("[data-diagram]", (els) => els.length);
    try {
      await p.waitForFunction((n) => document.querySelectorAll("[data-diagram] .mermaid-frame svg").length === n, { timeout: 30000 }, blocks);
    } catch {
      bad += 1;
      console.log(`✗ ${url}: a diagram did not draw within 30 s`);
      await p.close();
      continue;
    }
    const found = await p.$$eval("[data-diagram]", (els) =>
      els.map((el) => {
        const vb = (el.querySelector("svg")?.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
        return { key: el.getAttribute("data-diagram") ?? "", width: vb[2] ?? 0, height: vb[3] ?? 0 };
      }),
    );
    for (const d of found) {
      if (!d.key || !(d.width > 0 && d.height > 0)) {
        bad += 1;
        console.log(`✗ ${url}: a diagram has no viewBox`);
        continue;
      }
      const round = (n) => Math.round(n * 1000) / 1000;
      sizes[d.key] = { width: round(d.width), height: round(d.height) };
      console.log(`✓ ${url.replace(BASE, "")}  ${d.key}  ${round(d.width)} x ${round(d.height)}`);
    }
    await p.close();
  }
} finally {
  await b.close();
}

if (bad) {
  console.log(`\n${bad} problem(s); ${path.relative(ROOT, OUT)} left as it was`);
  process.exit(1);
}
const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b2]) => a.localeCompare(b2)));
fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`\n✓ ${Object.keys(sorted).length} diagram size(s) written to ${path.relative(ROOT, OUT)}; rebuild to use them`);
