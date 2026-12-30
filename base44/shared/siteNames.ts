/**
 * Removes marketplace and website names from listing copy, so a title or
 * description never says where a comparable listing came from.
 */
const SITE = '(?:e-?bay(?:\\.com)?|etsy(?:\\.com)?|amazon(?:\\.(?:com|ca|de|co\\.[a-z]{2}))?(?!\\s+(?:kindle|echo|fire|river|rainforest|parrot))|facebook(?:\\s+marketplace)?|chairish|1st\\s?dibs|poshmark|mercari|worthpoint|live\\s?auctioneers|walmart(?:\\.com)?|wayfair|ruby\\s+lane|craigslist|offer\\s?up|pinterest|reddit|shopgoodwill|(?:www\\.)?[a-z0-9-]+\\.(?:com|net|co\\.uk))';

// "Vase | Vintage Shop on Etsy": the whole trailing segment is the site's label.
const TRAILING = new RegExp(`\\s*[|•·][^|•·]*\\b${SITE}\\b[^|•·]*$`, 'i');
// "... on eBay and Etsy", "... - Etsy UK", "(eBay)"
const MENTION = new RegExp(
  `\\s*(?:[-–—:|]\\s*|\\(\\s*)?(?:\\b(?:on|from|at|via)\\s+)?\\b${SITE}\\b(?:\\s*(?:,|and|&|or|/)\\s*${SITE}\\b)*(?:\\s+(?:UK|US)\\b)?\\s*\\)?`,
  'gi',
);

export function stripSiteNames(value: unknown): string {
  const text = String(value || '');
  const cleaned = text.replace(TRAILING, '').replace(MENTION, '');
  if (cleaned === text) return text.trim();
  const tidy = cleaned
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/^[\s\-–—:|,.]+|[\s\-–—:|,]+$/g, '');
  return tidy.charAt(0).toUpperCase() + tidy.slice(1);
}