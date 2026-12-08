import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsPage } from "@/components/docs-page";
import { JsonLd } from "@/components/json-ld";
import { getDoc, listSlugs } from "@/lib/docs";
import { dictOf } from "@/lib/i18n";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n/locales";
import { breadcrumbs, pageMeta, SITE } from "@/lib/seo";
import { cardFor } from "@/lib/share";

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => listSlugs().map((slug) => ({ locale, slug })));
}

/** Every page is generated above, so any other slug is a 404, not a render on request. */
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const doc = getDoc(slug, locale);
    // pageMeta adds the brand, so "Troubleshooting" in a result list says whose
    return pageMeta({
      locale,
      path: `/docs/${slug}`,
      title: doc.title,
      // whole sentences that fit a result, never the colon before a code block
      description: doc.summary || dictOf(locale).docs.description,
      set: LOCALES,
      images: cardFor(locale),
    });
  } catch {
    return {};
  }
}

export default async function DocPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  let doc;
  try {
    doc = getDoc(slug, locale);
  } catch {
    notFound();
  }
  const t = dictOf(locale);
  return (
    <>
      {/* the trail the visible breadcrumb shows: the docs, then this page */}
      <JsonLd
        data={breadcrumbs([
          { name: t.docs.title, url: `${SITE}/${locale}/docs` },
          { name: doc.title, url: `${SITE}/${locale}/docs/${slug}` },
        ])}
      />
      <DocsPage doc={doc} locale={locale} t={t} />
    </>
  );
}
