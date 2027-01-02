/**
 * Pictures for an item's own page (where its QR tag leads). A split item has no
 * public gallery picture, so its own photo is shown here and nowhere else.
 */
export function itemPageImages(item) {
  if (item.images?.length) return item.images;
  const source = item.specs?.photo_source;
  return source?.photo_id?.startsWith('sub-') && source.photo_url ? [source.photo_url] : [];
}