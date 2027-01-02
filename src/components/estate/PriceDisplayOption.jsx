import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Checkbox } from '@/components/ui/checkbox';

/** The seller's choice to show this sale's prices early. Off by default; saves when ticked. */
export default function PriceDisplayOption({ saleId }) {
  const [show, setShow] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const invoke = async extra => {
    const { data } = await base44.functions.invoke('saleMarketList', { sale_id: saleId, action: 'price_display', ...extra });
    setShow(data.show);
  };

  useEffect(() => {
    invoke().catch(() => setError('Could not load the price setting.'));
  }, [saleId]);

  const change = async checked => {
    setSaving(true);
    setError('');
    try {
      await invoke({ show: checked === true });
    } catch {
      setError('Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <label className="flex items-start gap-3 cursor-pointer">
        <Checkbox checked={!!show} onCheckedChange={change} disabled={show === null || saving} className="mt-0.5" />
        <span>
          <span className="block text-sm font-semibold text-slate-900">Show prices before the sale starts</span>
          <span className="block text-xs text-slate-600">
            Unchecked, shoppers see prices starting 24 hours before the sale. Applies to all of this sale's items.
          </span>
        </span>
      </label>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}