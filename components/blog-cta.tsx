import { DocsCode } from "@/components/docs-code";
import { GitHubIcon } from "@/components/brand";
import type { BlogLocale } from "@/lib/blog";
import { BLOG_STRINGS } from "@/lib/blog-strings";
import { dictOf } from "@/lib/i18n";
import { arrow } from "@/lib/i18n/locales";

/**
 * The four lines from aipager's README (v1.8.2), word for word, comments
 * included: the same block a reader would copy from GitHub.
 */
const INSTALL = `curl -fsSL https://aipager.run/install | sh   # uv, pipx or Homebrew: whichever you have
aipager config                                # your bot token, your chat, Claude Code's hooks
aipager service install                       # keeps the daemon running after you log out
aipager session api                           # Claude Code in this folder, and in your chat`;

/** The end of every post: how to try it, and where to read more. */
export function BlogCta({ locale }: { locale: BlogLocale }) {
  const t = BLOG_STRINGS[locale].cta;
  const d = dictOf(locale);
  const to = arrow(locale);
  return (
    <aside className="mt-16 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-7">
      <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">{t.title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{t.lead}</p>
      <div className="docs">
        <DocsCode text={INSTALL} lang="sh" label={d.cta.copy} done={d.install.copied}>
          <code>{INSTALL}</code>
        </DocsCode>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14.5px]">
        <a href={`/${locale}`} className="text-accent underline underline-offset-4">
          {t.home} {to}
        </a>
        <a href={`/${locale}/docs/install-with-an-agent`} className="text-accent underline underline-offset-4">
          {t.agent} {to}
        </a>
        <a href="https://github.com/dev-aly3n/aipager" className="inline-flex items-center gap-2 text-fg-2 underline underline-offset-4 hover:text-foreground">
          <GitHubIcon size={14} /> {t.github}
        </a>
      </div>
    </aside>
  );
}
