// @ts-check
/**
 * The blog's languages and its name in each, with nothing else in the
 * module: any component may import it (the footer does) without pulling in
 * the file-reading code in lib/blog-files.mjs.
 */

/** The languages the blog is written in. */
export const BLOG_LOCALES = /** @type {const} */ (["en", "fa"]);

/** The blog's own name in each of them. */
export const BLOG_NAME = /** @type {const} */ ({ en: "Blog", fa: "وبلاگ" });
