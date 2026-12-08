import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { isVsLocale } from "@/lib/vs-remote-control";

/** The comparison pages' frame, in every language the site speaks. */
export default async function VsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isVsLocale(locale)) notFound();
  return (
    <>
      <Nav locale={locale} />
      <main className="min-h-screen pt-14">{children}</main>
      <Footer locale={locale} />
    </>
  );
}
