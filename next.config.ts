import type { NextConfig } from "next";

/**
 * The blog is written in English and Persian only. Every other language's
 * /<code>/blog address goes to the English blog rather than a 404, so a link
 * built from the language switcher's pattern still lands on a post.
 * scripts/check-blog.mjs checks this list is exactly the site's languages
 * minus the blog's.
 */
const NO_BLOG = "es|ru|pt-BR|zh-Hans|fr|de|ko|ar|id|uk|it|tr|vi";

/**
 * The same site answered on hosts other than aipager.run. Each is matched
 * exactly, so Vercel's preview hosts (aipager-fe-git-…, aipager-fe-<hash>…)
 * and localhost keep serving the build as it is.
 */
const OTHER_HOSTS = ["www.aipager.run", "aipager-fe.vercel.app"];

const nextConfig: NextConfig = {
  experimental: {
    // app/global-not-found.tsx: a real 404 document for any unmatched address
    globalNotFound: true,
    // inlineCss was measured (D22) and left out: /en's brotli HTML grew from
    // 27.8 KB to 85.5 KB and mobile LCP got worse, not better
  },
  async redirects() {
    return [
      ...OTHER_HOSTS.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://aipager.run/:path*",
        permanent: true,
      })),
      // Observer bots were removed in aipager 1.2; the page they had is gone.
      { source: "/docs/observers", destination: "/en/docs/groups#roles", permanent: true },
      // Every page lives under its language. The old English paths keep
      // working, and the bare root goes to English for now (a visitor who
      // picks another language is remembered by the switcher).
      { source: "/docs", destination: "/en/docs", permanent: true },
      { source: "/docs/:slug", destination: "/en/docs/:slug", permanent: true },
      // The site-wide card used to be drawn at these two addresses; each
      // language has its own card now (public/og), and old shares get English.
      { source: "/opengraph-image", destination: "/og/home.en.png", permanent: true },
      { source: "/twitter-image", destination: "/og/home.en.png", permanent: true },
      { source: `/:locale(${NO_BLOG})/blog`, destination: "/en/blog", permanent: true },
      { source: `/:locale(${NO_BLOG})/blog/:path*`, destination: "/en/blog/:path*", permanent: true },
      // /<code>/vs has no index of its own yet; its one page is the Remote
      // Control comparison. Temporary, so an index can take the address later.
      { source: `/:locale(en|${NO_BLOG}|fa)/vs`, destination: "/:locale/vs/claude-code-remote-control", permanent: false },
    ];
  },
  async headers() {
    return [
      // The agent install guide is also served raw for coding agents; the
      // docs page is the one to index.
      {
        source: "/agent.md",
        headers: [{ key: "Link", value: '<https://aipager.run/en/docs/install-with-an-agent>; rel="canonical"' }],
      },
      // the install script is for curl, not for a search result
      { source: "/install", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/install",
        destination:
          "https://raw.githubusercontent.com/dev-aly3n/aipager/main/install.sh",
      },
    ];
  },
};

export default nextConfig;
