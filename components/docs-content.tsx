import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Mermaid } from "./mermaid";
import { diagramKey, diagramSize } from "@/lib/diagram-sizes";
import { DocsCode } from "./docs-code";

// The plain text of a heading's children (code spans and emphasis included).
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

// GitHub's heading anchors, so a link written for the docs on GitHub
// (commands.md#update) lands on the same heading here: lower case, every
// character that is not a letter, digit, space, hyphen or underscore
// dropped, spaces to hyphens, and -1, -2 ... for a repeated heading.
function makeSlugger() {
  const seen = new Map<string, number>();
  return (text: string): string => {
    const base = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\p{Pc}\- ]/gu, "")
      .replace(/ /g, "-");
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

/** The direction marks a heading may carry for GitHub; lib/docs.ts keys anchors without them. */
const MARKS = /[\u200e\u200f\u061c]/g;

/**
 * Which way a code span reads, from its first letter: a span that starts
 * with an Arabic-script letter is a quoted Persian or Arabic label
 * ("🆕 سشن جدید", "⚙️ تنظیمات") and reads right to left, emoji included;
 * anything else (a command, a path, "/mode x1 خودکار") reads left to right.
 * The first letter, not the first strong character, because an emoji such
 * as 🆕 counts as left to right in Unicode and would flip a Persian label.
 * The same rule serves a fence with no language, which is how the docs show
 * a Telegram message ("⏳ ۵ ایجنت در حال کار"), except one drawn with box or
 * arrow characters: a diagram keeps its columns only left to right.
 */
function codeDir(text: string): "rtl" | "ltr" {
  if (text.includes("\n") && /[\u2190-\u21ff\u2500-\u257f]/u.test(text)) return "ltr";
  const first = /\p{L}/u.exec(text)?.[0] ?? "";
  return /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first) ? "rtl" : "ltr";
}

/** What a markdown image may know about itself before it loads. */
export type ImageSize = { width: number; height: number };

export function DocsContent({
  source,
  anchors = {},
  copy,
  anchorLabel = "Link to this section",
  images = {},
}: {
  source: string;
  anchors?: Record<string, string>;
  /** the copy button's two words, in the page's language */
  copy?: { label: string; done: string };
  anchorLabel?: string;
  /** the intrinsic size of each local image, by its src, so nothing shifts when it loads */
  images?: Record<string, ImageSize>;
}) {
  const slug = makeSlugger();
  const heading = (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
    function Heading({ node: _n, children, ...rest }: { node?: unknown; children?: ReactNode }) {
      // a translated page keeps the English heading's anchor; react-markdown
      // has already turned "&lrm;" into the character, which the key lacks
      const text = textOf(children);
      const own = slug(text);
      const id = anchors[text.replace(MARKS, "").trim()] ?? own;
      return (
        <Tag id={id} {...rest}>
          {children}
          <a href={`#${id}`} className="anchor" aria-label={anchorLabel}>
            #
          </a>
        </Tag>
      );
    };
  return (
    <div className="docs-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: heading("h1"),
          h2: heading("h2"),
          h3: heading("h3"),
          h4: heading("h4"),
          h5: heading("h5"),
          h6: heading("h6"),
          // react-markdown passes a `node` prop (the rehype AST node) to
          // every component, so destructure it out and it cannot leak as a
          // DOM attribute. Intercept mermaid code blocks here too.
          // Reference tables (hook payloads, command lists) are wider than a
          // phone. Give each its own scroll container so the page itself
          // never scrolls sideways.
          // An inline `code` span is usually a command, a path or a key and
          // reads left to right even inside Arabic or Persian prose; one that
          // quotes a Persian or Arabic button reads right to left (codeDir).
          // A fence with a language is code and always left to right
          // (rehype-highlight makes its class "hljs language-sh"); one with
          // none follows the same first-letter rule. DocsCode draws the box.
          code({ node: _n, children, className, ...rest }) {
            const dir = /\blanguage-/.test(className ?? "") ? "ltr" : codeDir(textOf(children));
            return (
              <code dir={dir} className={className} {...rest}>
                {children}
              </code>
            );
          },
          // An image in a post: lazy, decoded off the main thread, and sized
          // from the file so the text below it never jumps.
          img({ node: _n, src, alt, ...rest }) {
            const href = typeof src === "string" ? src : "";
            const size = images[href];
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...rest} src={href} alt={alt ?? ""} loading="lazy" decoding="async" width={size?.width} height={size?.height} />
            );
          },
          table({ node: _n, children, ...rest }) {
            return (
              <div className="-mx-1 overflow-x-auto px-1">
                <table {...rest}>{children}</table>
              </div>
            );
          },
          // A fenced block becomes a console: its language, a copy button and
          // the highlighted code. A mermaid fence becomes the diagram itself.
          pre({ node: _n, children }) {
            const kid = Array.isArray(children) ? children[0] : children;
            const cls = typeof kid === "object" && kid !== null && "props" in kid ? String((kid as { props: { className?: string } }).props.className ?? "") : "";
            const lang = /language-(\w+)/.exec(cls)?.[1] ?? "";
            const text = textOf(children);
            if (lang === "mermaid") {
              const diagram = text.trimEnd();
              const key = diagramKey(diagram);
              return <Mermaid source={diagram} diagramKey={key} size={diagramSize(key)} />;
            }
            return (
              <DocsCode text={text} lang={lang} label={copy?.label} done={copy?.done}>
                {children}
              </DocsCode>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
