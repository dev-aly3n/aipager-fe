"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Dict } from "@/lib/i18n";
import type { AppMore, AppStrings } from "@/lib/i18n/bot";
import { Chevron, Icon, type IconName } from "./miniapp-parts";

/**
 * The Artifacts tab (aipager 1.10.0): the pages Claude published on
 * claude.ai, as cards with a panel per kind. A page or a slide deck opens
 * inside the app; a Doc or a Sheet carries the arrow badge, and its page
 * says it opens only on claude.ai. The owner's own carry a ⋯ for Give
 * access, Open on claude.ai and Delete, and Share by the title shares
 * several with several people at once.
 */

export type Kind = "page" | "deck" | "doc" | "sheet" | "design";

export interface Artifact {
  id: string;
  kind: Kind;
  /** which of the dictionary's titles */
  title: number;
  age: keyof AppStrings["age"];
  /** how many people it is shared with, counted from who has access */
  shared: number;
}

export const ARTIFACTS: Artifact[] = [
  { id: "trip", kind: "page", title: 0, age: "m10", shared: 1 },
  { id: "roadmap", kind: "deck", title: 1, age: "h3", shared: 2 },
  { id: "latency", kind: "page", title: 2, age: "m40", shared: 0 },
  { id: "brand", kind: "design", title: 3, age: "d2", shared: 0 },
  { id: "flaky", kind: "doc", title: 4, age: "h3", shared: 0 },
  { id: "release", kind: "sheet", title: 5, age: "d2", shared: 0 },
];

/** Drawn in the app, or opens on claude.ai: a Doc and a Sheet do. */
export const outside = (k: Kind) => k === "doc" || k === "sheet";

const LOOK: Record<Kind, { icon: IconName; color: string }> = {
  page: { icon: "page", color: "#6ab3f3" },
  deck: { icon: "deck", color: "#ffc774" },
  doc: { icon: "doc", color: "#7fa3f5" },
  sheet: { icon: "sheet", color: "#4cc488" },
  design: { icon: "palette", color: "#b39dff" },
};

