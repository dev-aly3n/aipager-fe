"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Mermaid is by far the largest library on the docs pages, and only the
 * architecture page draws a diagram. It is fetched here, when a diagram
 * mounts, so every other page never downloads it.
 */
let initialized = false;

/** A size to fall back on: the English architecture diagram's. */
const FALLBACK = { width: 2383, height: 876 };

/** A diagram's natural size, read from its SVG's viewBox. */
function sizeOf(svg: string): { width: number; height: number } | null {
  const m = /viewBox="[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/.exec(svg);
  const width = m ? Number(m[1]) : 0;
  const height = m ? Number(m[2]) : 0;
  return width > 0 && height > 0 ? { width, height } : null;
}

/**
 * The frame's shape and its largest width: the diagram's own proportions,
 * never wider than its natural width (centred), so a small or tall diagram
 * is not blown up to the column's width.
 */
function frameStyle(size: { width: number; height: number }) {
  return { aspectRatio: `${size.width} / ${size.height}`, maxWidth: `${size.width}px`, marginInline: "auto" };
}

function isDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

/**
 * `size` is the diagram's natural size measured from the built site
 * (lib/diagram-sizes.ts), so the placeholder is already the drawn
 * diagram's box; `diagramKey` marks the block so scripts/diagram-sizes.mjs
 * can record it.
 */
export function Mermaid({ source, diagramKey, size }: { source: string; diagramKey: string; size?: { width: number; height: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const id = `mermaid-${Math.random().toString(36).slice(2, 10)}`;
    import("mermaid")
      .then(({ default: mermaid }) => {
        if (!initialized) {
          mermaid.initialize({
            startOnLoad: false,
            theme: isDark() ? "dark" : "default",
            securityLevel: "strict",
            fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
          });
          initialized = true;
        }
        return mermaid.render(id, source);
      })
      .then(({ svg }) => {
        if (!live) return;
        setSvg(svg);
        setError(null);
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : "render failed");
      });
    return () => {
      live = false;
    };
  }, [source]);

  if (error) {
    return (
      <pre className="text-xs text-danger whitespace-pre-wrap p-4 border border-danger/30 rounded">
        Mermaid render failed: {error}
        {"\n\n"}
        {source}
      </pre>
    );
  }

  // The diagram arrives after the page has painted (the library loads on
  // demand), so the placeholder takes the size measured for this very
  // diagram and the page does not move when it lands. The drawn diagram
  // takes its shape from its own viewBox, so one changed upstream since
  // the sizes were measured still draws at its proportions.
  const drawn = svg === null ? null : sizeOf(svg);
  // the recorded size whenever the drawing agrees with it (fonts can move a
  // viewBox by a fraction of a pixel), so the box does not change at all
  const same = drawn && size && Math.abs(drawn.width / drawn.height - size.width / size.height) < 0.01 * (size.width / size.height);
  return (
    <div ref={ref} className="mermaid-block my-6" data-diagram={diagramKey}>
      {svg === null ? (
        <div className="mermaid-frame grid place-items-center text-xs italic text-fg-3" style={frameStyle(size ?? FALLBACK)} aria-label="Loading diagram">
          Loading diagram…
        </div>
      ) : (
        <div className="mermaid-frame" style={frameStyle(same ? size : (drawn ?? size ?? FALLBACK))} dangerouslySetInnerHTML={{ __html: svg }} />
      )}
    </div>
  );
}
