import { base44 } from '@/api/base44Client';
import { isSalePriceVisible, hasSaleStarted, hasSaleEnded } from '@/utils/saleAddressUtils';

/** Adds the seller's "show prices early" choice to each loaded sale. */
export async function withPriceSettings(sales) {
  if (!sales.length) return sales;
  const rows = await base44.entities.SalePriceDisplay
    .filter({ sale_id: { $in: sales.map(s => s.id) } })
    .catch(() => []);
  const shown = new Set(rows.filter(r => r.show_before_sale).map(r => r.sale_id));
  return sales.map(s => ({ ...s, show_prices_before_sale: shown.has(s.id) }));
}

/** Admins, the seller, and the sale's owner and team always see prices. */
export function isItemStaff(item, sale, user) {
  if (!user) return false;
  return user.role === 'admin'
    || item?.seller_id === user.id
    || sale?.operator_id === user.id
    || (sale?.sale_team || []).includes(user.id);
}

/** `sale` is null when the shopper can't read it yet (a draft), which keeps the price hidden. */
export function canSeeItemPrice(item, sale, user) {
  if (!item?.estate_sale_id || isItemStaff(item, sale, user)) return true;
  return !!sale && isSalePriceVisible(sale);
}

/** Why a shopper can't add this item to their cart, or null when they can. */
export function cartClosedReason(item, sale) {
  if (item.status !== 'available') return 'This item is no longer available.';
  if (!item.estate_sale_id) return null;
  if (sale && hasSaleEnded(sale)) return 'This sale has ended.';
  if (!sale || !hasSaleStarted(sale)) return 'Add to Cart opens when the sale starts.';
  return null;
}

export const sellerIdFor = (item, sale) => sale?.operator_id || item?.operator_id || item?.seller_id;