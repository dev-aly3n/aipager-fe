#!/usr/bin/env node
/**
 * Says which docs diagrams have no measured size in lib/diagram-sizes.json.
 *
 * A diagram's size is keyed by a hash of its mermaid source
 * (lib/diagram-sizes.ts), so a release that changes a diagram, in any
 * language, leaves it without an entry. The page still draws it, only with
 * a small shift when mermaid arrives. The fix is a Mac step:
 * `node scripts/diagram-sizes.mjs` against the built site, then rebuild and
 * commit the JSON.
 *
 * Usage: node scripts/check-diagrams.mjs
 * Never fails: it prints a GitHub Actions ::warning:: line per stale page
 * and exits 0, so a release sync is never held back by it.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const DOCS = path.join(ROOT, "content", "docs");
const sizes = JSON.parse(fs.readFileSync(path.join(ROOT, "lib", "diagram-sizes.json"), "utf-8"));

/** every markdown file under content/docs, the translations included @param {string} dir @returns {string[]} */
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return e.name.endsWith(".md") ? [p] : [];
  });
}

/** the source of each ```mermaid fence, as the page hashes it (trailing space trimmed) @param {string} text */
function diagrams(text) {
  const out = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!/^```mermaid\s*$/.test(lines[i])) continue;
    const body = [];
    for (i += 1; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
    out.push(body.join("\n").trimEnd());
  }
  return out;
}

const key = (source) => crypto.createHash("sha256").update(source).digest("hex").slice(0, 16);

let total = 0;
const missing = [];
for (const file of files(DOCS)) {
  for (const source of diagrams(fs.readFileSync(file, "utf-8"))) {
    total += 1;
    if (!sizes[key(source)]) missing.push(path.relative(ROOT, file));
  }
}

if (missing.length) {
  for (const file of missing) {
    console.log(`::warning file=${file}::a diagram here has no measured size; run node scripts/diagram-sizes.mjs on a Mac, rebuild and commit lib/diagram-sizes.json`);
  }
  console.log(`${missing.length} of ${total} diagram(s) not measured (the pages still work, with a small shift as the diagram loads)`);
} else {
  console.log(`✓ all ${total} diagram(s) have a measured size`);
}
