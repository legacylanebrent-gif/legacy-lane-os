/**
 * Two-tier ISO scoring.
 *  - General match ("possible", 35-54): the same kind of item, e.g. any oil painting.
 *  - Detailed match ("strong", 60-100): the shopper's own details show up too — the
 *    brand or artist they named, or a style, material, color, era or full description.
 */

const stem = (word: string) => word
  .replace(/ies$/, 'y')
  .replace(/(ch|sh|x|ss)es$/, '$1')
  .replace(/s$/, '');

/** True when every word appears as a whole word (singular or plural) in the text. */
export function hasWords(text: string, words: string[]): boolean {
  if (!words.length) return false;
  const present = new Set(text.split(' ').map(stem));
  return words.every(w => present.has(stem(w)));
}

/**
 * Where the kind of item shows up. The kind is the search's item type or
 * subcategory, or the last word of its name ("Oil Painting" → painting).
 */
export function kindMatch(kinds: string[][], title: string, text: string): 'title' | 'text' | null {
  if (kinds.some(words => hasWords(title, words))) return 'title';
  // A single word mentioned only in a description ("crystal clear glass") is too loose.
  return kinds.some(words => words.length > 1 && hasWords(text, words)) ? 'text' : null;
}

export function tierScore(input: {
  kind: 'title' | 'text' | null;
  brandWanted: boolean;
  brandHit: boolean;
  attributeHit: boolean;
  fullWording: boolean;
  points: number;
}): { score: number; quality: 'strong' | 'possible' | null } {
  const { kind, brandWanted, brandHit, attributeHit, fullWording, points } = input;
  // A named brand or artist is required for a detailed match when the shopper gave one.
  const detailed = brandWanted
    ? brandHit && !!kind
    : fullWording || (attributeHit && !!kind);
  if (detailed) return { score: Math.max(60, Math.min(100, 40 + points)), quality: 'strong' };

  const extra = Math.max(0, Math.min(9, Math.round(points / 8)));
  if (kind) return { score: (kind === 'title' ? 45 : 35) + extra, quality: 'possible' };
  if (brandHit || points >= 32) return { score: 35 + extra, quality: 'possible' };
  return { score: Math.max(0, points), quality: null };
}