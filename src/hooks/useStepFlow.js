import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { stepProgress } from '@/lib/stepFlow';

const listKey = saleId => `priceListGenerated:${saleId}`;

/** The suggested step order for sale photos, and the operator's choice to ignore it. */
export default function useStepFlow(saleId, photos, subItems) {
  const [ignore, setIgnoreState] = useState(false);
  const [listGenerated, setListGenerated] = useState(false);

  useEffect(() => {
    base44.auth.me().then(user => setIgnoreState(!!user?.ignore_step_flow));
  }, []);

  useEffect(() => {
    setListGenerated(!!localStorage.getItem(listKey(saleId)));
  }, [saleId]);

  const setIgnore = value => {
    setIgnoreState(value);
    base44.auth.updateMe({ ignore_step_flow: value });
  };

  const markListGenerated = () => {
    localStorage.setItem(listKey(saleId), '1');
    setListGenerated(true);
  };

  const { status, locks } = stepProgress(photos, subItems, listGenerated);

  return { ignore, setIgnore, status, locks: ignore ? {} : locks, markListGenerated };
}