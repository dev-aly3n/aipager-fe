import { en } from "@/lib/vs/en";
import { es } from "@/lib/vs/es";
import { ru } from "@/lib/vs/ru";
import { ptBR } from "@/lib/vs/pt-BR";
import { zhHans } from "@/lib/vs/zh-Hans";
import { fr } from "@/lib/vs/fr";
import { de } from "@/lib/vs/de";
import { ko } from "@/lib/vs/ko";
import { ar } from "@/lib/vs/ar";
import { id } from "@/lib/vs/id";
import { uk } from "@/lib/vs/uk";
import { it } from "@/lib/vs/it";
import { tr } from "@/lib/vs/tr";
import { fa } from "@/lib/vs/fa";
import { vi } from "@/lib/vs/vi";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n/locales";

/**
 * The words of the "aipager vs Claude Code Remote Control" page, in every
 * language the site speaks (each in lib/vs/<locale>.ts; English is the source). Every Remote Control statement traces to
 * Anthropic's docs as read on CHECKED; every aipager statement to aipager
 * 1.8.2's source, docs or its end-to-end tests. Keep it that way when
 * editing: the page is quoted.
 */

export const VS_LOCALES = LOCALES;
export type VsLocale = Locale;
export const isVsLocale = isLocale;

export const VS_PATH = "/vs/claude-code-remote-control";
export const CHECKED = "2026-12-09";
/** The day the page first went up; a later fact check moves CHECKED, not this. */
export const PUBLISHED = "2026-12-09";
export const RC_DOCS = "https://code.claude.com/docs/en/remote-control";
export const SHARE_DOCS = "https://code.claude.com/docs/en/share-sessions";
const ISSUE = "https://github.com/anthropics/claude-code/issues/";

/** How a cell reads at a glance; its words say the rest. */
export type Mark = "yes" | "no" | "part" | "same";
export interface Cell {
  m: Mark;
  t: string;
}
export interface Row {
  k: string;
  rc: Cell;
  ap: Cell;
}

export interface VsCopy {
  meta: { title: string; description: string; ogAlt: string };
  checked: { line: string; docs: string };
  team: {
    eyebrow: string;
    title: string;
    lead: string;
    rcSays: string;
    shareDocs: string;
    chat: {
      members: string;
      pinned: string;
      bobAsks: string;
      saraAsks: string;
      claudeSays: string;
      pmTaps: string;
      notes: { t: string; b: string }[];
    };
    rolesTitle: string;
    rolesLead: string;
    scenariosTitle: string;
    scenarios: { t: string; b: string; code?: string }[];
    caveat: string;
    link: string;
  };
  signin: { eyebrow: string; title: string; lead: string; rc: string; ap: string; rows: Row[]; how: string; tested: string };
  pocket: { eyebrow: string; title: string; lead: string; items: { t: string; rc: string; rcM: Mark; ap: string }[] };
  life: { eyebrow: string; title: string; lead: string; event: string; rows: Row[] };
  asks: { eyebrow: string; title: string; lead: string; items: { n: number; votes: number; t: string; ap: string }[]; note: string; votes: string };
  table: { eyebrow: string; title: string; rc: string; ap: string; rows: Row[] };
  fair: { title: string; body: string; points: string[] };
  faq: { title: string; items: { q: string; a: string }[] };
  cta: { title: string; lead: string; copy: string; done: string; meta: string; agent: string; steps: { t: string; b: string; code?: string }[] };
  sources: string;
}

export const VS: Record<VsLocale, VsCopy> = { en, es, ru, "pt-BR": ptBR, "zh-Hans": zhHans, fr, de, ko, ar, id, uk, it, tr, fa, vi };
export const issueUrl = (n: number) => `${ISSUE}${n}`;
