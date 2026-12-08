import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NotFoundBody } from "@/components/not-found-body";
import "./globals.css";

/*
 * The 404 for any address that matches no route at all (/xx, /en/foo,
 * /EN). The site's only layout lives under [locale], so without this the
 * 404 had no <html lang>, the home page's title and an empty body until
 * JavaScript ran. It is a whole document of its own: Next renders it
 * without any layout, and adds the noindex itself.
 */

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Page not found · aipager",
  description: "There is no page at this address on aipager.run.",
  metadataBase: new URL("https://aipager.run"),
};

export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh bg-background text-foreground font-sans antialiased">
        <NotFoundBody />
      </body>
    </html>
  );
}
