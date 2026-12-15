"use client";

import { motion } from "framer-motion";
import type { Dict } from "@/lib/i18n";
import type { AppMore, AppStrings } from "@/lib/i18n/bot";
import { Icon, type IconName } from "./miniapp-parts";

/**
 * The Artifacts tab (aipager 1.10.0): the pages Claude published on
 * claude.ai, as cards with a panel per kind. A page or a slide deck opens
 * inside the app; a Doc or a Sheet carries the arrow badge and opens on
 * claude.ai. The owner's own carry a ⋯ for Give access, Open on claude.ai
 * and Delete.
 */

export type Kind = "page" | "deck" | "doc" | "sheet" | "design";

export interface Artifact {
  id: string;
  kind: Kind;
  /** which of the dictionary's titles */
  title: number;
  age: keyof AppStrings["age"];
  /** how many people it is shared with */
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

export function ArtifactsTab({ m, a, t, list, onOpen, onMore }: {
  m: AppMore;
  a: AppStrings;
  t: Dict;
  list: Artifact[];
  onOpen: (x: Artifact) => void;
  onMore: (x: Artifact) => void;
}) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-2.5 px-1 pb-3">
        <Icon name="page" size={18} className="text-fg-3" />
        <span className="text-[17px] font-semibold text-white">{m.tabs.artifacts}</span>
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
                  {x.shared > 0 && <span className="mt-1 block text-[12px] text-[#8fc4f0]">{x.shared === 1 ? m.artifacts.shared1 : m.artifacts.shared2}</span>}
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
 * dashboard are drawn as Claude would lay them out.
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
        <button type="button" onClick={onSite} className="shrink-0 rounded-full bg-[#2b3846] px-2.5 py-1 text-[12px] font-medium text-white">
          {m.artifacts.openSite}
        </button>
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

/** Give access: the people in your chats, a switch each, applied at once. */
export const PEOPLE: [string, string][] = [
  ["@sara", "backend-team"],
  ["@jim", "Jim"],
  ["@omid", "backend-team"],
];

export function AccessPage({ x, m, t, on, onFlip }: { x: Artifact; m: AppMore; t: Dict; on: boolean[]; onFlip: (i: number) => void }) {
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
              <bdi dir="ltr" className="block text-[15px] text-white">{who}</bdi>
              <span className="block text-[12.5px] text-fg-4">{where}</span>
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
