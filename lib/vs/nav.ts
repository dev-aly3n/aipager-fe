import type { Locale } from "@/lib/i18n/locales";

/**
 * The comparison page's short names, kept apart from its copy so the footer
 * and the docs sidebar (a client component) can link it without loading every
 * language's page text.
 *
 * `link` is the label of the link to the page; `card` is the small label on
 * its social card (scripts in the comparison's card renderer read it).
 */
export const VS_NAV: Record<Locale, { link: string; card: string }> = {
  en: { link: "vs Remote Control", card: "Compare" },
  es: { link: "Comparativa con Remote Control", card: "Comparativa" },
  ru: { link: "Сравнение с Remote Control", card: "Сравнение" },
  "pt-BR": { link: "Comparação com o Remote Control", card: "Comparação" },
  "zh-Hans": { link: "与 Remote Control 对比", card: "对比" },
  fr: { link: "Comparatif avec Remote Control", card: "Comparatif" },
  de: { link: "Vergleich mit Remote Control", card: "Vergleich" },
  ko: { link: "Remote Control과 비교", card: "비교" },
  ar: { link: "مقارنة مع Remote Control", card: "مقارنة" },
  id: { link: "Perbandingan dengan Remote Control", card: "Perbandingan" },
  uk: { link: "Порівняння з Remote Control", card: "Порівняння" },
  it: { link: "Confronto con Remote Control", card: "Confronto" },
  tr: { link: "Remote Control ile karşılaştırma", card: "Karşılaştırma" },
  fa: { link: "مقایسه با Remote Control", card: "مقایسه" },
  vi: { link: "So sánh với Remote Control", card: "So sánh" },
};
