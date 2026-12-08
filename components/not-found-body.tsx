import { Mark } from "@/components/brand";

/**
 * What a reader sees at an address that does not exist: plain server HTML
 * with nothing to run, so it reads the same with JavaScript off. English,
 * because a 404 cannot know the reader's language; the root link sends them
 * to their own (middleware.ts picks it).
 */
export function NotFoundBody() {
  return (
    <main className="wrap flex min-h-dvh flex-col items-center justify-center py-24 text-center">
      <a href="/" className="inline-flex items-center gap-2.5 font-medium tracking-[-0.025em]">
        <Mark size={28} />
        <span>
          aipager<span className="text-accent">.</span>run
        </span>
      </a>
      <p className="mt-12 font-mono text-[13px] tracking-[0.14em] text-fg-3">404</p>
      <h1 className="mt-3 text-[clamp(32px,4vw,48px)] font-semibold leading-[1.05] tracking-[-0.04em]">Page not found</h1>
      <p className="mt-4 max-w-md text-[16px] leading-relaxed text-fg-2">There is no page at this address. It may have moved, or the link may have a typo in it.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[15px]">
        <a href="/" className="text-accent underline underline-offset-4">
          aipager home
        </a>
        <a href="/en/docs" className="text-accent underline underline-offset-4">
          Docs
        </a>
      </div>
    </main>
  );
}
