const BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const HAS_SCHEME_OR_FRAGMENT = /^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i;

/**
 * Resolves a root-relative path (`/projects/`) against the configured `base`, so links keep
 * working if the site is ever served from a sub-path. Absolute URLs, `mailto:` links and
 * fragments are returned unchanged.
 */
export function url(path = '/'): string {
  if (HAS_SCHEME_OR_FRAGMENT.test(path)) return path;
  return BASE + path.replace(/^\/+/, '');
}

export function isExternal(href: string): boolean {
  return /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(href);
}

/** Whether `pathname` is the page at `href` or one of its children ("/" only matches itself). */
export function isCurrent(pathname: string, href: string): boolean {
  const target = url(href);
  const current = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return target === BASE ? current === BASE : current.startsWith(target);
}
