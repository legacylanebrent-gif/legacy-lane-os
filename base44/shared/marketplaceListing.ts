/**
 * MARKETPLACE LISTINGS (server-side).
 *
 * An item's marketplace listing is a separate record tied to the inventory item.
 * The 'marketplace' sales channel makes an item publicly readable, so a sale's
 * items only get it once the sale is published. Until then the intent is kept in
 * specs.list_on_publish and any listing stays a DRAFT. Nothing here changes an
 * item's price or publishes a photo.
 */

const rows = (page: any): any[] => (Array.isArray(page) ? page : (page && page.items) || []);

export const isPublicSale = (sale: any): boolean => ['upcoming', 'active', 'completed'].includes(sale?.status);

function pickupAddress(sale: any): { address: string; zip: string } {
  const a = (sale && sale.property_address) || {};
  const address = a.formatted_address
    || [a.street, a.city, a.state, a.zip].filter(Boolean).join(', ');
  return { address: address || '', zip: a.zip || '' };
}

export function draftListingFor({ item, sale }: any) {
  const pickup = pickupAddress(sale);
  return {
    item_id: item.id,
    operator_id: item.operator_id || (sale && sale.operator_id) || item.seller_id,
    estate_sale_id: (sale && sale.id) || item.estate_sale_id || null,
    listing_type: 'FOR_SALE',
    price: Number(item.price) > 0 ? Number(item.price) : 0,
    shipping_option: 'BOTH',
    shipping_cost: 0,
    pickup_location_address: pickup.address,
    pickup_location_zip: pickup.zip,
    status: 'DRAFT',
  };
}

/** Creates the draft listing once; an existing listing is never duplicated. */
export async function createDraftListing(service: any, { item, sale }: any) {
  const existing = rows(await service.entities.MarketplaceItem.filter({ item_id: item.id }));
  if (existing.length > 0) return existing[0];
  return service.entities.MarketplaceItem.create(draftListingFor({ item, sale }));
}

const listingsFor = async (service: any, items: any[]) => (items.length === 0 ? [] : rows(
  await service.entities.MarketplaceItem.filter({ item_id: { $in: items.map((i: any) => i.id) } }, { limit: 500 }),
));

/**
 * Sale published → its items become viewable by shoppers (sale page, QR tags), and
 * ONLY the items the operator chose are listed on the Marketplace. A choice is the
 * item's specs.list_on_publish, or its photo being on the Step 6 list.
 */
export async function activateSaleListings(service: any, saleId: string) {
  const result = { activated: 0, opened: 0 };
  if (!saleId) return result;

  const items = rows(await service.entities.Item.filter(
    { estate_sale_id: saleId, marketplace_display_status: 'draft' },
    { limit: 500 },
  ));
  if (items.length === 0) return result;

  const listedPhotos = new Set(rows(await service.entities.PhotoMarketChoice.filter(
    { sale_id: saleId, choice: 'list' }, { limit: 2000 },
  )).map((c: any) => c.photo_id));
  const isChosen = (item: any) => item.specs?.list_on_publish === true
    || (item.specs?.list_on_publish !== false && listedPhotos.has(item.specs?.photo_source?.photo_id));

  const chosen = items.filter((item: any) => isChosen(item) && item.status === 'available' && item.price > 0);
  const listings = new Map((await listingsFor(service, chosen)).map((l: any) => [l.item_id, l]));
  const missing = chosen.filter((item: any) => !listings.has(item.id));
  if (missing.length > 0) {
    const sale = await service.entities.EstateSale.get(saleId);
    const created = await service.entities.MarketplaceItem.bulkCreate(missing.map((item: any) => draftListingFor({ item, sale })));
    created.forEach((l: any) => listings.set(l.item_id, l));
  }
  const drafts = new Map([...listings].filter(([, l]: any) => l.status === 'DRAFT'));

  const updates = items
    .filter((item: any) => item.specs?.photo_source || isChosen(item))
    .map((item: any) => {
      const listing: any = drafts.get(item.id);
      return {
        id: item.id,
        sales_channels: [...new Set([...(item.sales_channels || []), 'marketplace'])],
        ...(listing ? { marketplace_item_id: listing.id, marketplace_display_status: 'active' } : {}),
      };
    });

  if (drafts.size > 0) {
    await service.entities.MarketplaceItem.bulkUpdate([...drafts.values()].map((l: any) => ({ id: l.id, status: 'ACTIVE' })));
  }
  if (updates.length > 0) await service.entities.Item.bulkUpdate(updates);

  result.activated = drafts.size;
  result.opened = updates.length;
  return result;
}

/** Sale unpublished → its items leave the marketplace until it is published again. */
export async function withdrawSaleListings(service: any, saleId: string) {
  const items = rows(await service.entities.Item.filter(
    { estate_sale_id: saleId, sales_channels: 'marketplace' },
    { limit: 500, fields: ['id', 'sales_channels', 'specs'] },
  ));
  if (items.length === 0) return;

  const live = (await listingsFor(service, items)).filter((l: any) => l.status === 'ACTIVE');
  if (live.length > 0) {
    await service.entities.MarketplaceItem.bulkUpdate(live.map((l: any) => ({ id: l.id, status: 'DRAFT' })));
  }
  const wasListed = new Set(live.map((l: any) => l.item_id));
  await service.entities.Item.bulkUpdate(items.map((item: any) => {
    const channels = item.sales_channels.filter((c: string) => c !== 'marketplace');
    return {
      id: item.id,
      sales_channels: channels.length ? channels : ['inventory'],
      marketplace_display_status: 'draft',
      // Only what was really listed is remembered as a choice.
      ...(wasListed.has(item.id) ? { specs: { ...(item.specs || {}), list_on_publish: true } } : {}),
    };
  }));
}