"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Mark } from "@/components/brand";
import type { AppGroup, AppStrings } from "@/lib/i18n/bot";
import { digits, percent, type Locale } from "@/lib/i18n/locales";

/*
 * The small pieces every screen of the Mini App mock is built from, drawn
 * the way the real app draws them (aipager/miniapp/static/_styles.py): the
 * context ring, the option group, the bottom sheet and the dialog.
 */

export const SWATCH: Record<string, string> = { blue: "#4c8ce6", green: "#4fb35e", red: "#e0533f" };
/** The app's amber: whatever needs you, and a limit at 90% or more. */
export const AMBER = "#ffc774";
export const ACCENT = "#6ab3f3";

/** The context ring, with the number inside; lit while Claude works. */
export function Ring({ pct, on, size, lang }: { pct: number; on: boolean; size: number; lang: Locale }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full ${on ? "shadow-[0_0_18px_rgb(90_159_224/0.35)]" : ""}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth={4} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={on ? "#5a9fe0" : "#7d8a97"}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <span className="text-[13px] font-semibold text-white">
        {digits(String(pct), lang)}
        <span className="text-[9px] text-fg-3">{percent(lang)}</span>
      </span>
    </span>
  );
}

export type Light = "work" | "need" | "rest" | "out";

/** A session's lamp with no number: the page header's, and the tray's. */
export function Lamp({ light, size = 32, children }: { light: Light; size?: number; children?: React.ReactNode }) {
  const ring = light === "work" ? "border-[#5a9fe0] bg-[#5a9fe0]/15" : light === "need" ? "border-[#ffc774] bg-[#ffc774]/15 text-[#ffc774]" : light === "rest" ? "border-[#7d8a97] bg-white/[0.04]" : "border-white/15";
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full border-[3px] ${ring} ${light === "work" ? "shadow-[0_0_16px_rgb(90_159_224/0.45)]" : ""}`}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

export const Chevron = ({ open = false, side = false }: { open?: boolean; side?: boolean }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={`shrink-0 text-fg-4 transition-transform duration-200 ${open ? "rotate-90" : ""} ${side ? "" : "rtl:-scale-x-100"}`}
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
);

/** Line icons, one stroke, as the app's own set. */
const PATHS = {
  folder: "M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2h9A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-10Z",
  spark: "M10 3.5 11.6 8a2 2 0 0 0 1.2 1.2L17.5 11l-4.7 1.7a2 2 0 0 0-1.2 1.2L10 18.5l-1.6-4.6a2 2 0 0 0-1.2-1.2L2.5 11l4.7-1.8A2 2 0 0 0 8.4 8L10 3.5Z",
  gauge: "M4.5 17a8 8 0 1 1 15 0M12 13l3.5-3.5",
  shield: "M12 3 5 6v5.5c0 4.2 2.9 7.8 7 9 4.1-1.2 7-4.8 7-9V6l-7-3Z",
  pencil: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
  stop: "M7 7h10v10H7z",
  back: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  play: "M8 5v14l11-7L8 5Z",
  chat: "M4 5h16v11H8l-4 4V5Z",
  open: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  page: "M4 5h16v14H4zM4 9h16",
  deck: "M4 5h16v11H4zM12 16v4M8 20h8",
  doc: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h6M10 16h6",
  sheet: "M4 5h16v14H4zM4 10h16M4 15h16M10 5v14",
  palette: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1-.9-1.4-.9-2.4 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4C21 6.8 17 3 12 3Z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  clear: "M4 20h16M7 16 17 6l-3-3L4 13l3 3Z",
  restart: "M4 4v6h6M20 12a8 8 0 0 1-14.6 4.5M4 12a8 8 0 0 1 14.6-4.5",
  compact: "M8 4v4H4M16 4v4h4M8 20v-4H4M16 20v-4h4",
  kill: "M6 6l12 12M18 6 6 18",
  queue: "M4 6h16M4 12h10M4 18h6M17 15l4 4M21 15l-4 4",
  usage: "M4 20V10M10 20V4M16 20v-7M22 20H2",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The bot's line under the app's bar: who the app belongs to. */
export function Identity({ version, a }: { version: string; a: AppStrings }) {
  return (
    <div className="flex items-center gap-3 px-4 pb-3 pt-1">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#1a2430]">
        <Mark size={24} />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="text-[18px] font-semibold text-white">aipager</div>
        <div className="truncate text-[12.5px] text-fg-3">
          <bdi dir="ltr">@aipagerbot · v{version}</bdi> · {a.uptime}
        </div>
      </div>
    </div>
  );
}

/** A radio dot, filled when chosen, dashed for a row that makes something new. */
export function Radio({ on, dashed = false }: { on: boolean; dashed?: boolean }) {
  return (
    <span
      className={`mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2 transition-colors ${
        on ? "border-[#6ab3f3]" : "border-[#5f6b78]"
      } ${dashed ? "border-dashed" : ""}`}
    >
      <span className={`h-[10px] w-[10px] rounded-full bg-[#6ab3f3] transition-transform duration-200 ${on ? "scale-100" : "scale-0"}`} />
    </span>
  );
}

