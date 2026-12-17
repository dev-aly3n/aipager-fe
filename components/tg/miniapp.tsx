"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mark } from "@/components/brand";
import type { Dict } from "@/lib/i18n";
import { botOf, fill, type AppStrings } from "@/lib/i18n/bot";
import { comma, digits, dirOf, LANGUAGES, percent, type Locale } from "@/lib/i18n/locales";
import { AccessPage, ArtifactPage, ARTIFACTS, ArtifactsTab, outside, PEOPLE, SharePage, type Artifact } from "./miniapp-artifacts";
import {
  ACCENT,
  AMBER,
  Bar,
  Chevron,
  Dialog,
  DialogButtons,
  Facts,
  Group,
  Groups,
  Icon,
  Identity,
  Lamp,
  Options,
  Ring,
  SectionHead,
  Sheet,
  Step,
  Warn,
  type IconName,
  type Light,
  type Option,
} from "./miniapp-parts";
import { UsageTab } from "./miniapp-usage";

/**
 * The Mini App, working, as aipager 1.10.0 draws it: four tabs (Sessions,
 * Artifacts, Usage, Settings), a page per session with its Settings card
 * (model, effort, mode), the ⋮ actions with their confirms, a new session
 * and a problem report, each a screen that slides in over the last one the
 * way Telegram's own pages do.
 *
 * Every word on it is aipager's own, rendered from the product's catalog and
 * from the same settings schema the real app draws (lib/bot-strings.json, by
 * scripts/sync-bot-strings.py). Its language is its own, too: pick one under
 * App language and the app changes while Claude's replies stay as they were,
 * which is exactly what the hint under that row promises.
 */

type State = "busy" | "tasks" | "waiting" | "idle" | "background" | "gone";
type Mode = "ask" | "auto" | "full";
type Tab = "sessions" | "artifacts" | "usage" | "settings";
type Action = "stop" | "clearqueue" | "compact" | "resume" | "bringback" | "clear" | "kill" | "restart" | "delete";

interface Sess {
  id: string;
  /** the name it shows, which ✎ changes */
  name: string;
  folder: string;
  pct: number;
  /** the picker's label for the model it runs */
  model: string;
  cost: string;
  state: State;
  mode: Mode;
  /** 0 is Claude Code's default, then low to max */
  effort: number;
  age: keyof AppStrings["age"];
  /** which of Claude's replies it last sent */
  reply: number;
}

const LIVE: Sess[] = [
  { id: "web", name: "web", folder: "web", pct: 38, model: "Sonnet", cost: "$0.92", state: "waiting", mode: "ask", effort: 0, age: "m10", reply: 1 },
  { id: "api", name: "api", folder: "api", pct: 62, model: "Sonnet", cost: "$1.84", state: "busy", mode: "auto", effort: 3, age: "s2", reply: 0 },
  { id: "docs", name: "docs", folder: "docs", pct: 44, model: "Opus 1M", cost: "$1.36", state: "tasks", mode: "auto", effort: 4, age: "s14", reply: 2 },
  { id: "e2e", name: "e2e", folder: "api", pct: 12, model: "Haiku", cost: "$0.07", state: "idle", mode: "full", effort: 0, age: "m40", reply: 3 },
  { id: "mobile", name: "mobile", folder: "mobile", pct: 27, model: "Sonnet", cost: "$0.48", state: "background", mode: "auto", effort: 0, age: "h3", reply: 0 },
];

const FINISHED: [string, string][] = [
  ["fix-cors", "web"],
  ["pg-upgrade", "api"],
  ["release-1-10", "aipager"],
  ["docs-i18n", "docs"],
  ["flaky-ci", "api"],
  ["s3-sync", "api"],
  ["rate-limit", "api"],
  ["cookie-fix", "web"],
  ["onboarding", "web"],
  ["bench", "api"],
  ["spike-ws", "web"],
  ["readme", "docs"],
];

/**
 * The model picker, as aipager's own list has it since 1.4.2
 * (config.MODEL_CATALOG): Claude Code's family names, which always mean the
 * newest model of their family, and Opus with the 1M context window. The
 * product writes these hints in English in every language, so they are
 * quoted as they are.
 */
const MODELS: [string, string][] = [
  ["Sonnet", "Balanced - the everyday default"],
  ["Opus", "Most capable - deep reasoning, hardest problems"],
  ["Haiku", "Fastest and cheapest - quick edits and lookups"],
  ["Fable", "Newest family alias"],
  ["OpusPlan", "Opus for planning, Sonnet to execute"],
  ["Opus 1M", "Opus with the long context window"],
];
/** What Claude Code reports running for a picker label. */
const SHOWN: Record<string, string> = {
  Sonnet: "Sonnet 5.5",
  Opus: "Opus 5.5",
  Haiku: "Haiku 5.5",
  Fable: "Fable 5.2",
  OpusPlan: "Opus 5.5",
  "Opus 1M": "Opus 5.5 (1M context)",
};
const shown = (label: string) => SHOWN[label] ?? label;
/** Claude Code's own effort words, which aipager shows as they are. */
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

const DIRS: [string, string][] = [
  ["api", "/home/dev/work/api"],
  ["web", "/home/dev/work/web"],
  ["docs", "/home/dev/work/docs"],
  ["dev", "/home/dev"],
];
/** A session's name, as the real app allows: up to 64 of these. */
const NAME_MAX = 64;

const FILES: [string, "modified" | "added" | "deleted", string][] = [
  ["e2e/login.spec.ts", "modified", "+14 −6"],
  ["src/auth/cookie.ts", "modified", "+3 −1"],
  ["e2e/helpers/wait.ts", "added", "+22"],
];
const TOOLS: [string, keyof AppStrings["age"]][] = [
  ["Edit: e2e/login.spec.ts", "s2"],
  ["Bash: pnpm test e2e/login", "s14"],
  ["Read: src/auth/cookie.ts", "m10"],
  ["Grep: waitForCookie", "m10"],
  ["Read: e2e/login.spec.ts", "m40"],
];

/** The ⋮ menu of each state, in the real app's order: actions above the line, the heavy ones below. */
const MENU: Record<State, [Action[], Action[]]> = {
  busy: [["stop", "clearqueue", "compact"], ["restart"]],
  waiting: [["stop", "clearqueue"], ["restart"]],
  idle: [["compact"], ["clear", "kill", "restart"]],
  tasks: [["stop", "compact"], ["kill", "restart"]],
  background: [["bringback", "stop"], ["kill", "restart"]],
  gone: [["resume"], ["delete"]],
};
const ACTION_ICON: Record<Action, IconName> = {
  stop: "stop",
  clearqueue: "queue",
  compact: "compact",
  resume: "play",
  bringback: "back",
  clear: "clear",
  kill: "kill",
  restart: "restart",
  delete: "trash",
};
/** Asked first, as the real app does. */
const CONFIRMED: Action[] = ["clear", "kill", "restart", "delete"];

const LIGHT: Record<State, Light> = { busy: "work", tasks: "work", waiting: "need", idle: "rest", background: "rest", gone: "out" };

type Screen = { k: "home" } | { k: "session"; id: string } | { k: "new" } | { k: "report" } | { k: "artifact"; id: string } | { k: "access"; id: string } | { k: "share" };

/* ---------------- the app ---------------- */

