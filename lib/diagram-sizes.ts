import crypto from "node:crypto";
import sizes from "./diagram-sizes.json";

/**
 * The natural size of each mermaid diagram the docs draw, as the rendered
 * SVG's viewBox gave it, keyed by a hash of the diagram's source. Written by
 * scripts/diagram-sizes.mjs from the built site (every locale's diagram has
 * its own text, so its own shape), never by hand. The page reserves exactly
 * this box before mermaid loads, so nothing below the diagram moves when it
 * arrives. A diagram with no entry (one changed upstream since the last
 * run) still draws, at its own shape, with one small shift on its page.
 */
export type DiagramSize = { width: number; height: number };

const SIZES: Record<string, DiagramSize> = sizes;

/** The key a diagram is stored under: the first 16 hex of its source's sha256. */
export function diagramKey(source: string): string {
  return crypto.createHash("sha256").update(source).digest("hex").slice(0, 16);
}

export function diagramSize(key: string): DiagramSize | undefined {
  return SIZES[key];
}
