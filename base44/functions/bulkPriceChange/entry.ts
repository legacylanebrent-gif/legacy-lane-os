import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { loadAuthorizedSale } from '../../shared/saleAccess.ts';
import { roundPrice } from '../../shared/roundPrice.ts';

const rowsOf = (page: any): any[] => (Array.isArray(page) ? page : page?.items || []);

/**
 * Takes a percentage off the opening price of many items at once, so their
 * printed QR tags show the new price. 0% restores the opening price.
 * Only the sale operator or an admin may do it.
 */
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Sign in required' }, { status: 401 });

    const { sale_id, item_ids, percent_off } = await req.json().catch(() => ({}));
    const percent = Number(percent_off);
    if (!Array.isArray(item_ids) || !item_ids.length || item_ids.length > 500 || !(percent >= 0 && percent <= 90)) {
      return Response.json({ error: 'Choose up to 500 items and a percentage from 0 to 90' }, { status: 400 });
    }

    const service = base44.asServiceRole;
    const auth = await loadAuthorizedSale(service, user, sale_id);
    if (auth.error) return auth.error;
    const sale = auth.sale;
    if (sale.operator_id !== user.id && user.role !== 'admin') {
      return Response.json({ error: 'Only the sale operator can change prices in bulk' }, { status: 403 });
    }

    const items = rowsOf(await service.entities.Item.filter(
      { estate_sale_id: sale.id, id: { $in: item_ids } }, { limit: 500 },
    ));
    const updates: any[] = [];
    const history: any[] = [];
    for (const item of items) {
      if (item.status !== 'available' || item.excluded_from_discounts) continue;
      const opening = Number(item.original_price ?? item.price);
      if (!(opening > 0)) continue;
      const price = percent ? Number(roundPrice(opening * (1 - percent / 100))) : opening;
      if (!(price > 0) || price === item.price) continue;
      updates.push({ id: item.id, price, original_price: opening, marketplace_item_id: item.marketplace_item_id });
      history.push({
        user_id: user.id,
        activity_type: 'note',
        sale_id: sale.id,
        operator_id: sale.operator_id,
        item_id: item.id,
        subject: `Price changed — ${item.title || 'Item'}`,
        description: `$${item.price} → $${price} — bulk change, ${percent}% off opening price`,
        status: 'completed',
        completed_date: new Date().toISOString(),
      });
    }

    if (updates.length) {
      await service.entities.Item.bulkUpdate(updates.map(({ marketplace_item_id, ...update }) => update));
      const listed = updates.filter((u) => u.marketplace_item_id);
      if (listed.length) {
        await service.entities.MarketplaceItem.bulkUpdate(listed.map((u) => ({ id: u.marketplace_item_id, price: u.price })));
      }
      await service.entities.Activity.bulkCreate(history);
    }

    return Response.json({ changed: updates.length, unchanged: item_ids.length - updates.length });
  } catch (error: any) {
    console.error('bulkPriceChange failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}