export function ArtifactsTab({ m, a, t, list, onOpen, onMore, onShare }: {
  m: AppMore;
  a: AppStrings;
  t: Dict;
  list: Artifact[];
  onOpen: (x: Artifact) => void;
  onMore: (x: Artifact) => void;
  onShare: () => void;
}) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-2.5 ps-1 pb-3">
        <Icon name="page" size={18} className="text-fg-3" />
        <span className="min-w-0 flex-1 text-[17px] font-semibold text-white">{m.tabs.artifacts}</span>
        {/* the owner's, when one of theirs can be shared */}
        {list.some((x) => !outside(x.kind)) && (
          <button type="button" onClick={onShare} className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#5288c1] px-4 text-[14px] font-semibold text-white transition hover:brightness-110">
            <Icon name="people" size={18} />
            {m.artifacts.share}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {list.map((x) => {
          const look = LOOK[x.kind];
          const out = outside(x.kind);
          return (
            <motion.div key={x.id} layout exit={{ opacity: 0, scale: 0.9 }} className="relative overflow-hidden rounded-[14px] border border-white/[0.07] bg-[#19222d]">
              <button type="button" onClick={() => onOpen(x)} className="block w-full text-start transition hover:brightness-110">
                <span className="grid aspect-[16/10] min-h-[84px] place-items-center" style={{ background: `${look.color}21`, color: look.color }}>
                  <Icon name={look.icon} size={34} />
                </span>
                <span className="block px-3 pb-3 pt-2.5">
                  <span dir="auto" className="line-clamp-2 text-[14px] font-semibold leading-snug text-white">
                    {t.app.artifacts.titles[x.title]}
                  </span>
                  {x.shared > 0 && <span className="mt-1 block text-[12px] text-fg-4">{m.artifacts.sharedWith[Math.min(x.shared, m.artifacts.sharedWith.length) - 1]}</span>}
                  {out && <span className="mt-1 block text-[12px] text-fg-3">{m.artifacts.outside}</span>}
                  <span className="mt-0.5 block text-[12px] text-fg-4">{a.age[x.age]}</span>
                </span>
              </button>
              {/* the arrow badge: a Doc or a Sheet opens on claude.ai */}
              {out && (
                <span className="pointer-events-none absolute start-2 top-2 grid h-[26px] w-[26px] place-items-center rounded-full bg-white text-[#17212b] shadow">
                  <Icon name="open" size={14} />
                </span>
              )}
              <button
                type="button"
                onClick={() => onMore(x)}
                aria-label={`${t.app.artifacts.titles[x.title]} ⋯`}
                className="absolute end-1 top-1 grid h-11 w-11 place-items-center"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[15px] font-bold leading-none text-[#17212b] shadow">⋯</span>
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * An artifact open in the app: a one-line bar over the whole screen, and the
 * page in its sealed frame. The trip plan is the evening's; the deck and the
 * dashboard are drawn as Claude would lay them out. A Doc or a Sheet gets the
 * same page with the app's note that it opens only on claude.ai, and the
 * bar's Open on claude.ai button takes it there.
 */
export function ArtifactPage({ x, m, t, loading, onSite, onMore }: {
  x: Artifact;
  m: AppMore;
  t: Dict;
  loading: boolean;
  onSite: () => void;
  onMore: () => void;
}) {
  const p = t.app.artifacts.page;
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-white/[0.06] px-3">
        <span dir="auto" className="min-w-0 flex-1 truncate text-[15px] font-bold text-white">
          {t.app.artifacts.titles[x.title]}
        </span>
        {/* there once the page has answered, as the real bar does */}
        {!loading && (
          <button type="button" onClick={onSite} className="shrink-0 rounded-full bg-[#2b3846] px-2.5 py-1 text-[12px] font-medium text-white">
            {m.artifacts.openSite}
          </button>
        )}
        <button type="button" onClick={onMore} aria-label="⋯" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[17px] font-bold text-fg-2 hover:bg-white/[0.06]">
          ⋯
        </button>
      </div>
      <div className="relative min-h-0 flex-1 bg-[#f6f4ef]">
        {loading ? (
          <div className="absolute inset-0 grid place-items-center bg-[#212d3b]">
            <div className="flex flex-col items-center gap-3 text-[13.5px] text-fg-3">
              <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-white/15 border-t-[#6ab3f3]" />
              {m.artifacts.loading}
            </div>
          </div>
        ) : outside(x.kind) ? (
          <div className="absolute inset-0 grid place-items-center bg-[#212d3b] px-8">
            <p className="text-center text-[14.5px] leading-snug text-fg-2">{m.artifacts.outsideNote}</p>
          </div>
        ) : x.id === "trip" ? (
          <div dir="auto" className="h-full overflow-y-auto px-5 py-6 text-[#1d2430]">
            <div className="text-[12px] font-semibold tracking-[0.02em] text-[#c2410c]">{p.sub}</div>
            <h3 className="mt-1.5 text-[26px] font-bold leading-tight tracking-[-0.02em]">{p.title}</h3>
            <div className="mt-4 flex h-24 items-end justify-between rounded-xl bg-[linear-gradient(135deg,#fdba74,#f97316_45%,#0ea5e9)] p-3 text-[30px] leading-none" aria-hidden>
              <span>☀️</span>
              <span>✈️</span>
            </div>
            <dl className="mt-4 divide-y divide-black/10 rounded-xl bg-white shadow-sm">
              {p.rows.map((r) => (
                <div key={r.k} className="flex items-baseline gap-3 px-3.5 py-2.5">
                  <dt className="w-[34%] shrink-0 text-[12.5px] font-semibold text-[#6b7280]">{r.k}</dt>
                  <dd className="min-w-0 text-[14px] font-medium">{r.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : x.kind === "deck" ? (
          <div className="h-full space-y-3 overflow-y-auto bg-[#e5e7eb] p-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-video rounded-md bg-white p-4 shadow">
                {i === 0 ? (
                  <div className="flex h-full flex-col justify-end">
                    <div dir="auto" className="text-[20px] font-bold text-[#111827]">{t.app.artifacts.titles[x.title]}</div>
                    <div className="mt-2 h-1.5 w-16 rounded bg-[#f59e0b]" />
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="h-3 w-1/2 rounded bg-[#111827]/80" />
                    {[78, 64, 70].map((w) => (
                      <div key={w} className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                        <span className="h-2 rounded bg-[#111827]/25" style={{ width: `${w - i * 8}%` }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="h-full overflow-y-auto bg-[#0f172a] p-4">
            <div dir="auto" className="text-[15px] font-semibold text-white">{t.app.artifacts.titles[x.title]}</div>
            <div className="mt-1 font-mono text-[28px] font-bold text-[#34d399]" dir="ltr">
              {x.kind === "design" ? "#5288C1" : "p95 212ms"}
            </div>
            {x.kind === "design" ? (
              <div className="mt-4 grid grid-cols-4 gap-2">
                {["#5288c1", "#6ab3f3", "#ffc774", "#4cc488", "#b39dff", "#f08a83", "#19222d", "#e6edf5"].map((c) => (
                  <span key={c} className="aspect-square rounded-lg" style={{ background: c }} />
                ))}
              </div>
            ) : (
              <svg viewBox="0 0 300 120" className="mt-4 w-full" aria-hidden>
                <path d="M0 90 L20 84 L40 88 L60 70 L80 76 L100 52 L120 60 L140 48 L160 66 L180 40 L200 46 L220 30 L240 38 L260 26 L280 34 L300 22 V120 H0 Z" fill="rgb(52 211 153 / 0.15)" />
                <path d="M0 90 L20 84 L40 88 L60 70 L80 76 L100 52 L120 60 L140 48 L160 66 L180 40 L200 46 L220 30 L240 38 L260 26 L280 34 L300 22" fill="none" stroke="#34d399" strokeWidth="2.5" />
              </svg>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The people in your chats with aipager: a handle, and the chats they are in. */
export const PEOPLE: [string, string[]][] = [
  ["@sara", ["backend-team"]],
  ["@jim", ["backend-team", "ops"]],
  ["@leo", ["ops"]],
];

/** Give access: the people in your chats, a switch each, applied at once. */
export function AccessPage({ x, m, t, sep, on, onFlip }: { x: Artifact; m: AppMore; t: Dict; sep: string; on: boolean[]; onFlip: (i: number) => void }) {
  return (
    <div className="space-y-3 px-4 pb-6 pt-2">
      <div>
        <h3 className="text-[21px] font-semibold text-white">{m.artifacts.accessTitle}</h3>
        <p dir="auto" className="mt-0.5 truncate text-[13.5px] text-fg-3">{t.app.artifacts.titles[x.title]}</p>
      </div>
      <p className="text-[13px] leading-snug text-fg-3">{m.artifacts.accessSub}</p>
      <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#19222d]">
        {PEOPLE.map(([who, where], i) => (
          <button key={who} type="button" onClick={() => onFlip(i)} role="switch" aria-checked={on[i]} className="flex w-full items-center gap-3 px-4 py-3 text-start">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] text-white">
                <bdi dir="ltr">{who}</bdi>
              </span>
              <span className="block text-[12.5px] text-fg-4">{where.join(sep)}</span>
            </span>
            <span className={`relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors ${on[i] ? "bg-[#5288c1]" : "bg-white/15"}`}>
              <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-[inset-inline-start] duration-200 ${on[i] ? "start-[21px]" : "start-[3px]"}`} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Share (aipager 1.10.0): what to share and who sees it, each a list with
 * Select all and a count, then Share; under it, Shared now, a fold per
 * person with Remove access per artifact and for all of them. Only the
 * owner's own that open in the app are listed, as the real page does.
 */
export function SharePage({ m, t, list, access, sep, onShare, onRemove }: {
  m: AppMore;
  t: Dict;
  list: Artifact[];
  access: Record<string, boolean[]>;
  sep: string;
  onShare: (ids: string[], people: number[]) => void;
  onRemove: (person: number, ids: string[]) => void;
}) {
  const s = m.share;
  const mine = list.filter((x) => !outside(x.kind));
  const [what, setWhat] = useState<string[]>([]);
  const [who, setWho] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ready = !busy && what.length > 0 && who.length > 0;
  const sharedNow = PEOPLE.map((_, p) => mine.filter((x) => access[x.id]?.[p]));
  return (
    <div className="space-y-3 px-4 pb-6 pt-2">
      <div>
        <h3 className="text-[21px] font-semibold text-white">{s.title}</h3>
        <p className="mt-0.5 text-[13.5px] leading-snug text-fg-3">{s.sub}</p>
      </div>
      <div className="px-1 pt-1 text-[14px] font-semibold text-fg-2">{s.what}</div>
      <PickList
        rows={mine.map((x) => ({ id: x.id, title: t.app.artifacts.titles[x.title] }))}
        chosen={what}
        setChosen={(v) => {
          setWhat(v);
          setDone(false);
        }}
        all={s.selectAll}
        counts={s.selected}
      />
      <div className="px-1 pt-1 text-[14px] font-semibold text-fg-2">{s.who}</div>
      <PickList
        rows={PEOPLE.map(([handle, chats], i) => ({ id: i, title: handle, sub: chats.join(sep), ltr: true }))}
        chosen={who}
        setChosen={(v) => {
          setWho(v);
          setDone(false);
        }}
        all={s.selectAll}
        counts={s.selected}
      />
      {done && <p className="px-1 text-[13px] leading-snug text-[#7fe0ad]">{s.done}</p>}
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          setBusy(true);
          timer.current = window.setTimeout(() => {
            onShare(what, who);
            setWhat([]);
            setWho([]);
            setBusy(false);
            setDone(true);
          }, 700);
        }}
        className="w-full rounded-xl bg-[#5288c1] py-3 text-[15px] font-semibold text-white transition enabled:hover:brightness-110 disabled:opacity-50"
      >
        {m.artifacts.share}
      </button>
      {sharedNow.some((xs) => xs.length > 0) && (
        <>
          <div className="px-1 pt-2 text-[14px] font-semibold text-fg-2">{s.now}</div>
          <div className="space-y-2">
            {PEOPLE.map(([handle], p) => {
              const xs = sharedNow[p];
              if (!xs.length) return null;
              const isOpen = open === p;
              return (
                <div key={handle} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#19222d]">
                  <button type="button" onClick={() => setOpen(isOpen ? null : p)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-start">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-white">
                        <bdi dir="ltr">{handle}</bdi>
                      </span>
                      <span className="block text-[13px] text-fg-4">{s.count[Math.min(xs.length, s.count.length) - 1]}</span>
                    </span>
                    <Chevron open={isOpen} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                        <div className="border-t border-white/[0.06] px-4 pb-3">
                          {xs.map((x) => (
                            <div key={x.id} className="flex min-h-[44px] items-center gap-2 border-b border-white/[0.06]">
                              <span dir="auto" className="min-w-0 flex-1 truncate text-[14px] text-white">{t.app.artifacts.titles[x.title]}</span>
                              <button type="button" onClick={() => { setDone(false); onRemove(p, [x.id]); }} className="min-h-[32px] shrink-0 rounded-full bg-[#d4574b]/15 px-3 text-[12.5px] font-semibold text-[#f08a83]">
                                {s.stop}
                              </button>
                            </div>
                          ))}
                          <button type="button" onClick={() => { setDone(false); onRemove(p, xs.map((x) => x.id)); }} className="mt-3 min-h-[32px] rounded-full bg-[#d4574b]/15 px-3 text-[12.5px] font-semibold text-[#f08a83]">
                            {s.stopAll}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** A checklist in a box of its own: Select all over the rows, and how many are ticked under them. */
function PickList<K extends string | number>({ rows, chosen, setChosen, all, counts }: {
  rows: { id: K; title: string; sub?: string; ltr?: boolean }[];
  chosen: K[];
  setChosen: (v: K[]) => void;
  all: string;
  counts: string[];
}) {
  const every = rows.length > 0 && rows.every((r) => chosen.includes(r.id));
  const some = chosen.length > 0 && !every;
  const box = "h-5 w-5 shrink-0 accent-[#6ab3f3]";
  return (
    <div className="overflow-hidden rounded-2xl bg-[#19222d]">
      <label className="flex min-h-[52px] cursor-pointer items-center gap-3 border-b border-white/[0.06] px-3.5 py-2">
        <input
          type="checkbox"
          checked={every}
          ref={(el) => {
            if (el) el.indeterminate = some;
          }}
          onChange={() => setChosen(every ? [] : rows.map((r) => r.id))}
          className={box}
        />
        <span className="text-[15px] text-[#6ab3f3]">{all}</span>
      </label>
      {rows.map((r, i) => (
        <label key={String(r.id)} className={`flex min-h-[52px] cursor-pointer items-center gap-3 px-3.5 py-2 ${i ? "border-t border-white/[0.06]" : ""}`}>
          <input
            type="checkbox"
            checked={chosen.includes(r.id)}
            onChange={(e) => setChosen(e.currentTarget.checked ? [...chosen, r.id] : chosen.filter((c) => c !== r.id))}
            className={box}
          />
          <span className="min-w-0 flex-1">
            {/* the row keeps the page's side; the name reads in its own direction */}
            <span className="block truncate text-[15px] text-white">
              <bdi dir={r.ltr ? "ltr" : "auto"}>{r.title}</bdi>
            </span>
            {r.sub && (
              <span className="block truncate text-[12.5px] text-fg-4">
                <bdi dir="auto">{r.sub}</bdi>
              </span>
            )}
          </span>
        </label>
      ))}
      {chosen.length > 0 && <p className="border-t border-white/[0.06] px-3.5 py-2 text-[12.5px] text-fg-4">{counts[Math.min(chosen.length, counts.length) - 1]}</p>}
    </div>
  );
}
