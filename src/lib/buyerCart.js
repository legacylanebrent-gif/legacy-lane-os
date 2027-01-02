import { base44 } from '@/api/base44Client';

export async function addItemToCart(userId, item) {
  const [cart] = await base44.entities.Cart.filter({ user_id: userId });
  const items = cart?.items || [];
  if (items.some((line) => line.item_id === item.id)) return;

  const next = [...items, {
    item_id: item.id,
    item_title: item.title,
    quantity: 1,
    price: item.price,
    seller_id: item.seller_id,
    seller_name: item.seller_name,
  }];
  const total = next.reduce((sum, line) => sum + (line.price || 0) * (line.quantity || 1), 0);
  if (cart) await base44.entities.Cart.update(cart.id, { items: next, total });
  else await base44.entities.Cart.create({ user_id: userId, items: next, total });
}

export async function addItemToWishlist(userId, item) {
  const saved = await base44.entities.SaleWishlistItem.filter({ user_id: userId, item_id: item.id });
  if (saved.length) return;
  await base44.entities.SaleWishlistItem.create({
    user_id: userId,
    item_id: item.id,
    item_title: item.title,
    sale_id: item.estate_sale_id || '',
  });
}