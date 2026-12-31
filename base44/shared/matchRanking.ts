/**
 * Ranks each search result as a high, medium or weak match for the pictured item.
 * Only high and medium results may move the price.
 */
const RANK = { high: 0, medium: 1, weak: 2 };

export const MATCH_RATINGS_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: { result: { type: 'integer' }, match: { type: 'string', enum: ['high', 'medium', 'weak'] } },
    required: ['result', 'match'],
  },
};

export const MATCH_RATINGS_PROMPT = [
  '- match_ratings: rate EVERY numbered search result, comparing its title with the photograph. "high" = clearly the same item or model (same form, material, maker or pattern). "medium" = the same kind of item with a similar form and quality, but a different or unconfirmed maker, size or style. "weak" = loosely related, a different object, a part or accessory, or too vague to tell.',
  '- suggested_price, price_low and price_high must rest ONLY on the results you rated "high" or "medium", giving "high" the most weight. Ignore the prices of "weak" results completely.',
].join('\n');

/** Attaches each result's rating and puts the best first, priced ones ahead within a rating. */
export function rankMatches(matches, ratings) {
  return matches
    .map((m, i) => {
      const rating = (ratings || []).find(r => Number(r?.result) === i + 1)?.match;
      return { ...m, match: rating in RANK ? rating : 'weak' };
    })
    .sort((a, b) => RANK[a.match] - RANK[b.match] || Number(b.price > 0) - Number(a.price > 0));
}

/** Asking prices of the high and medium results. */
export function comparablePrices(ranked) {
  return ranked.filter(m => m.match !== 'weak' && m.price > 0).map(m => m.price);
}