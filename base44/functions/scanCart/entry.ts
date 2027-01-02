import { createClientFromRequest } from 'npm:@base44/sdk@0.8.78';

// Lets a sale's cashier read a shopper's cart from its QR code, and remove what was sold.
// Shoppers' carts are private, so this runs as service role after checking the cashier.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Please sign in first' }, { status: 401 });

    const { action, sale_id, customer_id, item_ids } = await req.json().catch(() => ({}));
    if (typeof sale_id !== 'string' || typeof customer_id !== 'string' || !sale_id || !customer_id) {
      return Response.json({ error: 'Invalid cart QR code' }, { status: 400 });
    }

    const db = base44.asServiceRole.entities;
    const [sale] = await db.EstateSale.filter({ id: sale_id });
    if (!sale) return Response.json({ error: 'Sale not found' }, { status: 404 });
    const isStaff = user.role === 'admin' || sale.operator_id === user.id || (sale.sale_team || []).includes(user.id);
    if (!isStaff) return Response.json({ error: 'Only this sale\'s team can scan carts' }, { status: 403 });

    const [cart] = await db.Cart.filter({ user_id: customer_id });
    const lines = cart?.items || [];
    if (!lines.length) return Response.json({ error: 'This customer\'s cart is empty' }, { status: 404 });

    const ids = lines.map((l) => l.item_id).filter(Boolean);
    const items = await db.Item.filter({ id: { $in: ids }, estate_sale_id: sale_id });

    if (action === 'complete') {
      const sold = new Set((Array.isArray(item_ids) ? item_ids : []).filter((id) => items.some((i) => i.id === id)));
      const remaining = lines.filter((l) => !sold.has(l.item_id));
      const total = remaining.reduce((sum, l) => sum + (l.price || 0) * (l.quantity || 1), 0);
      await db.Cart.update(cart.id, { items: remaining, total });
      return Response.json({ success: true });
    }

    // Prices come from the item records, never from the shopper's saved cart.
    const sellable = lines.flatMap((line) => {
      const item = items.find((i) => i.id === line.item_id && i.status === 'available');
      return item ? [{ item_id: item.id, item_title: item.title, quantity: line.quantity || 1, price: item.price || 0 }] : [];
    });
    return Response.json({ items: sellable, skipped: lines.length - sellable.length });
  } catch (error) {
    if (error.status === 429) {
      return Response.json({ error: 'Busy, please scan again shortly' }, { status: 429, headers: { 'Retry-After': '60' } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}