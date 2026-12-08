import type { MetadataRoute } from "next";

/**
 * What a phone uses when the site is added to its home screen, and the
 * colour it paints the browser's own bar. Not an installable app: the
 * display stays an ordinary browser tab.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "aipager",
    short_name: "aipager",
    description:
      "aipager puts your Claude Code sessions in Telegram: watch them work, approve what they ask and send the next prompt from your phone. It runs on your computer.",
    start_url: "/",
    display: "browser",
    background_color: "#0a0c0f",
    theme_color: "#0a0c0f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