export function MiniApp({ t, locale, version }: { t: Dict; locale: Locale; version: string }) {
  const [lang, setLang] = useState<Locale>(locale);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (auto) setLang(locale);
  }, [locale, auto]);
  const bot = botOf(lang);
  const a = bot.app;
  const m = a.more;
  const rtl = dirOf(lang) === "rtl";
  const num = (s: string) => digits(s, lang);
  // Claude's words are in the language you wrote to it, which the app's own
  // language does not change
  const replies = [t.demo.seed.oldAnswer, t.modes.auto.quote, t.modes.ask.quote, t.modes.full.quote];

  const [stack, setStack] = useState<Screen[]>([{ k: "home" }]);
  const [dir, setDir] = useState(1);
  const screen = stack[stack.length - 1];
  const keyOf = (s: Screen) => (s.k === "session" || s.k === "artifact" || s.k === "access" ? `${s.k}:${s.id}` : s.k);
  const push = (s: Screen) => {
    // a page opened anew starts at its top; only going back restores
    delete scrolls.current[keyOf(s)];
    setDir(1);
    setStack((st) => [...st, s]);
  };
  const pop = () => {
    setDir(-1);
    setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  };

  const [tab, setTab] = useState<Tab>("sessions");
  const [sessions, setSessions] = useState<Sess[]>(LIVE);
  const [finished, setFinished] = useState(FINISHED);
  const [finOpen, setFinOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [chat, setChat] = useState<Record<string, number>>({});
  const [own, setOwn] = useState<Record<string, Record<string, number>>>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef(0);
  const say = (text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2100);
  };
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  // the tile that just arrived, which alone grows in
  const [fresh, setFresh] = useState<string | null>(null);
  // where each page was scrolled to, so back lands where the reader was
  const scrolls = useRef<Record<string, number>>({});
  const [checking, setChecking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [listOpen, setListOpen] = useState<"files" | "timeline" | null>(null);
  const [form, setForm] = useState({ name: "", dir: 3, model: 0, other: "", mode: 1 as 0 | 1 | 2, effort: 0, more: false });
  const [creating, setCreating] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<"no" | "sending" | "yes">("no");
  // the session page's in-place controls
  const [renaming, setRenaming] = useState<string | null>(null);
  const [modelSheet, setModelSheet] = useState(false);
  const [confirm, setConfirm] = useState<{ id: string; name: string; act: Action } | { id: string; name: string; to: Mode } | null>(null);
  // New sessions: the chat's defaults, and the question about the running ones
  const [ns, setNs] = useState({ model: 0, effort: 0 });
  const [offer, setOffer] = useState<{ what: "model" | "effort"; value: string; step: "offer" | "warn" | "applying" | "report" } | null>(null);
  // Artifacts
  const [arts, setArts] = useState<Artifact[]>(ARTIFACTS);
  // the ⋯ sheet, and whether it was opened on the artifact's own page,
  // which has its Open on claude.ai button already
  const [artMenu, setArtMenu] = useState<{ x: Artifact; onPage: boolean } | null>(null);
  const [del, setDel] = useState<{ x: Artifact; step: "checking" | "ask" | "deleting" } | null>(null);
  const [access, setAccess] = useState<Record<string, boolean[]>>({ trip: [true, false, false], roadmap: [true, true, false] });
  const [loadingArt, setLoadingArt] = useState(false);
  // what each card says it is shared with: who has access, counted
  const artList = arts.map((x) => ({ ...x, shared: (access[x.id] ?? []).filter(Boolean).length }));
  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const live = sessions.filter((s) => s.state !== "waiting");
  const waiting = sessions.filter((s) => s.state === "waiting");
  const working = sessions.filter((s) => s.state === "busy" || s.state === "tasks").length;
  const sep = comma(lang);
  const update = (id: string, patch: Partial<Sess>) => setSessions((ss) => ss.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  /* ---- the tab bar ---- */
  const tabBar = () => {
    const tabs: [Tab, string][] = [
      ["sessions", a.tabs.sessions],
      ["artifacts", m.tabs.artifacts],
      ["usage", m.tabs.usage],
      ["settings", a.tabs.settings],
    ];
    return (
      // it scrolls sideways when a language's words do not fit, as the real one does
      <div className="mx-4 overflow-x-auto rounded-[17px] bg-[#2b3846] p-1 [scrollbar-width:none]">
        <div className="flex min-w-max gap-0.5 sm:gap-1">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setTab(k);
                setOpen(null);
              }}
              className={`relative flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[13px] px-2 text-[13.5px] font-semibold sm:px-3 sm:text-[14px] transition-colors ${tab === k ? "text-white" : "text-fg-3 hover:text-fg-2"}`}
            >
              {tab === k && <motion.span layoutId="mini-tab" transition={{ duration: 0.3, ease: [0.22, 0.9, 0.24, 1] }} className="absolute inset-0 rounded-[13px] bg-[#19222d] shadow-[0_1px_3px_rgb(0_0_0/0.4)]" />}
              <span className="relative">{label}</span>
              {k === "sessions" && waiting.length > 0 && (
                <span className="relative grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#9a4a00] px-1 text-[11px] font-bold text-white">{num(String(waiting.length))}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  };

  /* ---- sessions ---- */
  const stateWord = (s: Sess) => (s.state === "tasks" ? m.state.tasks2 : s.state === "background" ? m.state.background : a.state[s.state]);
  const tile = (s: Sess) => {
    const lit = s.state === "busy" || s.state === "tasks";
    const pill = lit ? "bg-[#5a9fe0]/15 text-[#8fc4f0]" : "bg-white/[0.06] text-fg-3";
    return (
      <motion.button
        key={s.id}
        type="button"
        onClick={() => push({ k: "session", id: s.id })}
        // only a tile that just arrived grows in; the grid sliding back into
        // view after a session's page is not a new grid
        initial={s.id === fresh ? { opacity: 0, scale: 0.94 } : false}
        animate={{ opacity: 1, scale: 1 }}
        className={`rounded-2xl px-3 py-3 text-start transition-colors hover:brightness-110 ${
          lit ? "bg-[radial-gradient(circle_at_20%_10%,rgb(90_159_224/0.22),transparent_65%),#1b2a3d] ring-1 ring-[#5a9fe0]/30" : "bg-[#19222d]"
        }`}
      >
        <div className="flex items-start gap-2">
          <Ring pct={s.pct} on={lit} size={48} lang={lang} />
          <div className="ms-auto min-w-0 text-end">
            <span className={`inline-block rounded-full px-2 py-[3px] text-[11.5px] leading-tight ${pill}`}>{stateWord(s)}</span>
            <div className="mt-1 text-[11.5px] text-fg-4">{a.age[s.age]}</div>
          </div>
        </div>
        <div className="mt-2 truncate text-[15.5px] font-semibold text-white">{s.name}</div>
        <div className="truncate text-[13px] text-fg-3">{s.folder}</div>
        <div className="truncate text-[12.5px] text-fg-4">
          {shown(s.model)} · {num(s.cost)}
        </div>
      </motion.button>
    );
  };

  const beacon = (s: Sess) => (
    <div key={s.id} className="rounded-2xl border border-[#ffc774]/30 bg-[#ffc774]/[0.07] p-3">
      <div className="flex items-center gap-2.5">
        <Lamp light="need" size={30}>
          <Icon name="lock" size={13} />
        </Lamp>
        <button type="button" onClick={() => push({ k: "session", id: s.id })} className="min-w-0 flex-1 text-start">
          <span className="flex items-center gap-2">
            <b className="truncate text-[15px] font-semibold text-white">{s.name}</b>
            <span className="rounded-full bg-[#ffc774]/15 px-2 py-px text-[11px] font-medium text-[#ffc774]">{m.kind.permission}</span>
            <span className="ms-auto shrink-0 text-[11.5px] text-fg-4">{a.age[s.age]}</span>
          </span>
          <code dir="ltr" className="mt-0.5 block truncate text-start font-mono text-[12.5px] text-[#ffd99a]">
            Bash: make deploy
          </code>
        </button>
      </div>
      <div className="mt-2.5 flex gap-2">
        <button type="button" onClick={() => say(a.answerSent)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#ffc774] py-2 text-[13.5px] font-semibold text-[#2a1a00] transition hover:brightness-105">
          <Icon name="chat" size={15} />
          {a.answerInChat}
        </button>
        <button type="button" onClick={() => push({ k: "session", id: s.id })} aria-label={s.name} className="grid w-10 place-items-center rounded-xl bg-white/[0.06] text-fg-2 hover:bg-white/[0.1]">
          <Icon name="open" size={15} className="rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );

  const sessionsTab = () => (
    <div className="space-y-2.5 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[18.5px] font-semibold leading-snug tracking-[-0.02em] text-white">
            {waiting.length > 0 && (
              <>
                {a.pulse.need1}
                {sep}
              </>
            )}
            <span className="text-fg-2">{working >= 3 ? a.pulse.working3 : a.pulse.working2}</span>
            <span className="text-fg-3">
              {sep}
              {a.pulse.resting1}
              {sessions.some((s) => s.state === "background") && (
                <>
                  {sep}
                  {m.pulse.background1}
                </>
              )}
            </span>
          </div>
          <div className="mt-0.5 text-[13px] text-fg-3">
            {fill(a.pulse.spent, { cost: num("$4.67") })} · {a.pulse.finished12}
          </div>
        </div>
        <button
          type="button"
          onClick={() => push({ k: "new" })}
          aria-label={a.newSession}
          className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-2xl bg-[#5288c1] text-[24px] leading-none text-white transition hover:brightness-110 active:scale-95"
        >
          +
        </button>
      </div>
      {waiting.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2 px-1 text-[13px] font-semibold text-[#ffc774]">
            <span className="dot-pulse h-2 w-2 rounded-full bg-[#ffc774]" />
            {a.needsYou}
          </div>
          {waiting.map(beacon)}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2.5 pt-1">{live.map(tile)}</div>
      <button type="button" onClick={() => setFinOpen((v) => !v)} aria-expanded={finOpen} className="flex w-full items-center justify-between px-1 pt-1.5 text-[13.5px] text-fg-3">
        <span>{a.finished12}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden className={`transition-transform duration-200 ${finOpen ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <AnimatePresence initial={false}>
        {finOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#19222d]">
              {finished.map(([name, where]) => (
                <button key={name} type="button" onClick={() => push({ k: "session", id: `gone:${name}` })} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-white/[0.03]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10">
                    <Mark size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] text-fg-2">{name}</span>
                    <span className="block truncate text-[12.5px] text-fg-4">{where}</span>
                  </span>
                  <Chevron />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  /* ---- settings ---- */
  const modelOptions = (lead?: Option): Option[] => [...(lead ? [lead] : []), ...MODELS.map(([l, h]) => ({ label: l, help: h }))];
  const effortOptions = (): Option[] => [
    { label: m.effort.default },
    ...EFFORTS.map((e, i) => ({ label: e, help: i === 0 ? m.effort.faster : i === EFFORTS.length - 1 ? m.effort.smarter : undefined })),
  ];
  function settingsTab() {
    const langOpts: Option[] = [{ label: a.language.auto }, ...LANGUAGES.map((l) => ({ label: l.name }))];
    const langIndex = auto ? 0 : LANGUAGES.findIndex((l) => l.code === lang) + 1;
    return (
      <div className="space-y-3 p-4">
        <div className="rounded-2xl bg-[#19222d] px-4 py-3.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[16.5px] font-semibold text-white">{a.update.title}</span>
            <span className="text-[12.5px] text-fg-3">v{version}</span>
            <button
              type="button"
              disabled={checking}
              onClick={() => {
                setChecking(true);
                later(1300, () => {
                  setChecking(false);
                  say(a.update.upToDate);
                });
              }}
              className="ms-auto flex items-center gap-1.5 text-[13.5px] font-medium text-[#6ab3f3]"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className={checking ? "animate-spin" : ""}>
                <path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5M4 4v4h4M20 20v-4h-4" />
              </svg>
              {checking ? a.update.checking : a.update.check}
            </button>
          </div>
          <div className="mt-1.5 text-[14px] text-fg-2">{a.update.upToDate}</div>
        </div>
        <div>
          <div className="rounded-2xl bg-[#19222d]">
            <Group
              title={a.language.title}
              value={auto ? a.language.auto.split(/[(（]/)[0].trim() : bot.name}
              options={langOpts}
              chosen={langIndex}
              onPick={(i) => {
                if (i === 0) {
                  setAuto(true);
                  setLang(locale);
                } else {
                  setAuto(false);
                  setLang(LANGUAGES[i - 1].code);
                }
              }}
              open={open === "lang"}
              onToggle={() => setOpen(open === "lang" ? null : "lang")}
              first
              last
            />
          </div>
          <p className="mt-1.5 px-1 text-[12.5px] text-fg-4">{a.language.hint}</p>
        </div>
        <div>
          <SectionHead title={a.chatPrefs} note={a.prefsIntro} />
          <Groups groups={a.groups} values={chat} setValue={(f, i) => setChat((v) => ({ ...v, [f]: i }))} openKey={open} setOpen={setOpen} prefix="chat" />
        </div>
        <div>
          <SectionHead title={m.ns.title} note={m.ns.intro} />
          <div className="rounded-2xl bg-[#19222d]">
            <Group
              title={a.modelTitle}
              value={ns.model === 0 ? m.ns.defaultModel : MODELS[ns.model - 1][0]}
              options={modelOptions({ label: m.ns.defaultModel, help: a.new.defaultModelHelp })}
              chosen={ns.model}
              onPick={(i) => {
                setNs((v) => ({ ...v, model: i }));
                setOpen(null);
                if (i > 0) setOffer({ what: "model", value: MODELS[i - 1][0], step: "offer" });
                else say(a.saved);
              }}
              open={open === "ns:model"}
              onToggle={() => setOpen(open === "ns:model" ? null : "ns:model")}
              first
              last={false}
            />
            <Group
              title={m.effort.title}
              value={ns.effort === 0 ? m.effort.default : EFFORTS[ns.effort - 1]}
              options={effortOptions()}
              chosen={ns.effort}
              onPick={(i) => {
                setNs((v) => ({ ...v, effort: i }));
                setOpen(null);
                if (i > 0) setOffer({ what: "effort", value: EFFORTS[i - 1], step: "offer" });
                else say(a.saved);
              }}
              open={open === "ns:effort"}
              onToggle={() => setOpen(open === "ns:effort" ? null : "ns:effort")}
              first={false}
              last
            />
          </div>
        </div>
        <div>
          <SectionHead title={a.appearance} note={a.appearanceIntro} />
          <Groups groups={a.looks} values={chat} setValue={(f, i) => setChat((v) => ({ ...v, [f]: i }))} openKey={open} setOpen={setOpen} prefix="look" />
        </div>
        <div className="rounded-2xl bg-[#19222d] p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#243142] text-[#6ab3f3]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8v.2" />
              </svg>
            </span>
            <span className="text-[16px] font-semibold text-white">{a.report.btn}</span>
          </div>
          <p className="mt-2 text-[13px] leading-snug text-fg-3">{a.report.card}</p>
          <button type="button" onClick={() => push({ k: "report" })} className="mt-3 w-full rounded-xl bg-[#5288c1] py-2.5 text-[14.5px] font-semibold text-white transition hover:brightness-110">
            {a.report.btn}
          </button>
        </div>
      </div>
    );
  }

  const homeView = () => (
    <div className="pb-6">
      <Identity version={version} a={a} />
      {tabBar()}
      {tab === "sessions" ? (
        sessionsTab()
      ) : tab === "artifacts" ? (
        <ArtifactsTab
          m={m}
          a={a}
          t={t}
          list={artList}
          onOpen={(x) => {
            // a Doc or a Sheet too: its page says where it opens
            setLoadingArt(true);
            later(900, () => setLoadingArt(false));
            push({ k: "artifact", id: x.id });
          }}
          onMore={(x) => setArtMenu({ x, onPage: false })}
          onShare={() => push({ k: "share" })}
        />
      ) : tab === "usage" ? (
        <UsageTab u={m.usage} lang={lang} />
      ) : (
        settingsTab()
      )}
    </div>
  );

  /* ---- a session's page ---- */
  function sessionView(id: string) {
    const gone = id.startsWith("gone:");
    const s: Sess =
      sessions.find((x) => x.id === id) ??
      ({ id, name: id.slice(5), folder: finished.find(([n]) => n === id.slice(5))?.[1] ?? "api", pct: 0, model: "Sonnet", cost: "$0.31", state: "gone", mode: "auto", effort: 0, age: "d2", reply: 0 } satisfies Sess);
    const prefs = own[s.id] ?? {};
    const off = s.state === "gone" || s.state === "background";
    const line =
      s.state === "busy"
        ? fill(a.line.working, { clock: a.clock.a })
        : s.state === "tasks"
          ? m.line.tasks2
          : s.state === "waiting"
            ? a.line.needs
            : s.state === "idle"
              ? fill(a.line.resting, { age: a.age[s.age] })
              : s.state === "background"
                ? m.line.background
                : a.line.finished;
    const quick: Action | null = s.state === "background" ? "bringback" : s.state === "busy" || s.state === "tasks" || s.state === "waiting" ? "stop" : s.state === "gone" ? "resume" : null;
    const label = (k: Action) => (k === "clear" || k === "clearqueue" || k === "bringback" ? m.action[k] : a.action[k]);
    const run = (k: Action) => {
      setMenu(false);
      if (k === "stop") {
        update(s.id, { state: "idle", age: "s2" });
        say(a.done.stop);
      } else if (k === "bringback") {
        update(s.id, { state: "idle", age: "s2" });
        say(m.done.bringback);
      } else if (k === "clear") {
        update(s.id, { pct: 0 });
        say(m.done.clear);
      } else if (k === "clearqueue") say(m.done.clearqueue);
      else if (k === "compact") {
        update(s.id, { pct: Math.min(s.pct, 6) });
        say(a.done.compact);
      } else if (k === "restart") say(a.done.restart);
      else if (k === "kill") {
        setSessions((ss) => ss.filter((x) => x.id !== s.id));
        say(a.done.kill);
        pop();
      } else if (k === "delete") {
        setFinished((fs) => fs.filter(([n]) => n !== s.name));
        say(a.done.delete);
        pop();
      } else if (k === "resume") {
        setFinished((fs) => fs.filter(([n]) => n !== s.name));
        const back: Sess = { ...s, id: s.name, state: "busy", age: "s2", pct: 4 };
        setSessions((ss) => [...ss, back]);
        setFresh(back.id);
        say(a.done.resume);
        pop();
      }
    };
    const ask = (k: Action) => (CONFIRMED.includes(k) ? (setMenu(false), setConfirm({ id: s.id, name: s.name, act: k })) : run(k));
    const [above, below] = MENU[s.state];
    const effortLevel = s.effort === 0 ? m.effort.default : EFFORTS[s.effort - 1];
    const running = s.state === "busy" || s.state === "tasks";
    // why the Settings card is greyed out, under it, as the server says it
    const why = s.state === "gone" ? m.detail.notLive : s.state === "background" ? fill(m.detail.parked, { session: s.name }) : null;
    const modes: Mode[] = ["ask", "auto", "full"];

    return (
      <div className="space-y-3 pb-6">
        <Identity version={version} a={a} />
        {/* the header: the lamp, the name with its ✎, the state and the one tap */}
        <div className="relative px-4">
          <div className="flex items-center gap-3">
            <Lamp light={LIGHT[s.state]} />
            {renaming === s.id ? (
              <form
                className="flex min-w-0 flex-1 items-center gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = new FormData(e.currentTarget).get("name");
                  const name = typeof v === "string" ? v.trim() : "";
                  setRenaming(null);
                  if (name && name !== s.name) {
                    update(s.id, { name });
                    say(m.done.rename);
                  }
                }}
              >
                <input
                  name="name"
                  defaultValue={s.name}
                  autoFocus
                  dir="ltr"
                  maxLength={NAME_MAX}
                  onChange={(e) => (e.currentTarget.value = e.currentTarget.value.replace(/[^A-Za-z0-9_-]/g, ""))}
                  className="min-w-0 flex-1 rounded-lg border border-[#6ab3f3]/60 bg-[#141c25] px-2.5 py-1.5 text-[17px] font-semibold text-white outline-none"
                />
                <button type="submit" aria-label="✓" className="grid h-8 w-8 place-items-center rounded-full bg-[#5288c1] text-white">
                  ✓
                </button>
                <button type="button" aria-label="✕" onClick={() => setRenaming(null)} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.08] text-fg-2">
                  ✕
                </button>
              </form>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span dir="ltr" className="truncate text-[21px] font-semibold text-white">
                  {s.name}
                </span>
                {!gone && (
                  <button type="button" onClick={() => setRenaming(s.id)} aria-label={a.action.rename} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-fg-3 hover:bg-white/[0.06] hover:text-white">
                    <Icon name="pencil" size={15} />
                  </button>
                )}
              </div>
            )}
            <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label="⋮" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#19222d] text-fg-2 transition-colors hover:text-white">
              <svg width="4" height="16" viewBox="0 0 4 16" fill="currentColor" aria-hidden>
                <circle cx="2" cy="2" r="1.7" />
                <circle cx="2" cy="8" r="1.7" />
                <circle cx="2" cy="14" r="1.7" />
              </svg>
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-[3px] text-[12px] ${s.state === "busy" || s.state === "tasks" ? "bg-[#5a9fe0]/15 text-[#8fc4f0]" : s.state === "waiting" ? "bg-[#ffc774]/15 text-[#ffc774]" : "bg-white/[0.06] text-fg-3"}`}>
              {stateWord(s)}
            </span>
            <span className="min-w-0 text-[13.5px] text-fg-3">{line}</span>
            {quick && (
              <button type="button" onClick={() => run(quick)} className="ms-auto flex items-center gap-1.5 rounded-full bg-[#2b3846] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#34445a]">
                <Icon name={ACTION_ICON[quick]} size={14} />
                {label(quick)}
              </button>
            )}
          </div>
          <AnimatePresence>
            {menu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute end-4 top-[46px] z-20 w-56 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-[#202b38] py-1 shadow-[0_20px_50px_-10px_rgb(0_0_0/0.8)] rtl:origin-top-left"
              >
                {[above, below].map((list, li) => (
                  <div key={li} className={li ? "mt-1 border-t border-white/[0.08] pt-1" : ""}>
                    {list.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => ask(k)}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-[14.5px] transition-colors hover:bg-white/[0.05] ${CONFIRMED.includes(k) ? "text-[#f08a83]" : "text-white"}`}
                      >
                        <Icon name={ACTION_ICON[k]} size={16} className="opacity-80" />
                        {label(k)}
                      </button>
                    ))}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {s.state === "waiting" && <div className="px-4">{beacon(s)}</div>}

        {/* the last tool calls as beads, on any session that made some; a
            working one adds its clock, and the running call its own */}
        {!gone && (
          <div className="px-4">
            <button type="button" onClick={() => setListOpen("timeline")} className="w-full rounded-2xl bg-[#19222d] px-4 py-3 text-start">
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] font-medium text-fg-3">{m.activity.recent}</span>
                {s.state === "busy" && <span className="rounded-full bg-white/[0.06] px-2 py-px text-[12px] tabular-nums text-fg-2">{a.clock.a}</span>}
                <span className="ms-auto flex gap-1" aria-hidden>
                  {(running ? [1, 1, 1, 1, 0, 1, 1, 2] : [1, 1, 1, 0, 1, 1, 1, 1]).map((b, i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ${b === 2 ? "bg-[#5a9fe0] shadow-[0_0_8px_#5a9fe0]" : b ? "bg-[#4fd693]/80" : "bg-[#f08a83]"}`} />
                  ))}
                </span>
              </div>
              <div dir="ltr" className="mt-1.5 truncate text-start font-mono text-[12.5px] text-[#c9d6e3]">
                {running ? fill(m.activity.running, { tool: "Bash: pnpm test e2e/login", clock: a.clock.c }) : TOOLS[0][0]}
              </div>
            </button>
          </div>
        )}

        <div className="px-4">
          <div className="px-1 pb-1.5 text-[13.5px] font-medium text-fg-3">{a.detail.latestReply}</div>
          <div className="rounded-2xl bg-[#19222d] px-4 py-3">
            <div className="flex gap-3">
              <span className="w-[3px] shrink-0 rounded-full bg-[#5288c1]" />
              <p dir="auto" className="min-w-0 text-[14px] leading-snug text-[#e6edf5]">
                {replies[s.reply]}
              </p>
            </div>
          </div>
        </div>

        {/* Settings: what can change here, in the accent; since 1.9.0 */}
        <div className="px-4">
          <div className="px-1 pb-1.5 text-[13.5px] font-medium text-fg-3">{m.detail.settings}</div>
          <div className={`overflow-hidden rounded-2xl bg-[#19222d] ${off ? "pointer-events-none opacity-50" : ""}`}>
            <button type="button" onClick={() => setModelSheet(true)} className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-white/[0.03]">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#5a9fe0]/15 text-[#8fc4f0]">
                <Icon name="spark" size={16} />
              </span>
              <span className="min-w-0 flex-1 text-[15px] text-white">{a.modelTitle}</span>
              <span className="truncate text-[14px] font-medium" style={{ color: ACCENT }}>
                {shown(s.model)}
              </span>
              <Chevron />
            </button>
            <div className="border-t border-white/[0.06] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#5a9fe0]/15 text-[#8fc4f0]">
                  <Icon name="gauge" size={16} />
                </span>
                <span className="min-w-0 flex-1 text-[15px] text-white">{m.effort.title}</span>
                <span className="text-[14px] font-medium" style={{ color: ACCENT }}>
                  {effortLevel}
                </span>
              </div>
              {/* six stops on a track, filled up to the one chosen */}
              <div className="relative mx-2 mt-4 h-[22px]">
                <span className="absolute inset-x-0 top-[9px] h-1 rounded-full bg-white/10" />
                <span className="absolute start-0 top-[9px] h-1 rounded-full bg-[#5a9fe0] transition-all duration-300" style={{ width: `${(s.effort / 5) * 100}%` }} />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={i === 0 ? m.effort.default : EFFORTS[i - 1]}
                    onClick={() => {
                      if (i === s.effort) return;
                      update(s.id, { effort: i });
                      say(fill(m.effort.now, { session: s.name, level: i === 0 ? m.effort.default : EFFORTS[i - 1] }));
                    }}
                    className="absolute top-0 grid h-[22px] w-[22px] -translate-x-1/2 place-items-center rtl:translate-x-1/2"
                    style={{ insetInlineStart: `${(i / 5) * 100}%` }}
                  >
                    <span className={`rounded-full transition-all ${i === s.effort ? "h-[22px] w-[22px] border-[3px] border-[#5a9fe0] bg-[#19222d]" : i < s.effort ? "h-3 w-3 bg-[#5a9fe0]" : "h-3 w-3 bg-[#3a4757]"}`} />
                  </button>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[11.5px] text-fg-4">
                <span>{m.effort.faster}</span>
                <span>{m.effort.smarter}</span>
              </div>
            </div>
            <div className="border-t border-white/[0.06] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#5a9fe0]/15 text-[#8fc4f0]">
                  <Icon name="shield" size={16} />
                </span>
                <span className="text-[15px] text-white">{a.new.modeTitle}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#2b3846] p-1">
                {modes.map((md) => (
                  <button
                    key={md}
                    type="button"
                    onClick={() => {
                      if (md === s.mode) return;
                      if (md === "full" || s.mode === "full") return setConfirm({ id: s.id, name: s.name, to: md });
                      update(s.id, { mode: md });
                      say(m.done.modeSent);
                    }}
                    className={`rounded-lg py-1.5 text-[13px] font-medium transition-colors ${md === s.mode ? (md === "full" ? "bg-[#ffc774]/20 text-[#ffc774]" : "bg-[#19222d] text-white shadow") : "text-fg-3 hover:text-fg-2"}`}
                  >
                    {md === "full" ? `🔒 ${a.new.modes[md]}` : a.new.modes[md]}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12.5px] leading-snug" style={{ color: s.mode === "full" ? AMBER : undefined }}>
                <span className={s.mode === "full" ? "" : "text-fg-4"}>{a.new.modeHelp[s.mode]}</span>
              </p>
            </div>
          </div>
          {off && why && <p className="mt-1.5 px-1 text-[12.5px] leading-snug text-fg-3">{why}</p>}
        </div>

        <div className="px-4">
          <div className="px-1 pb-1.5 text-[13.5px] font-medium text-fg-3">{m.detail.info}</div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#19222d]">
            <div className="grid grid-cols-2">
              <div className="px-3.5 py-2.5">
                <div className="text-[12px] text-fg-4">{a.fact.context}</div>
                <div className="mt-0.5 text-[14.5px] font-medium text-white">{`${num(String(s.pct))}${percent(lang)}`}</div>
                <Bar pct={s.pct} className="mt-1.5" />
              </div>
              <div className="border-s border-white/[0.06] px-3.5 py-2.5">
                <div className="text-[12px] text-fg-4">{a.fact.cost}</div>
                <div className="mt-0.5 text-[14.5px] font-medium text-white">{num(s.cost)}</div>
              </div>
            </div>
            {/* a resting session's state line already says when */}
            {s.state !== "idle" && (
              <div className="border-t border-white/[0.06] px-3.5 py-2.5">
                <div className="text-[12px] text-fg-4">{a.fact.lastActive}</div>
                <div className="mt-0.5 text-[14.5px] font-medium text-white">{a.age[s.age]}</div>
              </div>
            )}
            <div className="border-t border-white/[0.06] px-3.5 py-2.5">
              <div className="text-[12px] text-fg-4">{a.fact.cwd}</div>
              <div dir="ltr" className="mt-0.5 truncate text-start font-mono text-[13px] text-white">
                ~/work/{s.folder}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4">
          <div className="rounded-2xl bg-[#19222d]">
            {(["files", "timeline"] as const).map((k, i) => {
              const empty = gone || (k === "files" && s.state === "idle");
              const title = k === "files" ? (empty ? a.changedNone : a.changed3) : empty ? a.timelineEmpty : a.timeline5;
              const isOpen = listOpen === k && !empty;
              return (
                <div key={k} className={i ? "border-t border-white/[0.06]" : ""}>
                  <button
                    type="button"
                    disabled={empty}
                    onClick={() => setListOpen(isOpen ? null : k)}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-start ${empty ? "text-fg-4" : "text-white hover:bg-white/[0.03]"}`}
                  >
                    <span className="min-w-0 flex-1 text-[15px]">{title}</span>
                    {!empty && <Chevron open={isOpen} />}
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                        <div className="space-y-1 border-t border-white/[0.06] px-4 py-2.5" dir="ltr">
                          {k === "files"
                            ? FILES.map(([f, c, n]) => (
                                <div key={f} className="flex items-center gap-2 py-1 font-mono text-[12.5px]">
                                  <span className="min-w-0 flex-1 truncate text-[#c9d6e3]">{f}</span>
                                  <span className={`rounded px-1.5 py-px font-sans text-[11px] ${c === "added" ? "bg-[#4fd693]/15 text-[#7fe0ad]" : "bg-[#5a9fe0]/15 text-[#8fc4f0]"}`} dir={rtl ? "rtl" : "ltr"}>
                                    {a.change[c]}
                                  </span>
                                  <span className="text-fg-4">{n}</span>
                                </div>
                              ))
                            : TOOLS.map(([tool, age], j) => (
                                <div key={j} className="flex items-center gap-2 py-1 text-[12.5px]">
                                  <span className="min-w-0 flex-1 truncate font-mono text-[#c9d6e3]">{tool}</span>
                                  <span className="shrink-0 text-fg-4" dir={rtl ? "rtl" : "ltr"}>
                                    {a.age[age]}
                                  </span>
                                </div>
                              ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {!gone && (
          <div className="px-4">
            <SectionHead title={a.detail.sessionSettings} />
            <Groups
              groups={a.groups}
              values={{ ...chat, ...prefs }}
              setValue={(f, i) => {
                setOwn((o) => ({ ...o, [s.id]: { ...(o[s.id] ?? {}), [f]: i } }));
                say(a.saved);
              }}
              openKey={open}
              setOpen={setOpen}
              prefix="own"
            />
            <button
              type="button"
              onClick={() => {
                setOwn((o) => ({ ...o, [s.id]: {} }));
                say(a.resetDone);
              }}
              className="mt-2.5 px-1 text-[14px] font-medium text-[#f08a83]"
            >
              {a.resetDefaults}
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ---- a new session ---- */
  const MODE_KEYS: Mode[] = ["ask", "auto", "full"];
  function newView() {
    const mode = MODE_KEYS[form.mode];
    const otherOn = form.model === MODELS.length + 1;
    const modelLabel = form.model === 0 ? a.new.cliModel : otherOn ? form.other || "…" : MODELS[form.model - 1][0];
    const where = DIRS[form.dir][1];
    const summary = form.name.trim()
      ? fill(a.new.summaryNamed[mode], { name: form.name.trim(), where, model: modelLabel })
      : fill(a.new.summary[mode], { where, model: modelLabel });
    const ready = !otherOn || form.other.trim().length > 0;
    const chip = (label: string, on: boolean, onClick: () => void, icon: React.ReactNode) => (
      <button
        key={label}
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[14.5px] font-medium transition-colors ${on ? "border-[#6ab3f3] bg-[#1f2c3b] text-white" : "border-white/[0.06] bg-[#19222d] text-white hover:border-white/20"}`}
      >
        <span className={on ? "text-[#6ab3f3]" : "text-fg-3"}>{icon}</span>
        {label}
      </button>
    );
    return (
      <div>
        <Identity version={version} a={a} />
        <div className="px-4">
          <h3 className="text-[21px] font-semibold text-white">{a.new.title}</h3>
          <p className="mt-0.5 text-[13.5px] text-fg-3">{a.new.sub}</p>
          <div className="mt-5">
            <Step n={num("1")} title={a.new.name}>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, NAME_MAX) }))}
                placeholder="frontend"
                dir="ltr"
                className="w-full rounded-xl border border-white/[0.06] bg-[#19222d] px-4 py-3 text-[15px] text-white outline-none placeholder:text-fg-4 focus:border-[#6ab3f3]"
              />
            </Step>
            <Step n={num("2")} title={a.new.where}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="me-1 text-[13px] font-medium text-fg-4">{a.new.recent}</span>
                {DIRS.map(([d], i) => chip(d, form.dir === i, () => setForm((f) => ({ ...f, dir: i })), <Icon name="folder" size={15} />))}
              </div>
              <div className="mt-3 rounded-2xl bg-[#19222d]">
                <Group
                  title={a.new.cwdTitle}
                  value={DIRS[form.dir][0]}
                  options={[...DIRS.map(([d, p], i) => ({ label: d, help: p, tag: i === 3 ? a.defaultTag : undefined })), { label: a.new.newFolder, help: a.new.newFolderHelp, dashed: true }]}
                  chosen={form.dir}
                  onPick={(i) => i < DIRS.length && setForm((f) => ({ ...f, dir: i }))}
                  open={open === "cwd"}
                  onToggle={() => setOpen(open === "cwd" ? null : "cwd")}
                  first
                  last
                />
              </div>
            </Step>
            <Step n={num("3")} title={a.modelTitle} last>
              <div className="flex flex-wrap items-center gap-2">
                <span className="me-1 text-[13px] font-medium text-fg-4">{a.new.suggested}</span>
                {MODELS.map(([l], i) => chip(l, form.model === i + 1, () => setForm((f) => ({ ...f, model: i + 1 })), <Icon name="spark" size={15} />))}
              </div>
              <div className="mt-3 rounded-2xl bg-[#19222d]">
                <Group
                  title={a.modelTitle}
                  value={form.model === 0 ? a.new.default : otherOn ? a.new.otherModel : MODELS[form.model - 1][0]}
                  options={[{ label: a.new.default, help: a.new.defaultModelHelp }, ...modelOptions(), { label: a.new.otherModel, help: a.new.otherModelHelp, dashed: true }]}
                  chosen={form.model}
                  onPick={(i) => setForm((f) => ({ ...f, model: i }))}
                  open={open === "nmodel"}
                  onToggle={() => setOpen(open === "nmodel" ? null : "nmodel")}
                  first
                  last
                >
                  {otherOn && (
                    <div className="px-4 pb-3 pt-1">
                      <div className="mb-1.5 text-[12.5px] font-medium text-fg-3">{a.new.modelName}</div>
                      <input
                        value={form.other}
                        onChange={(e) => setForm((f) => ({ ...f, other: e.target.value.replace(/[^A-Za-z0-9.\-[\]]/g, "").slice(0, 40) }))}
                        placeholder="claude-opus-5"
                        dir="ltr"
                        className="w-full rounded-xl border border-[#6ab3f3]/60 bg-[#141c25] px-3.5 py-2.5 font-mono text-[14px] text-white outline-none placeholder:text-fg-4"
                      />
                      {!form.other && <div className="mt-1.5 text-[12.5px] text-fg-4">{a.new.modelNeeded}</div>}
                    </div>
                  )}
                </Group>
              </div>
            </Step>
          </div>
          <button type="button" onClick={() => setForm((f) => ({ ...f, more: !f.more }))} aria-expanded={form.more} className="flex items-center gap-3 text-[16px] text-fg-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#19222d] text-[18px] leading-none text-fg-3">+</span>
            {a.new.more}
            <Chevron open={form.more} />
          </button>
          <AnimatePresence initial={false}>
            {form.more && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                <div className="space-y-3 pt-4">
                  <div className="rounded-2xl bg-[#19222d]">
                    <Group
                      title={a.new.modeTitle}
                      value={a.new.modes[mode]}
                      options={MODE_KEYS.map((k) => ({ label: a.new.modes[k], help: a.new.modeHelp[k] }))}
                      chosen={form.mode}
                      onPick={(i) => setForm((f) => ({ ...f, mode: i === 0 ? 0 : i === 1 ? 1 : 2 }))}
                      open={open === "nmode"}
                      onToggle={() => setOpen(open === "nmode" ? null : "nmode")}
                      first
                      last={false}
                    />
                    <Group
                      title={m.effort.title}
                      value={form.effort === 0 ? m.effort.default : EFFORTS[form.effort - 1]}
                      options={effortOptions()}
                      chosen={form.effort}
                      onPick={(i) => setForm((f) => ({ ...f, effort: i }))}
                      open={open === "neffort"}
                      onToggle={() => setOpen(open === "neffort" ? null : "neffort")}
                      first={false}
                      last
                    />
                  </div>
                  <Groups groups={a.groups} values={chat} setValue={(f, i) => setChat((v) => ({ ...v, [f]: i }))} openKey={open} setOpen={setOpen} prefix="new" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-[#19222d] px-4 py-3 text-[13.5px] leading-snug text-fg-3">{summary}</div>
        </div>
        <div className="sticky bottom-0 z-10 mt-6 bg-[#17212b] px-3 pb-3 pt-2.5">
          <button
            type="button"
            disabled={!ready || creating}
            onClick={() => {
              setCreating(true);
              later(900, () => {
                const id = form.name.trim() || "frontend";
                setFresh(id);
                setSessions((ss) => [
                  ...ss.filter((x) => x.id !== id),
                  {
                    id,
                    name: id,
                    folder: DIRS[form.dir][0],
                    pct: 0,
                    model: form.model === 0 ? "Sonnet" : otherOn ? form.other : MODELS[form.model - 1][0],
                    cost: "$0.00",
                    state: "busy",
                    mode,
                    effort: form.effort,
                    age: "s2",
                    reply: 0,
                  },
                ]);
                setCreating(false);
                setForm({ name: "", dir: 3, model: 0, other: "", mode: 1, effort: 0, more: false });
                setOpen(null);
                setTab("sessions");
                pop();
                say(a.new.created);
              });
            }}
            className="w-full rounded-xl bg-[#5288c1] py-3 text-[15px] font-semibold text-white transition enabled:hover:brightness-110 disabled:opacity-50"
          >
            {creating ? a.new.creating : a.new.start}
          </button>
        </div>
      </div>
    );
  }

  /* ---- a problem report ---- */
  function reportView() {
    if (sent === "yes")
      return (
        <div className="px-6 pb-10 pt-10 text-center">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 18 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#4fd693]/15 text-[#7fe0ad]">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m5 13 4 4L19 7" />
            </svg>
          </motion.span>
          <div className="mt-4 text-[20px] font-semibold text-white">{a.report.sent}</div>
          <p className="mx-auto mt-2 max-w-[300px] text-[13.5px] leading-snug text-fg-3">{a.report.thanks}</p>
          <code dir="ltr" className="mt-3 inline-block rounded-lg bg-[#19222d] px-3 py-1.5 font-mono text-[14px] text-white">
            AP-7Q2K-91XD
          </code>
        </div>
      );
    return (
      <div>
        <Identity version={version} a={a} />
        <div className="space-y-4 px-4">
          <div>
            <h3 className="text-[21px] font-semibold text-white">{a.report.title}</h3>
            <p className="mt-1 text-[13.5px] leading-snug text-fg-3">{a.report.privacy}</p>
          </div>
          <div>
            <div className="px-1 pb-1.5 text-[13px] font-medium text-fg-3">{a.report.noteLabel}</div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 500))}
              placeholder={a.report.notePlaceholder}
              rows={3}
              dir="auto"
              className="w-full resize-none rounded-2xl border border-white/[0.06] bg-[#19222d] px-4 py-3 text-[14.5px] text-white outline-none placeholder:text-fg-4 focus:border-[#6ab3f3]"
            />
            <div className="flex justify-between px-1 text-[12px] text-fg-4">
              <span>{a.report.asWritten}</span>
              <span>{num(`${note.length} / 500`)}</span>
            </div>
          </div>
          <div>
            <div className="px-1 pb-1.5 text-[13px] font-medium text-fg-3">{a.report.whatSent}</div>
            <Facts
              cells={[
                { k: "aipager", v: <bdi dir="ltr">{`${version} (pipx)`}</bdi> },
                { k: "Claude Code", v: <bdi dir="ltr">2.1.330</bdi> },
                { k: a.report.system, v: <bdi dir="ltr">Ubuntu 24.04</bdi> },
                { k: "Python", v: <bdi dir="ltr">3.12.3</bdi> },
                { k: a.report.setup, v: <span className="whitespace-normal">{a.report.setupLine}</span>, wide: true },
              ]}
            />
          </div>
          <div>
            <div className="px-1 pb-1.5 text-[13px] font-medium text-fg-3">{a.report.errors}</div>
            <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#19222d]">
              {[
                [a.report.err1, a.report.err1Sub],
                [a.report.err2, a.report.err2Sub],
              ].map(([h, sub]) => (
                <div key={h} className="px-4 py-2.5">
                  <div className="text-[14px] text-white">{h}</div>
                  <div className="text-[12.5px] text-fg-4">{sub}</div>
                </div>
              ))}
            </div>
          </div>
          <p className="px-1 text-[12.5px] leading-snug text-fg-4">{a.report.foot}</p>
        </div>
        <div className="sticky bottom-0 z-10 mt-6 bg-[#17212b] px-3 pb-3 pt-2.5">
          <button
            type="button"
            disabled={sent === "sending"}
            onClick={() => {
              setSent("sending");
              later(1100, () => setSent("yes"));
            }}
            className="w-full rounded-xl bg-[#5288c1] py-3 text-[15px] font-semibold text-white transition enabled:hover:brightness-110 disabled:opacity-70"
          >
            {sent === "sending" ? a.report.sending : a.report.send}
          </button>
        </div>
      </div>
    );
  }

  /* ---- an artifact, and who can see it ---- */
  const artOf = (id: string) => arts.find((x) => x.id === id) ?? ARTIFACTS[0];
  const titleOf = (x: Artifact) => t.app.artifacts.titles[x.title];
  const sharedLine = (n: number) => (n === 0 ? m.artifacts.onlyYou : m.artifacts.sharedWith[Math.min(n, m.artifacts.sharedWith.length) - 1]);

  // a page the reader has left is fresh when they come back to it
  useEffect(() => {
    if (screen.k !== "report") {
      setSent("no");
      setNote("");
    }
    if (screen.k !== "session") {
      setMenu(false);
      setListOpen(null);
      setRenaming(null);
    }
  }, [screen.k]);

  const body =
    screen.k === "home" ? (
      homeView()
    ) : screen.k === "session" ? (
      sessionView(screen.id)
    ) : screen.k === "new" ? (
      newView()
    ) : screen.k === "report" ? (
      reportView()
    ) : screen.k === "artifact" ? (
      <ArtifactPage x={artOf(screen.id)} m={m} t={t} loading={loadingArt} onSite={() => say(m.artifacts.openSite)} onMore={() => setArtMenu({ x: artOf(screen.id), onPage: true })} />
    ) : screen.k === "share" ? (
      <SharePage
        m={m}
        t={t}
        list={artList}
        access={access}
        sep={sep}
        onShare={(ids, people) =>
          setAccess((v) => {
            const next = { ...v };
            for (const id of ids) {
              const now = [...(next[id] ?? PEOPLE.map(() => false))];
              for (const p of people) now[p] = true;
              next[id] = now;
            }
            return next;
          })
        }
        onRemove={(p, ids) =>
          setAccess((v) => {
            const next = { ...v };
            for (const id of ids) {
              const now = [...(next[id] ?? PEOPLE.map(() => false))];
              now[p] = false;
              next[id] = now;
            }
            return next;
          })
        }
      />
    ) : (
      <AccessPage
        x={artOf(screen.id)}
        m={m}
        t={t}
        sep={sep}
        on={access[screen.id] ?? PEOPLE.map(() => false)}
        onFlip={(i) => {
          const id = screen.id;
          setAccess((v) => {
            const now = [...(v[id] ?? PEOPLE.map(() => false))];
            now[i] = !now[i];
            return { ...v, [id]: now };
          });
          say(a.saved);
        }}
      />
    );
  const key = keyOf(screen);
  const away = rtl ? -1 : 1;

  return (
    <div dir={rtl ? "rtl" : "ltr"} lang={lang} className="mx-auto flex h-[680px] w-full max-w-[420px] flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#212d3b] shadow-[0_40px_100px_-40px_rgb(0_0_0/0.9)]">
      {/* Telegram's own bar over the app */}
      <div className="relative z-20 flex h-[52px] shrink-0 items-center gap-3 bg-[#212d3b] px-3">
        <AnimatePresence initial={false}>
          {stack.length > 1 && (
            <motion.button
              initial={{ opacity: 0, x: -8 * away }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 * away }}
              type="button"
              onClick={pop}
              aria-label="Back"
              className="grid h-9 w-9 place-items-center rounded-full text-fg-2 hover:bg-white/[0.06]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="rtl:-scale-x-100">
                <path d="M19 12H5m6-6-6 6 6 6" />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>
        <span className={`text-[19px] font-semibold tracking-[-0.02em] text-white ${stack.length > 1 ? "" : "ps-2"}`}>aipager</span>
        <span className="ms-auto text-[18px] leading-none text-fg-3">⋮</span>
        <button
          type="button"
          onClick={() => {
            setDir(-1);
            setStack([{ k: "home" }]);
          }}
          aria-label="Close"
          className="grid h-9 w-9 place-items-center rounded-full text-[17px] leading-none text-fg-3 hover:bg-white/[0.06]"
        >
          ✕
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Telegram's stack: going in, the new page slides over the old one,
            which drifts a little the other way; going back, the top page
            slides all the way off and the one under it drifts back home. */}
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={key}
            custom={dir}
            variants={{
              enter: (d: number) => (d > 0 ? { x: `${100 * away}%`, zIndex: 2 } : { x: `${-28 * away}%`, zIndex: 1 }),
              center: (d: number) => ({ x: "0%", zIndex: d > 0 ? 2 : 1 }),
              leave: (d: number) => (d > 0 ? { x: `${-28 * away}%`, zIndex: 1 } : { x: `${100 * away}%`, zIndex: 2 }),
            }}
            initial="enter"
            animate="center"
            exit="leave"
            transition={{ duration: 0.36, ease: [0.22, 0.9, 0.24, 1] }}
            // each page comes back where the reader left it
            ref={(el: HTMLDivElement | null) => {
              if (el && scrolls.current[key] !== undefined && el.dataset.restored !== "1") {
                el.scrollTop = scrolls.current[key];
                el.dataset.restored = "1";
              }
            }}
            onScroll={(e: React.UIEvent<HTMLDivElement>) => {
              scrolls.current[key] = e.currentTarget.scrollTop;
            }}
            // no overscroll-contain: at either end a swipe carries on to the
            // page, or on a phone, where the app fills the screen, the reader
            // would be stuck inside it
            className={`absolute inset-0 bg-[#212d3b] shadow-[0_0_32px_rgb(0_0_0/0.55)] will-change-transform [backface-visibility:hidden] [scrollbar-width:thin] ${screen.k === "artifact" ? "overflow-hidden" : "overflow-y-auto"}`}
          >
            {body}
          </motion.div>
        </AnimatePresence>

        {/* the model sheet: a switch that costs tokens says so first */}
        {screen.k === "session" && (
          <Sheet open={modelSheet} onClose={() => setModelSheet(false)} title={fill(m.model.sheet, { session: sessions.find((x) => x.id === screen.id)?.name ?? "" })}>
            <div className="px-4 pb-2">
              <Warn title={m.warn.title} body={m.model.warnBody} cheaper={m.model.warnCheaper} />
            </div>
            <Options
              options={modelOptions()}
              chosen={MODELS.findIndex(([l]) => l === sessions.find((x) => x.id === screen.id)?.model)}
              onPick={(i) => {
                update(screen.id, { model: MODELS[i][0] });
                setModelSheet(false);
                say(fill(m.model.now, { model: shown(MODELS[i][0]) }));
              }}
            />
          </Sheet>
        )}

        {/* an artifact's ⋯, the owner's own: Give access for one that opens
            here, Open on claude.ai unless its page is open, and Delete */}
        <Sheet open={artMenu !== null} onClose={() => setArtMenu(null)} title={artMenu ? titleOf(artMenu.x) : ""}>
          {artMenu && (
            <div className="px-3 pb-1">
              {!outside(artMenu.x.kind) && (
                <button
                  type="button"
                  onClick={() => {
                    const x = artMenu.x;
                    setArtMenu(null);
                    push({ k: "access", id: x.id });
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-start hover:bg-white/[0.04]"
                >
                  <Icon name="people" size={18} className="text-fg-2" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] text-white">{m.artifacts.giveAccess}</span>
                    <span className="block text-[12.5px] text-fg-4">{sharedLine(artList.find((y) => y.id === artMenu.x.id)?.shared ?? 0)}</span>
                  </span>
                </button>
              )}
              {!artMenu.onPage && (
                <button
                  type="button"
                  onClick={() => {
                    setArtMenu(null);
                    say(m.artifacts.openSite);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-start text-[15px] text-white hover:bg-white/[0.04]"
                >
                  <Icon name="open" size={18} className="text-fg-2" />
                  {m.artifacts.openSite}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const x = artMenu.x;
                  setArtMenu(null);
                  setDel({ x, step: "checking" });
                  later(1200, () => setDel((d) => (d && d.step === "checking" ? { ...d, step: "ask" } : d)));
                }}
                className="mt-1 flex w-full items-center gap-3 rounded-xl bg-[#d4574b]/10 px-3 py-3 text-start text-[15px] text-[#f08a83] hover:bg-[#d4574b]/15"
              >
                <Icon name="trash" size={18} />
                {m.artifacts.delete}
              </button>
            </div>
          )}
        </Sheet>

        {/* deleting an artifact goes through Claude Code's own permission check */}
        <Dialog open={del !== null}>
          {del?.step === "checking" ? (
            <>
              <div className="flex items-center gap-3 py-2 text-[14.5px] text-fg-2">
                <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-[3px] border-white/15 border-t-[#6ab3f3]" />
                {m.artifacts.checking}
              </div>
              {/* the question can be called off while Claude Code is asked */}
              <button type="button" onClick={() => setDel(null)} className="mt-3 w-full rounded-xl bg-white/[0.06] py-2.5 text-[14.5px] font-medium text-white transition hover:bg-white/[0.1]">
                {m.cancel}
              </button>
            </>
          ) : del ? (
            <>
              <div className="text-[16.5px] font-semibold text-[#f08a83]">{fill(m.artifacts.deleteTitle, { title: titleOf(del.x) })}</div>
              <p className="mt-1.5 text-[13.5px] leading-snug text-fg-3">{m.artifacts.deleteBody}</p>
              <DialogButtons
                danger
                busy={del.step === "deleting"}
                go={del.step === "deleting" ? m.artifacts.deleting : m.artifacts.delete}
                cancel={m.cancel}
                onCancel={() => setDel(null)}
                onGo={() => {
                  const x = del.x;
                  setDel({ x, step: "deleting" });
                  later(900, () => {
                    setDel(null);
                    setArts((as) => as.filter((y) => y.id !== x.id));
                    if (screen.k === "artifact" || screen.k === "access") pop();
                    say(fill(m.artifacts.deleted, { title: titleOf(x) }));
                  });
                }}
              />
            </>
          ) : null}
        </Dialog>

        {/* the ⋮ menu's heavy actions, and a switch into or out of Full access, ask first */}
        <Dialog open={confirm !== null}>
          {confirm && (
            <>
              <div className="text-[16.5px] font-semibold text-white">
                {"act" in confirm
                  ? fill(m.confirm[confirm.act === "clear" ? "clear" : confirm.act === "kill" ? "kill" : confirm.act === "restart" ? "restart" : "delete"], { session: confirm.name })
                  : confirm.to === "full"
                    ? fill(m.confirm.full, { session: confirm.name })
                    : fill(m.confirm.leaveFull[confirm.to], { session: confirm.name })}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-snug text-fg-3">
                {"act" in confirm
                  ? m.confirm[confirm.act === "clear" ? "clearBody" : confirm.act === "kill" ? "killBody" : confirm.act === "restart" ? "restartBody" : "deleteBody"]
                  : confirm.to === "full"
                    ? m.confirm.fullBody
                    : m.confirm.leaveFullBody}
              </p>
              <DialogButtons
                // every one of these asks in red, as the real app's confirms do
                danger
                go={"act" in confirm ? (confirm.act === "clear" ? m.action.clear : a.action[confirm.act === "kill" ? "kill" : confirm.act === "restart" ? "restart" : "delete"]) : a.new.modes[confirm.to]}
                cancel={m.cancel}
                onCancel={() => setConfirm(null)}
                onGo={() => {
                  const c = confirm;
                  setConfirm(null);
                  if ("act" in c) sessionActions(c.id, c.act);
                  else {
                    update(c.id, { mode: c.to });
                    say(m.done.perms);
                  }
                }}
              />
            </>
          )}
        </Dialog>

        {/* New sessions: switch the running ones too? */}
        <Dialog open={offer !== null}>
          {offer?.step === "offer" ? (
            <>
              <div className="text-[15.5px] font-medium leading-snug text-white">{fill(offer.what === "model" ? m.ns.offerModel3 : m.ns.offerEffort3, { value: offer.value })}</div>
              <DialogButtons
                go={m.ns.also}
                cancel={m.ns.only}
                onCancel={() => setOffer(null)}
                onGo={() => {
                  if (offer.what === "model") setOffer({ ...offer, step: "warn" });
                  else {
                    setOffer({ ...offer, step: "applying" });
                    later(1200, () => setOffer((o) => (o ? { ...o, step: "report" } : o)));
                  }
                }}
              />
            </>
          ) : offer?.step === "warn" ? (
            <>
              <Warn title={m.warn.title} body={m.warn.body} cheaper={m.warn.cheaper} />
              <DialogButtons
                danger
                go={m.warn.go3}
                cancel={m.cancel}
                onCancel={() => setOffer(null)}
                onGo={() => {
                  setOffer({ ...offer, step: "applying" });
                  later(1200, () => setOffer((o) => (o ? { ...o, step: "report" } : o)));
                }}
              />
            </>
          ) : offer?.step === "applying" ? (
            <div className="flex items-center gap-3 py-2 text-[14.5px] text-fg-2">
              <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-[3px] border-white/15 border-t-[#6ab3f3]" />
              {m.ns.applying}
            </div>
          ) : offer ? (
            <>
              <div className="text-[16.5px] font-semibold text-white">{m.ns.report}</div>
              <div className="mt-2 space-y-1.5 text-[14px]">
                {["api", "docs", "e2e"].map((id, i) => (
                  <div key={id} className="flex gap-2">
                    <b dir="ltr" className="w-12 shrink-0 font-mono text-[13px] font-normal text-fg-2">
                      {id}
                    </b>
                    <span className="text-white">
                      {i === 1 && offer.what === "model" && offer.value === "Opus 1M"
                        ? `✅ ${m.ns.already}`
                        : `✅ ${fill(m.ns.switched, { now: offer.what === "model" ? shown(offer.value) : offer.value })}`}
                    </span>
                  </div>
                ))}
              </div>
              {offer.what === "effort" && <p className="mt-2 text-[12.5px] text-fg-4">{m.ns.effortNext}</p>}
              <DialogButtons
                go={m.close}
                onGo={() => {
                  const o = offer;
                  setOffer(null);
                  setSessions((ss) =>
                    ss.map((x) =>
                      x.state === "busy" || x.state === "tasks" || x.state === "idle"
                        ? o.what === "model"
                          ? { ...x, model: o.value }
                          : { ...x, effort: EFFORTS.indexOf(o.value) + 1 }
                        : x,
                    ),
                  );
                }}
              />
            </>
          ) : null}
        </Dialog>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="pointer-events-none absolute inset-x-6 bottom-20 z-[60] flex justify-center"
            >
              <span className="rounded-2xl bg-black/85 px-4 py-2.5 text-center text-[13px] leading-snug text-white backdrop-blur">{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="shrink-0 border-t border-white/[0.05] bg-[#17212b] py-2 text-center text-[12.5px] text-fg-4">
        <bdi dir="ltr">@aipagerbot</bdi>
      </div>
    </div>
  );

  /** A confirmed ⋮ action, run on the session it was asked about. */
  function sessionActions(id: string, act: Action) {
    if (act === "delete") {
      setFinished((fs) => fs.filter(([n]) => `gone:${n}` !== id));
      say(a.done.delete);
      pop();
    } else if (act === "clear") {
      update(id, { pct: 0 });
      say(m.done.clear);
    } else if (act === "restart") say(a.done.restart);
    else if (act === "kill") {
      setSessions((ss) => ss.filter((x) => x.id !== id));
      say(a.done.kill);
      pop();
    }
  }
}
