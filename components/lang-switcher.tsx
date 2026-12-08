"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGUAGES, pathFor, type Locale } from "@/lib/i18n/locales";

/** A year: long enough that a reader never has to pick twice. */
const REMEMBER = 60 * 60 * 24 * 365;

/** The product's order, except that Persian sits just above Arabic. */
const LISTED = LANGUAGES.flatMap((l) => (l.code === "fa" ? [] : l.code === "ar" ? LANGUAGES.filter((x) => x.code === "fa").concat(l) : [l]));

/**
 * The language picker in the bar. It keeps you on the page you are reading,
 * and remembers the choice so the next visit opens in it.
 *
 * Every language is a real link, written into the page's HTML even while the
 * menu is closed, so a crawler that never clicks still finds each page's
 * translations (it used to be buttons that navigated from a script). Closed,
 * the menu is not displayed, so its links can be neither seen nor tabbed to.
 * `only` limits the list to the languages a page exists in (the blog: en, fa).
 */
export function LangSwitcher({ locale, label, only }: { locale: Locale; label: string; only?: readonly Locale[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const pathname = usePathname() ?? `/${locale}`;
  const here = LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0];
  const listed = only ? LISTED.filter((l) => only.includes(l.code)) : LISTED;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // the link navigates on its own; this only remembers the choice first
  const remember = (code: Locale) => {
    try {
      document.cookie = `lang=${code};path=/;max-age=${REMEMBER};samesite=lax`;
      window.localStorage.setItem("aipager.lang", code);
    } catch {
      // a browser that refuses storage still gets the language it asked for
    }
    setOpen(false);
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 transition-colors ${
          open ? "border-accent text-foreground" : "border-white/12 text-fg-3 hover:border-white/25 hover:text-foreground"
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
        </svg>
        {/* a laptop's bar holds six section links in the longest language, so
            the globe alone stands for the switcher there */}
        <span className="hidden whitespace-nowrap text-[13px] sm:inline laptop:!hidden">{here.name}</span>
      </button>
      {/* Under 640px it spans the bar, a margin from each edge, instead of
          hanging off the globe: with the GitHub button beside the globe, a
          menu the width of the screen anchored there ran off one side. (The
          bar's backdrop blur makes it the box "fixed" is measured in, which
          is the whole width at the top of the screen.)
          Closed, it is display: none rather than merely invisible: an
          invisible menu is still laid out, and laying out fifteen languages'
          own names fetched the Korean, Chinese, Arabic and Vietnamese fonts
          on every page, about 400 KB before anyone opened it. It drops in
          with a CSS animation (globals.css .menu-in), none for a reader who
          asked for less motion. */}
      <nav
        id={menuId}
        aria-label={label}
        className={`fixed inset-x-3 top-[64px] z-50 max-h-[min(70vh,28rem)] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#11161c]/95 p-1.5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+10px)] ${listed.length > 2 ? "sm:w-[30rem]" : "sm:w-60"} ${
          open ? "menu-in block" : "hidden"
        }`}
      >
        <ul className={`grid gap-0.5 ${listed.length > 2 ? "sm:grid-cols-2" : ""}`}>
          {listed.map((l) => {
            const on = l.code === locale;
            return (
              <li key={l.code}>
                <Link
                  href={pathFor(pathname, l.code)}
                  prefetch={false}
                  hrefLang={l.code}
                  lang={l.code}
                  dir={l.rtl ? "rtl" : "ltr"}
                  aria-current={on ? "page" : undefined}
                  onClick={() => remember(l.code)}
                  className={`flex w-full items-baseline gap-2 rounded-xl px-3 py-2 text-start transition-colors ${
                    on ? "bg-accent/15 text-foreground" : "text-fg-2 hover:bg-white/[0.06] hover:text-foreground"
                  }`}
                >
                  <span className="text-[14.5px]">{l.name}</span>
                  <span className="text-[12px] text-fg-3" dir="ltr">
                    {l.english}
                  </span>
                  {on && (
                    <svg className="ms-auto self-center text-accent" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m4 12 5 5L20 6" />
                    </svg>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
