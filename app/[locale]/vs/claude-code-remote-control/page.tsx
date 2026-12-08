import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { Bidi } from "@/components/tg/rich";
import { TeamChat } from "@/components/vs/team-chat";
import { dictOf } from "@/lib/i18n";
import { arrow, digits } from "@/lib/i18n/locales";
import { breadcrumbs, faqPage, ORG_ID, pageMeta, SITE, type ShareImage } from "@/lib/seo";
import { CHECKED, PUBLISHED, RC_DOCS, SHARE_DOCS, VS, VS_LOCALES, VS_PATH, isVsLocale, issueUrl, type Cell, type Mark, type Row, type VsLocale } from "@/lib/vs-remote-control";


export function generateStaticParams() {
  return VS_LOCALES.map((locale) => ({ locale }));
}

export const dynamicParams = false;

/** The page's own social card, with its file's hash in the URL so a redrawn card is fetched again. */
function card(locale: VsLocale): ShareImage[] {
  const rel = `/og/vs-remote-control.${locale}.png`;
  const file = path.join(process.cwd(), "public", rel);
  if (!fs.existsSync(file)) throw new Error(`the comparison's card for ${locale} is missing (public${rel})`);
  const v = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
  return [{ url: `${rel}?v=${v}`, width: 1200, height: 630, alt: VS[locale].meta.ogAlt, type: "image/png" }];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isVsLocale(locale)) return {};
  const t = VS[locale].meta;
  return pageMeta({ locale, path: VS_PATH, title: t.title, description: t.description, set: VS_LOCALES, images: card(locale) });
}

/* ---------------- small parts ---------------- */

/** A cell's mark: what it means at a glance, its words say the rest. */
function Glyph({ m }: { m: Mark }) {
  if (m === "yes")
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-live/15 text-live" aria-hidden>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 13 4 4L19 7" />
        </svg>
      </span>
    );
  if (m === "no")
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e8737d]/12 text-[#e8737d]" aria-hidden>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </span>
    );
  if (m === "part") return <span className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#f2b86b]" aria-hidden />;
  return <span className="mt-[9px] h-[2px] w-2.5 shrink-0 rounded-full bg-fg-4" aria-hidden />;
}

/** Names that stay as they are written: variables, commands, paths. */
const CODE = /^(?:[A-Z][A-Z0-9_]{3,}|claude [a-z-]+|apiKeyHelper|\/[a-z]+)$/;
function Label({ text }: { text: string }) {
  return CODE.test(text) ? (
    <code className="font-mono text-[12.5px] text-[#9fc6ee]" dir="ltr">
      {text}
    </code>
  ) : (
    <Bidi text={text} />
  );
}

function CellView({ c, strong = false }: { c: Cell; strong?: boolean }) {
  return (
    <span className="flex items-start gap-2.5">
      <Glyph m={c.m} />
      <span className={strong ? "text-foreground" : "text-fg-2"}>
        <Label text={c.t} />
      </span>
    </span>
  );
}

function Heading({ eyebrow, title, lead, id, h1 = false }: { eyebrow: string; title: string; lead?: string; id?: string; h1?: boolean }) {
  const H = h1 ? "h1" : "h2";
  return (
    <div className="max-w-3xl">
      <div className="eyebrow">{eyebrow}</div>
      <H id={id} className="mt-4 text-[clamp(32px,3.8vw,52px)] font-semibold leading-[1.04] tracking-[-0.04em]">
        {title}
      </H>
      {lead && (
        <p className="mt-5 text-[16.5px] leading-relaxed text-fg-2">
          <Bidi text={lead} />
        </p>
      )}
    </div>
  );
}

/**
 * A comparison as rows: a table from a laptop up, and on a phone each row as
 * a small card with both answers under its name, so nothing scrolls sideways.
 */
