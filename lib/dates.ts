/**
 * How a language writes its digits in a date, where Intl's default for the
 * language differs from the site's own rule (lib/i18n/locales.ts `digits`):
 * Arabic pages use Arabic-Indic digits everywhere else, so their dates do
 * too. Persian already gets its own digits (and calendar) by default.
 */
const NUMBERING: Partial<Record<string, string>> = { ar: "arab" };

/**
 * A day, written the way the page's language writes it. The date itself is
 * always a plain YYYY-MM-DD (machine-readable copies stay ISO); only what a
 * reader sees changes. Persian gets its own calendar and digits, as its
 * readers expect (Intl's default for "fa" is the Solar Hijri calendar).
 * UTC throughout, so a build in any time zone writes the same day.
 */
export function formatDate(locale: string, iso: string): string {
  const nu = NUMBERING[locale];
  return new Intl.DateTimeFormat(nu ? `${locale}-u-nu-${nu}` : locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}
