import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { stepProgress } from '@/lib/stepFlow';

const listKey = saleId => `priceListGenerated:${saleId}`;

/** Remembers on the operator's account that this sale's pricing list was made. */
const saveListGenerated = async saleId => {
  const user = await base44.auth.me();
  const saleIds = user?.price_list_sale_ids || [];
  if (!saleIds.includes(saleId)) await base44.auth.updateMe({ price_list_sale_ids: [...saleIds, saleId] });
};

/** The suggested step order for sale photos, and the operator's choice to ignore it. */
export default function useStepFlow(saleId, photos, subItems) {
  const [ignore, setIgnoreState] = useState(false);
  const [listGenerated, setListGenerated] = useState(false);

  useEffect(() => {
    // Older lists were only remembered by this browser, so those are copied to the account.
    const local = !!localStorage.getItem(listKey(saleId));
    setListGenerated(local);
    base44.auth.me().then(user => {
      setIgnoreState(!!user?.ignore_step_flow);
      if (user?.price_list_sale_ids?.includes(saleId)) setListGenerated(true);
      else if (local && saleId) saveListGenerated(saleId);
    });
  }, [saleId]);

  const setIgnore = value => {
    setIgnoreState(value);
    base44.auth.updateMe({ ignore_step_flow: value });
  };

  const markListGenerated = () => {
    localStorage.setItem(listKey(saleId), '1');
    setListGenerated(true);
    saveListGenerated(saleId);
  };

  const { status, locks } = stepProgress(photos, subItems, listGenerated);

  return { ignore, setIgnore, status, locks: ignore ? {} : locks, markListGenerated };
}