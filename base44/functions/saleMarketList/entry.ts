import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizePhotoSale } from '../../shared/photoStore.ts';
import { createDraftListing, isPublicSale } from '../../shared/marketplaceListing.ts';
import { photoSourceOf } from '../../shared/photoItemPromotion.ts';

const rowsOf = (page: any): any[] => (Array.isArray(page) ? page : page?.items || []);

/** The operator's marketplace list for a sale, and posting its inventory items live. */
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Sign in required' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    if (!body.sale_id) return Response.json({ error: 'sale_id is required' }, { status: 400 });

    const service = base44.asServiceRole;
    const sale = await service.entities.EstateSale.get(body.sale_id);
    authorizePhotoSale(sale, user);
    const Choices = service.entities.PhotoMarketChoice;
    const list = async () => rowsOf(await Choices.filter({ sale_id: sale.id }, 'created_date', 2000));

    if (body.action === 'price_display') {
      const Settings = service.entities.SalePriceDisplay;
      const [saved] = rowsOf(await Settings.filter({ sale_id: sale.id }));
      // Without `show` this only reads the current choice.
      if (typeof body.show === 'boolean') {
        if (saved) await Settings.update(saved.id, { show_before_sale: body.show });
        else await Settings.create({ sale_id: sale.id, show_before_sale: body.show });
        return Response.json({ show: body.show });
      }
      return Response.json({ show: !!saved?.show_before_sale });
    }

    if (body.action === 'list') return Response.json({ choices: await list() });

    if (body.action === 'choose') {
      // No choice means the photo goes back to be reviewed.
      await Choices.deleteMany({ sale_id: sale.id, photo_id: { $in: body.photo_ids || [] } });
      if (['list', 'skip'].includes(body.choice)) {
        await Choices.bulkCreate(body.photo_ids.map((photo_id: string) => ({ sale_id: sale.id, photo_id, choice: body.choice })));
      }
      // Keep the items in step, so a removed photo leaves the Marketplace too.
      const picked = new Set(body.photo_ids || []);
      const items = rowsOf(await service.entities.Item.filter({ estate_sale_id: sale.id }, 'created_date', 2000))
        .filter((item: any) => picked.has(photoSourceOf(item)?.photo_id));
      if (items.length) {
        const wants = body.choice === 'list';
        await service.entities.Item.bulkUpdate(items.map((item: any) => ({
          id: item.id,
          specs: { ...(item.specs || {}), list_on_publish: wants },
          ...(wants ? {} : { marketplace_display_status: 'draft' }),
        })));
        if (!wants) {
          await service.entities.MarketplaceItem.updateMany(
            { item_id: { $in: items.map((i: any) => i.id) }, status: 'ACTIVE' },
            { $set: { status: 'DRAFT' } },
          );
        }
      }
      return Response.json({ choices: await list() });
    }

    if (body.action === 'post') {
      const wanted = new Set(body.photo_ids || []);
      const items = rowsOf(await service.entities.Item.filter({ estate_sale_id: sale.id }, 'created_date', 2000))
        .filter((item: any) => wanted.has(photoSourceOf(item)?.photo_id));
      let posted = 0;
      let needsPrice = 0;
      for (const item of items) {
        if (item.status !== 'available') continue;
        if (!(item.price > 0)) { needsPrice += 1; continue; }
        const listing = await createDraftListing(service, { item, sale });
        if (!['DRAFT', 'ACTIVE'].includes(listing.status)) continue;
        // Before the sale is published the listing waits as a draft.
        const live = isPublicSale(sale);
        await service.entities.MarketplaceItem.update(listing.id, { ...(live ? { status: 'ACTIVE' } : {}), price: item.price });
        // The operator put this photo on the list, so it becomes the listing picture.
        const url = photoSourceOf(item).photo_url;
        await service.entities.Item.update(item.id, {
          marketplace_item_id: listing.id,
          specs: { ...(item.specs || {}), list_on_publish: true },
          ...(live ? {
            marketplace_display_status: 'active',
            sales_channels: [...new Set([...(item.sales_channels || []), 'marketplace'])],
          } : {}),
          ...(item.images?.length || !url ? {} : { images: [url] }),
        });
        posted += 1;
      }
      return Response.json({ posted, needs_price: needsPrice, on_publish: !isPublicSale(sale) });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('saleMarketList failed', { message: error.message, status: error.status });
    return Response.json({ error: error.message }, { status: error.status || 500 });
  }
}