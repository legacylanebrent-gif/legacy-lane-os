import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { canSeeItemPrice, withPriceSettings } from '@/lib/saleItemAccess';
import { isSalePriceVisible } from '@/utils/saleAddressUtils';

/** Applies the pre-sale price rule to a marketplace listing. */
export default function useListingPrice(item, user) {
  const saleId = item?.estate_sale_id;
  const [loaded, setLoaded] = useState({ id: null, sale: null });

  useEffect(() => {
    if (!saleId) return;
    base44.entities.EstateSale.filter({ id: saleId })
      .then(withPriceSettings)
      .catch(() => [])
      .then(rows => setLoaded({ id: saleId, sale: rows[0] || null }));
  }, [saleId]);

  const ready = !saleId || loaded.id === saleId;
  const sale = ready ? loaded.sale : null;

  return {
    ready,
    sale,
    visible: ready && canSeeItemPrice(item, sale, user),
    // True while shoppers can't see the price, even if the current viewer is staff.
    hiddenFromShoppers: !!saleId && ready && (!sale || !isSalePriceVisible(sale)),
  };
}