import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { BLOG_LOCALES, isBlogLocale } from "@/lib/blog";

/**
 * The blog's frame. The blog is written in English and Persian only, so the
 * language menu offers just those two (the other languages' /blog addresses
 * redirect to the English blog, next.config.ts).
 */
export default async function BlogLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isBlogLocale(locale)) notFound();
  return (
    <>
      <Nav locale={locale} languages={BLOG_LOCALES} />
      <main className="min-h-screen pt-14">{children}</main>
      <Footer locale={locale} />
    </>
  );
}