export interface Option {
  label: string;
  help?: string;
  swatch?: string[];
  tag?: string;
  dashed?: boolean;
}

/** The choices of one setting, each with what it does. */
export function Options({ options, chosen, onPick }: { options: Option[]; chosen: number; onPick: (i: number) => void }) {
  return (
    <>
      {options.map((o, i) => (
        <button
          key={`${o.label}-${i}`}
          type="button"
          onClick={() => onPick(i)}
          className="flex w-full items-start gap-3 px-4 py-2.5 text-start transition-colors hover:bg-white/[0.03]"
        >
          <Radio on={chosen === i} dashed={o.dashed} />
          <span className="min-w-0 flex-1">
            <span className={`flex items-center gap-2 text-[14.5px] ${chosen === i ? "font-semibold text-white" : "text-fg-2"}`}>
              {o.swatch?.map((c) => <span key={c} className="h-3 w-3 shrink-0 rounded-full" style={{ background: SWATCH[c] }} />)}
              <span className="min-w-0">{o.label}</span>
              {o.tag && <span className="ms-auto rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] text-fg-3">{o.tag}</span>}
            </span>
            {o.help && <span className="mt-0.5 block text-[12.5px] leading-snug text-fg-4">{o.help}</span>}
          </span>
        </button>
      ))}
    </>
  );
}

/**
 * One setting: its title and the choice in force, opening into the choices,
 * each with what it does. The same control the real app uses everywhere.
 */
