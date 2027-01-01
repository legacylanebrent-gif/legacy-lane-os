import { photoKeyOf } from '@/hooks/usePhotoSubItems';

const FURNITURE = /\b(furniture|chairs?|armchairs?|recliners?|tables?|sofas?|couch(es)?|loveseats?|dressers?|cabinets?|desks?|bookcases?|beds?|headboards?|nightstands?|stools?|bench(es)?|hutch(es)?|armoires?|sideboards?)\b/i;
export const MARKET_MIN_PRICE = 50;

const onSale = photos => photos.filter(p => !p.excluded_from_public && !p.skip_item);

/** The single-item photos that were split out of this photo. */
export function childrenOf(photo, photos, subItems) {
  const ids = new Set(subItems.rowsOf(photo).map(row => `sub-${row.id}`));
  return ids.size ? photos.filter(p => ids.has(p.pipeline?.id)) : [];
}

/** Every photo in sale order, with split singles directly under their group photo. */
export function priceListRows(photos, subItems) {
  const included = onSale(photos);
  const children = new Map(included.map(p => [p, childrenOf(p, included, subItems)]));
  const nested = new Set([...children.values()].flat());
  return included
    .filter(p => !nested.has(p))
    .flatMap((p, i) => [
      { photo: p, number: `${i + 1}`, indent: false },
      ...children.get(p).map((child, j) => ({ photo: child, number: `${i + 1}.${j + 1}`, indent: true })),
    ]);
}

const isFurniture = photo => FURNITURE.test(`${(photo.categories || []).join(' ')} ${photo.name || ''}`);

/** Furniture and $50+ items. A split group photo is left out: its singles stand for it. */
export function marketCandidates(photos, subItems) {
  const included = onSale(photos);
  return included.filter(p => !childrenOf(p, included, subItems).length
    && (Number(p.price) >= MARKET_MIN_PRICE || isFurniture(p)));
}

export const keyOfPhoto = photoKeyOf;