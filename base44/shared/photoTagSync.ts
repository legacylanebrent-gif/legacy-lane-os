import { roundPrice } from './roundPrice.ts';

/**
 * Brings an existing item up to date with its photo, so a reprinted tag shows the
 * photo's current title and price. The QR code itself never changes.
 *
 * A new photo price becomes the item's opening price. A discount already applied
 * to the item is kept at the same percentage.
 */
export async function syncItemFromPhoto(service: any, { item, sale, user, title, price, photoUrl }: any) {
  if (item.status !== 'available') return;

  const update: any = {};
  if (title && title !== item.title) update.title = title;
  // Shoppers who scan the tag see the picture.
  if (photoUrl && !item.images?.length) update.images = [photoUrl];

  const opening = Number(item.original_price ?? item.price);
  const mayReprice = item.inventory_level !== 'HIGH_VALUE' || sale.operator_id === user.id || user.role === 'admin';
  if (price > 0 && price !== opening && mayReprice) {
    const discounted = opening > 0 && item.price > 0 && item.price !== opening;
    update.price = discounted ? Number(roundPrice(price * (item.price / opening))) : price;
    update.original_price = price;
  }
  if (!Object.keys(update).length) return;

  await service.entities.Item.update(item.id, update);

  if (item.marketplace_item_id) {
    const { title: newTitle, price: newPrice } = update;
    await service.entities.MarketplaceItem.update(item.marketplace_item_id, {
      ...(newTitle && { title: newTitle }),
      ...(newPrice && { price: newPrice }),
    });
  }

  if (update.price && update.price !== item.price) {
    await service.entities.Activity.create({
      user_id: user.id,
      activity_type: 'note',
      sale_id: sale.id,
      operator_id: sale.operator_id,
      item_id: item.id,
      subject: `Price changed — ${update.title || item.title || 'Item'}`,
      description: `$${item.price} → $${update.price} — updated from the sale photo`,
      status: 'completed',
      completed_date: new Date().toISOString(),
    });
  }
}