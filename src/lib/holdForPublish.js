import { base44 } from '@/api/base44Client';

/** The item form's channels, including a marketplace choice waiting for publish. */
export const formChannels = (item) => {
  const channels = item.sales_channels || [];
  return item.specs?.list_on_publish && !channels.includes('marketplace') ? [...channels, 'marketplace'] : channels;
};

/** A sale item joins the marketplace (and becomes public) only once its sale is published. */
export async function holdForPublish(saleId, channels, specs) {
  if (!saleId) return { held: false, fields: { sales_channels: channels } };
  const [sale] = await base44.entities.EstateSale.filter({ id: saleId });
  const wants = channels.includes('marketplace');
  const held = wants && !['upcoming', 'active', 'completed'].includes(sale?.status);
  const others = channels.filter((c) => c !== 'marketplace');
  return {
    held,
    fields: {
      sales_channels: held ? (others.length ? others : ['inventory']) : channels,
      specs: { ...(specs || {}), list_on_publish: wants },
      ...(held ? { marketplace_display_status: 'draft' } : {}),
    },
  };
}