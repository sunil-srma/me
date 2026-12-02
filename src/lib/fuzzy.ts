/**
 * Small fuzzy matcher for the command palette (no dependency needed for a few dozen items).
 * Returns `null` when `query` is not a subsequence of `text`; otherwise a score where higher is
 * better. Contiguous substrings, prefix matches and word-boundary hits score highest.
 */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();

  const substringAt = t.indexOf(q);
  if (substringAt !== -1) {
    const atBoundary = substringAt === 0 || /[\s/·._-]/.test(t[substringAt - 1] ?? '');
    return 1000 - substringAt + (atBoundary ? 200 : 0) - (t.length - q.length) * 0.1;
  }

  let score = 0;
  let streak = 0;
  let from = 0;
  for (const char of q) {
    if (char === ' ') continue;
    const at = t.indexOf(char, from);
    if (at === -1) return null;
    const atBoundary = at === 0 || /[\s/·._-]/.test(t[at - 1] ?? '');
    streak = at === from ? streak + 1 : 0;
    score += 10 + streak * 5 + (atBoundary ? 15 : 0) - Math.min(at - from, 10);
    from = at + 1;
  }
  return score;
}
