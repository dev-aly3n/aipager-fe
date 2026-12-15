"use client";

import { motion } from "framer-motion";
import type { AppMore } from "@/lib/i18n/bot";
import type { Locale } from "@/lib/i18n/locales";
import { AMBER, Bar } from "./miniapp-parts";

/**
 * The Usage tab (aipager 1.6.0, reworked through 1.10.0): the plan limits
 * Claude Code reports, a bar per window that turns amber at 90%, when each
 * resets, and the tokens of the last seven days as a bar chart and a table.
 * There is no money on it, on purpose, as in the real app.
 */

/** The week the chart draws, ending today: Tuesday 15 December, as the hero's Telegram says. */
const DAYS = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 9 + i, 12)));
/** The same week as numbers, for the bars' heights (the labels are aipager's own). */
const WEEK = [48_200, 71_500, 23_900, 96_100, 64_000, 38_700, 82_400];

export function UsageTab({ u, lang }: { u: AppMore["usage"]; lang: Locale }) {
  const top = Math.max(...WEEK);
  const weekday = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" });
  const windows = [
    { line: u.five, reset: u.fiveReset, pct: 47 },
    { line: u.week, reset: u.weekReset, pct: 91 },
  ];
  return (
    <div className="space-y-3 p-4">
      <div className="px-1 text-[16px] font-semibold text-white">{u.plan}</div>
      <div className="rounded-[20px] bg-[#19222d] px-4 py-3.5">
        {windows.map((w, i) => (
          <div key={i} className={i ? "mt-3.5" : ""}>
            <div className="text-[14.5px] text-white">{w.line}</div>
            <Bar pct={w.pct} className="mt-2" />
            <div className="mt-1.5 text-[12.5px]" style={{ color: w.pct >= 90 ? AMBER : undefined }}>
              <span className={w.pct >= 90 ? "" : "text-fg-3"}>{w.reset}</span>
            </div>
          </div>
        ))}
        <p className="mt-3.5 text-[12.5px] italic text-fg-4">{u.fresh}</p>
      </div>

      <div className="px-1 pt-1 text-[16px] font-semibold text-white">{u.tokens}</div>
      <div className="rounded-[20px] bg-[#19222d] px-3 pb-3 pt-4">
        <div className="flex h-[132px] items-end gap-1" role="img" aria-label={u.chartNote}>
          {WEEK.map((v, i) => {
            const today = i === WEEK.length - 1;
            return (
              <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end">
                <span className={`mb-1 text-[10.5px] tabular-nums ${today ? "font-semibold text-white" : "text-fg-3"}`}>{u.week7[i]}</span>
                <motion.span
                  initial={{ height: 0 }}
                  whileInView={{ height: Math.max(2, (v / top) * 96) }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.05, ease: [0.22, 0.9, 0.24, 1] }}
                  className="block w-[72%] max-w-[24px] rounded-t-[4px]"
                  style={{ background: today ? "#5a9fe0" : "rgb(90 159 224 / 0.42)" }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex gap-1 border-t border-white/[0.1] pt-1.5">
          {DAYS.map((d, i) => (
            <span key={i} className={`min-w-0 flex-1 truncate text-center text-[11px] ${i === DAYS.length - 1 ? "font-semibold text-white" : "text-fg-4"}`}>
              {i === DAYS.length - 1 ? u.today : weekday.format(d)}
            </span>
          ))}
        </div>
        <p className="mt-2.5 px-1 text-[12px] leading-snug text-fg-4">{u.chartNote}</p>
      </div>

      <div className="overflow-hidden rounded-[20px] bg-[#19222d]">
        <table className="w-full text-[12.5px] tabular-nums">
          <thead>
            <tr className="text-fg-4">
              <th className="px-3 py-2 text-start font-normal" />
              {u.cols.map((c) => (
                <th key={c} className="px-1.5 py-2 text-end font-normal last:pe-3">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([
              [u.today, u.totals.today],
              [u.last7, u.totals.week],
            ] as const).map(([label, cells]) => (
              <tr key={label} className="border-t border-white/[0.06] text-white">
                <td className="whitespace-nowrap px-3 py-2 text-fg-2">{label}</td>
                {cells.map((c, i) => (
                  <td key={i} className="px-1.5 py-2 text-end last:pe-3">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
