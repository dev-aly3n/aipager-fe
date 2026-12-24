import { BotAvatar } from "@/components/brand";
import { Bidi, Rich } from "@/components/tg/rich";
import { botOf, fill } from "@/lib/i18n/bot";
import { digits, type Locale } from "@/lib/i18n/locales";
import type { VsCopy } from "@/lib/vs-remote-control";

/** The people in the demo group, with the role each one holds there. */
const PEOPLE = {
  bob: { color: "#faa774", initials: "B", handle: "@bob", role: "user" },
  sara: { color: "#b18cff", initials: "S", handle: "@sara", role: "admin" },
  lead: { color: "#4fd693", initials: "L", handle: "@lead", role: "admin" },
  pm: { color: "#e8737d", initials: "P", handle: "@pm", role: "read_only" },
} as const;
type Who = keyof typeof PEOPLE;

function Person({ who, children }: { who: Who; children: React.ReactNode }) {
  const p = PEOPLE[who];
  return (
    <div className="flex items-end gap-2">
      <span
        className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full text-[12.5px] font-semibold text-white"
        style={{ background: `linear-gradient(160deg, ${p.color}, color-mix(in oklab, ${p.color} 62%, #000))` }}
        aria-hidden
      >
        {p.initials}
      </span>
      <div className="max-w-[84%] rounded-[14px] rounded-es-[5px] bg-[#182533] px-3 py-2">
        <div className="flex items-baseline gap-2 text-[12.5px] font-semibold" style={{ color: p.color }}>
          <span dir="ltr">{p.handle}</span>
          <span className="font-mono text-[10.5px] font-normal text-[#7d8b99]" dir="ltr">
            {p.role}
          </span>
        </div>
        <div className="mt-0.5" dir="auto">
          {children}
        </div>
      </div>
    </div>
  );
}

function Bot({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <BotAvatar size={30} />
      <div className="max-w-[84%] rounded-[14px] rounded-es-[5px] bg-[#182533] px-3 py-2">
        <div className="text-[12.5px] font-semibold text-[#6ab3f3]">aipager</div>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}

/** A numbered marker that ties a moment in the chat to its note beside it. */
function Pin({ n, locale }: { n: number; locale: Locale }) {
  return (
    <span className="absolute -start-3 top-2 grid h-6 w-6 place-items-center rounded-full bg-[#2aabee] font-mono text-[11.5px] font-semibold text-white shadow-[0_0_0_4px_#0e1621]" aria-hidden>
      {digits(String(n), locale)}
    </span>
  );
}

/**
 * A team's Telegram group, the way aipager runs it: a user's shell command is
 * refused before it runs, an admin's deploy waits for a tap, the
 * read_only member cannot tap, and the lead's Allow is posted with a name.
 * The bot's own lines are aipager's words in this language; the people's
 * words and the notes come from the page's copy.
 */
export function TeamChat({ c, locale }: { c: VsCopy["team"]["chat"]; locale: Locale }) {
  const bot = botOf(locale);
  const keys = [bot.allow, bot.deny, bot.always, bot.stop];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-12">
      <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#0e1621] shadow-[0_40px_120px_-40px_rgb(42_171_238/0.35)]">
        {/* the group's header and its pinned bar */}
        <div className="flex items-center gap-3 border-b border-black/40 bg-[#17212b] px-4 py-3">
          <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#3fa9f5,#1d5d8c)] text-[14px] font-semibold text-white" aria-hidden>
            BT
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[15px] font-semibold text-white" dir="ltr">
              backend-team
            </div>
            <div className="truncate text-[12px] text-[#7d8b99]">{c.members}</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 border-b border-black/40 bg-[#17212b]/80 px-4 py-2 text-[12.5px]">
          <span className="h-7 w-[3px] shrink-0 rounded-full bg-[#2aabee]" aria-hidden />
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-[#6ab3f3]">{c.pinned}</div>
            <div className="truncate text-[#dfe7ef]">
              <Rich html={fill(bot.tpl.pinWaiting, { session: "deploy", summary: "Bash: make deploy-staging" })} />
            </div>
          </div>
        </div>
        <div className="tg-pattern flex flex-col gap-3.5 px-4 py-5 text-[13.5px] leading-[1.42] text-[#f1f5f9] sm:px-6">
          <div className="relative">
            <Pin n={1} locale={locale} />
            <div className="flex flex-col gap-2 ps-4">
              <Person who="bob">
                <span dir="ltr">@aipagerbot /api</span>{" "}
                {c.bobAsks}
              </Person>
              <Bot>
                <Rich html={fill(bot.tpl.blocked, { session: "api", tool: "Bash", person: "@bob", role: "user" })} />
              </Bot>
            </div>
          </div>
          <div className="relative">
            <Pin n={2} locale={locale} />
            <div className="flex flex-col gap-2 ps-4">
              <Person who="sara">
                <span dir="ltr">@aipagerbot /deploy</span>{" "}
                {c.saraAsks}
              </Person>
              <Bot>
                <div className="relative my-1 rounded-[6px] border-s-[3px] border-[#e8737d] bg-[#2a2029]/80 py-1 ps-2.5 pe-4 leading-[1.38]">{c.claudeSays}</div>
                <div className="mt-1 rounded-lg bg-black/25 px-2.5 py-2">
                  <div>🔐 Bash</div>
                  <code className="mt-1 block font-mono text-[12px] text-[#ffc774]" dir="ltr">
                    make deploy-staging
                  </code>
                </div>
                <div className="mt-2 border-t border-white/[0.07] pt-1.5">
                  <Rich html={fill(bot.tpl.permHead, { session: "deploy" })} />
                </div>
              </Bot>
              <div className="grid max-w-[84%] grid-cols-2 gap-1 ps-[38px]">
                {keys.map((k, i) => (
                  <span key={k} className={`rounded-lg px-2 py-[7px] text-center text-[12.5px] font-medium text-white ${i === 0 ? "bg-[#2e7d57]" : "bg-[#1f3246]/90"}`}>
                    {k}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="relative">
            <Pin n={3} locale={locale} />
            <div className="ps-4">
              <div className="mx-auto w-fit max-w-full rounded-full bg-black/45 px-3.5 py-1.5 text-center text-[12px] text-[#dfe7ef]">
                <span dir="ltr" className="font-medium" style={{ color: PEOPLE.pm.color }}>
                  @pm
                </span>{" "}
                · {c.pmTaps}
              </div>
            </div>
          </div>
          <div className="relative">
            <Pin n={4} locale={locale} />
            <div className="ps-4">
              <Bot>
                <Rich html={fill(bot.tpl.answerLine, { icon: "✅", session: "deploy", verb: bot.line.verbAllow, detail: "@lead · Bash: make deploy-staging" })} />
                <div className="mt-1 text-end text-[11px] text-[#7d8b99]">{digits("21:04", locale)}</div>
              </Bot>
            </div>
          </div>
        </div>
      </div>

      {/* what just happened, one note per marker */}
      <ol className="grid gap-5">
        {c.notes.map((n, i) => (
          <li key={n.t} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
            <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-full border border-[#2aabee]/50 font-mono text-[12px] text-[#6ab3f3]">{digits(String(i + 1), locale)}</span>
            <div>
              <div className="text-[16px] font-semibold tracking-[-0.02em] text-white">{n.t}</div>
              <p className="mt-1 text-[14.5px] leading-relaxed text-fg-2">
                <Bidi text={n.b} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
