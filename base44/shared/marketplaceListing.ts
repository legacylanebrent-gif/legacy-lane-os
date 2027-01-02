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
 * Sale published → its items join the marketplace: items made from sale photos,
 * and items the operator chose to list. Their draft listings go live together.
 */
export async function activateSaleListings(service: any, saleId: string) {
  const result = { activated: 0, opened: 0 };
  if (!saleId) return result;

  const items = rows(await service.entities.Item.filter(
    { estate_sale_id: saleId, marketplace_display_status: 'draft' },
    { limit: 500, fields: ['id', 'sales_channels', 'specs'] },
  )).filter((item: any) => {
    const choice = item.specs?.list_on_publish;
    if (choice === false) return false;
    return choice === true || !!item.specs?.photo_source || (item.sales_channels || []).includes('marketplace');
  });
  if (items.length === 0) return result;

  const listings = await listingsFor(service, items);
  const drafts = new Map(listings.filter((l: any) => l.status === 'DRAFT').map((l: any) => [l.item_id, l]));
  const updates = items
    .filter((item: any) => drafts.has(item.id) || !(item.sales_channels || []).includes('marketplace'))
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
  await service.entities.Item.bulkUpdate(items.map((item: any) => {
    const channels = item.sales_channels.filter((c: string) => c !== 'marketplace');
    return {
      id: item.id,
      sales_channels: channels.length ? channels : ['inventory'],
      marketplace_display_status: 'draft',
      specs: { ...(item.specs || {}), list_on_publish: true },
    };
  }));
}