import type { Dict } from "@/lib/i18n";
import { Bidi } from "@/components/tg/rich";

/**
 * Every question with its answer, as plain HTML under the chat. The chat
 * answers only what a reader taps, so before this the answers existed only
 * in the script payload, where a crawler that never runs JavaScript (and
 * one that runs it but never clicks) could not read them. Closed by default
 * so the chat stays the way in; the same text is the page's FAQPage JSON-LD.
 * The page passes it into Ask as children, so it is rendered on the server
 * only and never shipped in the chat's client bundle.
 * Commands and paths inside an answer keep reading left to right in Persian
 * and Arabic (Bidi).
 */
export function FaqList({ t }: { t: Dict }) {
  return (
    <details className="group mt-14 rounded-2xl border border-white/[0.06] bg-white/[0.015]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium text-fg-2 transition-colors hover:text-foreground sm:px-6 [&::-webkit-details-marker]:hidden">
        {t.faq.all}
        <svg className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <dl className="px-5 pb-2 sm:px-6">
        {t.faq.items.map((item) => (
          <div key={item.q} className="border-t border-white/[0.06] py-5">
            <dt className="text-[16px] font-semibold tracking-[-0.01em] text-foreground">{item.q}</dt>
            <dd className="mt-2 max-w-3xl text-[15px] leading-relaxed text-fg-2">
              <Bidi text={item.a} />
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
