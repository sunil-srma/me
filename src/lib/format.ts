// Dates from front matter (`2021-04-01`) are parsed as UTC midnight, so format in UTC to avoid
// off-by-one-day output on machines west of Greenwich.
const monthYear = new Intl.DateTimeFormat('en', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const fullDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatMonthYear = (date: Date): string => monthYear.format(date);
export const formatDate = (date: Date): string => fullDate.format(date);
export const toISODate = (date: Date): string => date.toISOString().slice(0, 10);

/** Inclusive month count rendered LinkedIn-style, e.g. "4 yrs 2 mos". */
export function formatDuration(start: Date, end: Date = new Date()): string {
  const months = Math.max(
    1,
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      (end.getUTCMonth() - start.getUTCMonth()) +
      1,
  );
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} yr${years === 1 ? '' : 's'}`);
  if (rest) parts.push(`${rest} mo${rest === 1 ? '' : 's'}`);
  return parts.join(' ');
}

export function readingTime(markdown = '', wordsPerMinute = 220): number {
  const words = markdown.match(/\S+/g)?.length ?? 0;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

/** Deterministic 7-char hex "commit hash" (FNV-1a) for the git-log styled timeline. */
export function shortHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** `enterprise-rag-assistant` → `enterpriseRagAssistant` (for the code-styled project cards). */
export function toIdentifier(slug: string): string {
  const camel = slug.replace(/[^a-z0-9]+([a-z0-9])/gi, (_, char: string) => char.toUpperCase());
  return /^[a-z_$]/i.test(camel) ? camel : `_${camel}`;
}