export function Group({
  title,
  value,
  options,
  chosen,
  onPick,
  open,
  onToggle,
  first,
  last,
  children,
}: {
  title: string;
  value: string;
  options: Option[];
  chosen: number;
  onPick: (i: number) => void;
  open: boolean;
  onToggle: () => void;
  first: boolean;
  last: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${first ? "" : "border-t border-white/[0.06]"}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors ${open ? "bg-white/[0.04]" : "hover:bg-white/[0.03]"} ${first ? "rounded-t-2xl" : ""} ${last && !open ? "rounded-b-2xl" : ""}`}
      >
        <span className="min-w-0 flex-1 text-[15px] text-white">{title}</span>
        <span className="max-w-[48%] truncate text-[14px] text-fg-3">{value}</span>
        <Chevron open={open} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/[0.06] py-1.5">
              <Options options={options} chosen={chosen} onPick={onPick} />
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const fromSchema = (g: AppGroup): Option[] => g.options.map((o) => ({ label: o.label, help: o.help, swatch: o.swatch }));

/** A list of settings from the schema, each opening on its own. */
export function Groups({ groups, values, setValue, openKey, setOpen, prefix }: {
  groups: AppGroup[];
  values: Record<string, number>;
  setValue: (field: string, i: number) => void;
  openKey: string | null;
  setOpen: (k: string | null) => void;
  prefix: string;
}) {
  return (
    <div className="rounded-2xl bg-[#19222d]">
      {groups.map((g, gi) => {
        const key = `${prefix}:${g.field}`;
        const i = values[g.field] ?? 0;
        return (
          <Group
            key={key}
            title={g.title}
            value={g.options[i]?.lead ?? ""}
            options={fromSchema(g)}
            chosen={i}
            onPick={(n) => setValue(g.field, n)}
            open={openKey === key}
            onToggle={() => setOpen(openKey === key ? null : key)}
            first={gi === 0}
            last={gi === groups.length - 1}
          />
        );
      })}
    </div>
  );
}

export const SectionHead = ({ title, note }: { title: string; note?: string }) => (
  <div className="px-1 pb-2 pt-1">
    <div className="text-[13.5px] font-medium text-fg-3">{title}</div>
    {note && <p className="mt-0.5 text-[12.5px] text-fg-4">{note}</p>}
  </div>
);

/** The flat cell grid the real app uses for facts: label over value. */
export function Facts({ cells }: { cells: { k: string; v: React.ReactNode; wide?: boolean; mono?: boolean }[] }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#19222d]">
      {cells.map((c, i) => (
        <div key={i} className={`border-white/[0.06] px-3.5 py-2.5 ${c.wide ? "col-span-2" : ""} ${i > 1 ? "border-t" : ""} ${!c.wide && i % 2 === 1 ? "border-s" : ""}`}>
          <div className="text-[12px] text-fg-4">{c.k}</div>
          <div className={`mt-0.5 truncate text-[14.5px] font-medium text-white ${c.mono ? "font-mono text-[13px] font-normal" : ""}`}>{c.v}</div>
        </div>
      ))}
    </div>
  );
}

/** A meter: the accent, amber from 90%. */
export function Bar({ pct, className = "" }: { pct: number; className?: string }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-white/[0.08] ${className}`}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, pct)}%`, background: pct >= 90 ? AMBER : "#5a9fe0" }} />
    </div>
  );
}

/** A numbered step of the new-session form, on the rail that joins them. */
export function Step({ n, title, children, last = false }: { n: string; title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className="relative ps-[46px]">
      <span className="absolute start-0 top-0 grid h-8 w-8 place-items-center rounded-full bg-white text-[14px] font-semibold text-[#17212b]">{n}</span>
      {!last && <span className="absolute bottom-0 start-[15.5px] top-10 w-[2px] rounded-full bg-[#121a23]" />}
      <div className="pb-5 pt-1 text-[16px] font-medium text-white">{title}</div>
      <div className="pb-6">{children}</div>
    </div>
  );
}

/** The amber callout over a choice that costs a lot of tokens. */
export function Warn({ title, body, cheaper }: { title: string; body: string; cheaper: string }) {
  return (
    <div className="rounded-2xl border border-[#ffc774]/30 bg-[#ffc774]/[0.08] px-3.5 py-3">
      <div className="text-[14px] font-semibold text-[#ffc774]">⚠️ {title}</div>
      <p className="mt-1 text-[13px] leading-snug text-fg-2">{body}</p>
      <p className="mt-1.5 text-[13px] leading-snug text-fg-3">{cheaper}</p>
    </div>
  );
}

/** A bottom sheet over the app, as Telegram's own pop-ups rise. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/55" />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 0.9, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[22px] bg-[#1c2733] pb-3 pt-2 shadow-[0_-20px_60px_rgb(0_0_0/0.6)] [scrollbar-width:thin]"
          >
            <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-white/20" />
            {title && <div className="px-4 pb-2 pt-1 text-[16.5px] font-semibold text-white">{title}</div>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A dialog in the middle of the app: a question with its two answers. */
export function Dialog({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="dialog" className="absolute inset-0 z-50 grid place-items-center bg-black/55 px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-[330px] rounded-[20px] bg-[#1c2733] p-4 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)]"
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A dialog's two answers, the first one the way back. */
export function DialogButtons({ cancel, go, onCancel, onGo, danger = false, busy = false }: {
  cancel?: string;
  go: string;
  onCancel?: () => void;
  onGo: () => void;
  danger?: boolean;
  busy?: boolean;
}) {
  return (
    <div className="mt-4 flex flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={onGo}
        className={`w-full rounded-xl py-2.5 text-[14.5px] font-semibold text-white transition enabled:hover:brightness-110 disabled:opacity-60 ${danger ? "bg-[#d4574b]" : "bg-[#5288c1]"}`}
      >
        {go}
      </button>
      {cancel && onCancel && (
        <button type="button" disabled={busy} onClick={onCancel} className="w-full rounded-xl bg-white/[0.06] py-2.5 text-[14.5px] font-medium text-white transition enabled:hover:bg-white/[0.1] disabled:opacity-60">
          {cancel}
        </button>
      )}
    </div>
  );
}