function Compare({ rows, rc, ap, first, hideFirst = false }: { rows: Row[]; rc: string; ap: string; first: string; hideFirst?: boolean }) {
  return (
    <>
      <div className="mt-10 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] phone:hidden">
        <table className="w-full border-collapse text-start text-[14.5px]">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03]">
              <th scope="col" className="w-[30%] px-5 py-4 text-start text-[12.5px] font-normal text-fg-3">
                <span className={hideFirst ? "sr-only" : undefined}>{first}</span>
              </th>
              <th scope="col" className="w-[35%] px-5 py-4 text-start text-[13.5px] font-medium text-fg-2">{rc}</th>
              <th scope="col" className="w-[35%] bg-[#2aabee]/[0.07] px-5 py-4 text-start text-[13.5px] font-semibold text-white">{ap}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k} className="border-b border-white/[0.06] last:border-0">
                <th scope="row" className="px-5 py-3.5 text-start align-top font-normal text-fg-2">
                  <Label text={r.k} />
                </th>
                <td className="px-5 py-3.5 align-top">
                  <CellView c={r.rc} />
                </td>
                <td className="bg-[#2aabee]/[0.05] px-5 py-3.5 align-top">
                  <CellView c={r.ap} strong />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-8 hidden gap-3 phone:grid">
        {rows.map((r) => (
          <li key={r.k} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="text-[13px] text-fg-3">
              <Label text={r.k} />
            </div>
            <div className="mt-3 grid gap-2.5 text-[14px]">
              <div>
                <div className="mb-1 text-[11.5px] text-fg-4">{rc}</div>
                <CellView c={r.rc} />
              </div>
              <div className="rounded-xl bg-[#2aabee]/[0.07] px-3 py-2.5">
                <div className="mb-1 text-[11.5px] font-medium text-[#6ab3f3]">{ap}</div>
                <CellView c={r.ap} strong />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Which of the four roles may do what, in the words the home page uses. */
const ROLES = ["owner", "admin", "user", "read_only"] as const;

/* ---------------- the page ---------------- */

export default async function VsRemoteControl({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isVsLocale(raw)) notFound();
  const locale: VsLocale = raw;
  const t = VS[locale];
  const home = dictOf(locale);
  const roles = home.places.roles;
  const can: (boolean | string)[][] = [
    [true, true, true, false],
    [true, true, true, false],
    [true, true, false, false],
    [true, true, roles.ownChat, false],
    [roles.anywhere, roles.anywhere, roles.rootFolder, roles.rootFolder],
    [true, true, false, false],
  ];
  const url = `${SITE}/${locale}${VS_PATH}`;
  const go = arrow(locale);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": `${url}#webpage`,
          url,
          name: t.meta.title,
          description: t.meta.description,
          inLanguage: locale,
          datePublished: PUBLISHED,
          dateModified: CHECKED,
          publisher: { "@id": ORG_ID },
        }}
      />
      <JsonLd data={faqPage(locale, t.faq.items, url)} />
      <JsonLd
        data={breadcrumbs([
          { name: "aipager", url: `${SITE}/${locale}` },
          { name: t.meta.title, url },
        ])}
      />

      {/* ---------- full comparison ---------- */}
      <section id="compare" className="scroll-mt-20 pb-20 pt-14 sm:pb-28 sm:pt-20">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.table.eyebrow} title={t.table.title} h1 />
          <p className="mt-4 text-[13px] text-fg-4">
            <time dateTime={CHECKED}>{t.checked.line}</time>{" "}
            <a href={RC_DOCS} className="underline decoration-white/20 underline-offset-2 hover:text-fg-2">
              {t.checked.docs}
            </a>
          </p>
          <Compare rows={t.table.rows} rc={t.table.rc} ap={t.table.ap} first={t.table.eyebrow} hideFirst />

          {/* the fair part */}
          <div className="mt-14 grid gap-6 rounded-3xl border border-white/10 bg-[linear-gradient(135deg,rgb(255_255_255/0.035),transparent)] p-7 sm:p-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12">
            <div>
              <h3 className="text-[24px] font-semibold tracking-[-0.03em] text-white">{t.fair.title}</h3>
              <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
                <Bidi text={t.fair.body} />
              </p>
            </div>
            <ul className="grid content-center gap-2.5 text-[14.5px] text-fg-2">
              {t.fair.points.map((p) => (
                <li key={p} className="flex items-center gap-2.5">
                  <Glyph m="yes" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- teams ---------- */}
      <section id="teams" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.team.eyebrow} title={t.team.title} lead={t.team.lead} />
          <blockquote className="mt-6 max-w-3xl border-s-2 border-[#e8737d]/60 ps-4 text-[14.5px] leading-relaxed text-fg-3">
            {t.team.rcSays}{" "}
            <a href={SHARE_DOCS} aria-label={t.team.shareDocs} className="underline decoration-white/20 underline-offset-2 hover:text-fg-2">
              {go}
            </a>
          </blockquote>
          <div className="mt-14">
            <TeamChat c={t.team.chat} locale={locale} />
          </div>

          {/* the four roles */}
          <div className="mt-24 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <h3 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-white">{t.team.rolesTitle}</h3>
            <p className="text-[15.5px] leading-relaxed text-fg-2">
              <Bidi text={t.team.rolesLead} />
            </p>
          </div>
          <div className="mt-8 overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.02] phone:hidden">
            <table className="w-full min-w-[620px] border-collapse text-start">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="px-5 py-3.5 text-start text-[13px] font-normal text-fg-3">{roles.can}</th>
                  {ROLES.map((r) => (
                    <th key={r} className="w-[14%] px-3 py-3.5 text-start font-mono text-[13px] font-normal text-fg-2" dir="ltr">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roles.rows.map((what, r) => (
                  <tr key={what} className="border-b border-white/[0.06] last:border-0">
                    <td className="px-5 py-3 text-[14.5px] text-fg-2">
                      <Bidi text={what} />
                    </td>
                    {can[r].map((v, i) => (
                      <td key={ROLES[i]} className="px-3 py-3 text-[14px]">
                        {v === true ? <span className="text-live">✓</span> : v === false ? <span className="text-fg-4">✕</span> : <span className="text-fg-3">{v}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6 hidden phone:block">
            <div className="grid grid-cols-4 gap-1 border-b border-white/10 pb-2.5 text-center font-mono text-[11.5px] text-fg-2">
              {ROLES.map((r) => (
                <span key={r} dir="ltr">
                  {r}
                </span>
              ))}
            </div>
            <ul className="divide-y divide-white/[0.06] border-b border-white/[0.06]">
              {roles.rows.map((what, r) => (
                <li key={what} className="py-3">
                  <div className="text-[14px] text-fg-2">
                    <Bidi text={what} />
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 items-center gap-1 text-center text-[14px]">
                    {can[r].map((v, i) => (
                      <span key={ROLES[i]}>{v === true ? <span className="text-live">✓</span> : v === false ? <span className="text-fg-4">✕</span> : <span className="text-[12px] leading-tight text-fg-3">{v}</span>}</span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* what teams do with it */}
          <h3 className="mt-20 text-[26px] font-semibold tracking-[-0.03em] text-white">{t.team.scenariosTitle}</h3>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.team.scenarios.map((s) => (
              <div key={s.t} className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-[#0d1116] p-6">
                <div className="text-[17px] font-semibold tracking-[-0.02em] text-white">{s.t}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-fg-2">
                  <Bidi text={s.b} />
                </p>
                {s.code && (
                  <code className="mt-4 block rounded-xl bg-black/40 px-3 py-2 font-mono text-[12px] leading-relaxed text-[#9fc6ee] [overflow-wrap:anywhere]" dir="ltr">
                    {s.code}
                  </code>
                )}
              </div>
            ))}
            <div className="flex flex-col justify-between rounded-3xl border border-dashed border-white/12 p-6">
              <p className="text-[14px] leading-relaxed text-fg-3">
                <Bidi text={t.team.caveat} />
              </p>
              <a href={`/${locale}/docs/groups`} className="mt-5 text-[14px] text-accent hover:underline">
                {t.team.link} {go}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- sign-in ---------- */}
      <section id="sign-in" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.signin.eyebrow} title={t.signin.title} lead={t.signin.lead} />
          <Compare rows={t.signin.rows} rc={t.signin.rc} ap={t.signin.ap} first={t.signin.eyebrow} hideFirst />
          <div className="mt-6 grid gap-3 text-[13.5px] leading-relaxed text-fg-3 lg:grid-cols-2 lg:gap-10">
            <p>
              <Bidi text={t.signin.how} />
            </p>
            <p>
              <Bidi text={t.signin.tested} />
            </p>
          </div>
        </div>
      </section>

      {/* ---------- in your pocket ---------- */}
      <section id="phone" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.pocket.eyebrow} title={t.pocket.title} lead={t.pocket.lead} />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {t.pocket.items.map((p) => (
              <div key={p.t} className="flex flex-col rounded-3xl border border-white/10 bg-[#0d1116] p-6">
                <div className="text-[18px] font-semibold tracking-[-0.02em] text-white">{p.t}</div>
                <div className="mt-4 flex gap-2.5 text-[13.5px] leading-relaxed text-fg-3">
                  <Glyph m={p.rcM} />
                  <span>
                    <span className="text-fg-4">Remote Control · </span>
                    <Bidi text={p.rc} />
                  </span>
                </div>
                <div className="mt-3 flex gap-2.5 rounded-2xl bg-[#2aabee]/[0.08] px-3 py-2.5 text-[14px] leading-relaxed text-foreground">
                  <Glyph m="yes" />
                  <span>
                    <Bidi text={p.ap} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- sessions ---------- */}
      <section id="sessions" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.life.eyebrow} title={t.life.title} lead={t.life.lead} />
          <Compare rows={t.life.rows} rc="Remote Control" ap="aipager" first={t.life.event} />
        </div>
      </section>

      {/* ---------- what people ask Anthropic for ---------- */}
      <section id="asks" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[76rem]">
          <Heading eyebrow={t.asks.eyebrow} title={t.asks.title} lead={t.asks.lead} />
          <ol className="mt-12 grid gap-3">
            {t.asks.items.map((a) => (
              <li key={a.n}>
                <a
                  href={issueUrl(a.n)}
                  className="group grid items-center gap-4 rounded-3xl border border-white/10 bg-[#0d1116] p-5 transition-colors hover:border-white/20 sm:grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)] sm:p-6"
                >
                  <span className="flex items-baseline gap-1.5 sm:flex-col sm:gap-0">
                    <span className="font-mono text-[26px] font-semibold tracking-[-0.03em] text-white">{digits(String(a.votes), locale)}</span>
                    <span className="text-[11.5px] text-fg-4">{t.asks.votes}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[11.5px] text-fg-4" dir="ltr">
                      anthropics/claude-code #{a.n}
                    </span>
                    <span className="mt-1 block text-[15px] leading-snug text-fg-2 group-hover:text-foreground" dir="ltr" lang="en">
                      {a.t}
                    </span>
                  </span>
                  <span className="flex gap-2.5 rounded-2xl bg-[#2aabee]/[0.08] px-3 py-2.5 text-[14px] leading-relaxed text-foreground">
                    <Glyph m="yes" />
                    <span>
                      <Bidi text={a.ap} />
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[13px] text-fg-4">
            <Bidi text={t.asks.note} />
          </p>
        </div>
      </section>

      {/* ---------- questions ---------- */}
      <section id="faq" className="border-t border-white/[0.06] py-20 sm:py-28">
        <div className="wrap !max-w-[56rem]">
          <h2 className="text-[clamp(32px,3.8vw,52px)] font-semibold tracking-[-0.04em]">{t.faq.title}</h2>
          <div className="mt-10 divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {t.faq.items.map((f) => (
              <div key={f.q} className="py-7">
                <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-white">{f.q}</h3>
                <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
                  <Bidi text={f.a} />
                </p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-[12.5px] leading-relaxed text-fg-4">
            <Bidi text={t.sources} />
          </p>
        </div>
      </section>

      {/* ---------- install, step by step ---------- */}
      <section id="install" className="relative overflow-hidden border-t border-white/[0.06] py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgb(42_171_238/0.16),transparent_55%)]" />
        <div className="wrap relative !max-w-[76rem]">
          <div className="text-center">
            <h2 className="mx-auto max-w-4xl text-[clamp(36px,5vw,72px)] font-semibold leading-[1] tracking-[-0.05em]">{t.cta.title}</h2>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-fg-2">
              <Bidi text={t.cta.lead} />
            </p>
          </div>
          <ol className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {t.cta.steps.map((st, i) => (
              <li key={st.t} className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-[#0d1116]/90 p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#2aabee] font-mono text-[12px] font-semibold text-white">{digits(String(i + 1), locale)}</span>
                  <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">{st.t}</span>
                </div>
                <p className="mb-auto mt-3 text-[14.5px] leading-relaxed text-fg-2">
                  <Bidi text={st.b} />
                </p>
                {st.code && (
                  <div dir="ltr" className="mt-4 flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/40 py-1.5 pe-1.5 ps-3 font-mono text-[12.5px]">
                    <span className="text-accent">$</span>
                    <span className="min-w-0 flex-1 text-foreground [overflow-wrap:anywhere]">{st.code}</span>
                    <CopyButton
                      text={st.code}
                      label={t.cta.copy}
                      done={t.cta.done}
                      className="shrink-0 rounded-lg border border-white/12 px-3 py-1.5 text-[12px] text-fg-2 transition-colors hover:border-accent hover:text-foreground"
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13.5px] text-fg-3">
            <a href={`/${locale}/docs/install-with-an-agent`} className="text-accent hover:underline">
              {t.cta.agent} {go}
            </a>
            <span className="font-mono text-[12px]">{t.cta.meta}</span>
          </div>
        </div>
      </section>
    </>
  );
}
