const RANK = { high: 0, medium: 1 };
// High-end dealer sites, whose asking prices run far above estate-sale prices.
const PREMIUM = /1st\s?dibs|chairish/i;
const isPremium = match => PREMIUM.test(`${match.source || ''} ${match.link || ''}`);

/**
 * The most likely search result for a photo: the best rating first, other sites ahead of
 * 1stDibs and Chairish. Weak results are never suggested. A dealer-site price is dropped,
 * so the item is priced from its title and description instead.
 */
export function suggestedMatch(photo) {
  const matches = photo?.pipeline?.jobs?.analysis?.research?.evidence?.matches || [];
  const best = matches
    .filter(m => m?.title && m.match in RANK)
    .sort((a, b) => RANK[a.match] - RANK[b.match] || isPremium(a) - isPremium(b))[0];
  if (!best) return null;
  return isPremium(best) ? { ...best, price: null } : best;
}

/** A suggestion is offered until the operator (or an earlier Use) has set the title. */
export const pendingSuggestion = photo =>
  (photo?.pipeline?.operator_fields || []).includes('name') ? null : suggestedMatch(photo);

/** Saves a search result's title, a matching description and its price (or an AI price). */
export async function applyMatch(photo, match, describe, save, { keepPrice = false } = {}) {
  const fields = {};
  const title = String(match?.title || '').trim();
  const price = Number(match?.price);
  const setPrice = !(keepPrice && photo.price > 0);
  if (setPrice && price > 0) fields.price = price;
  if (title) {
    fields.name = title;
    try {
      const found = await describe(photo, title, setPrice && !(price > 0));
      fields.description = found.description;
      if (setPrice && found.price > 0) fields.price = found.price;
    } catch {
      return false;
    }
  }
  if (!Object.keys(fields).length) return false;
  return save(photo, fields);
}