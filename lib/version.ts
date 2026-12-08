import release from "./aipager-version.json";

/**
 * The aipager release the site shows, fixed when the site is built. It is
 * written into `lib/aipager-version.json` by scripts/sync-docs.sh from the
 * release tag's `pyproject.toml`, in the same run that copies that release's
 * docs, so the version and the docs on every page always belong together.
 * There is nothing to fetch: the pages are static, and a new release reaches
 * them by the next deploy.
 */
export const AIPAGER_VERSION: string = release.version;

/**
 * The day that release was tagged (the tag commit's date, in UTC), written by
 * the same sync. Every home and docs page shows the version, and the docs
 * change only through a sync, so this is the day those pages last changed:
 * the sitemap's lastmod and the docs' "Updated" line both read it. A value
 * of any other shape would put a wrong date in front of search engines, so
 * it stops the build instead.
 */
export const RELEASE_DATE: string = release.date;
if (!/^\d{4}-\d{2}-\d{2}$/.test(RELEASE_DATE)) {
  throw new Error(`lib/aipager-version.json has date "${RELEASE_DATE}", not YYYY-MM-DD: run scripts/sync-docs.sh`);
}
