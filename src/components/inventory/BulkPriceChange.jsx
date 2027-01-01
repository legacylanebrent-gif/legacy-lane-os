import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const CHOICES = [25, 50, 75, 0];

/** One tap reprices the selected items; their printed tags show the new price. */
export default function BulkPriceChange({ saleId, itemIds, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const apply = async percent => {
    const what = percent ? `${percent}% off the opening price` : 'back to the opening price';
    if (!window.confirm(`Change ${itemIds.length} selected item(s) ${what}? Shoppers will see the new price right away.`)) return;
    setBusy(true);
    setMessage('');
    let changed = 0;
    try {
      for (let i = 0; i < itemIds.length; i += 500) {
        const { data } = await base44.functions.invoke('bulkPriceChange', {
          sale_id: saleId, item_ids: itemIds.slice(i, i + 500), percent_off: percent,
        });
        changed += data.changed;
      }
      setMessage(`${changed} price(s) changed.`);
      await onChanged();
    } catch (e) {
      setMessage(e.response?.data?.error?.message || e.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="text-sm font-semibold text-slate-900">Change prices for selected items — no new tags needed</p>
        <div className="flex flex-wrap items-center gap-2">
          {CHOICES.map(percent => (
            <Button key={percent} type="button" variant="outline" disabled={busy || !itemIds.length} onClick={() => apply(percent)}>
              {percent ? `${percent}% off` : 'Restore opening price'}
            </Button>
          ))}
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        </div>
        <p className="text-xs text-slate-500">
          Discounts are figured from the opening price, so they do not stack. Sold items and items marked “no discounts” stay as they are.
        </p>
        {message && <p className="text-sm text-slate-700" role="status">{message}</p>}
      </CardContent>
    </Card>
  );
}