import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import PhotoSubItemRow from '@/components/estate/PhotoSubItemRow';
import { roundPrice } from '@/lib/roundPrice';

const BUTTON = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-semibold disabled:opacity-40';

/** The items inside one photo. Nothing is searched or created until it is tapped. */
export default function PhotoSubItems({ photo, tools, busy }) {
  const [selected, setSelected] = useState({});
  const { subItems } = tools;
  const rows = subItems.rowsOf(photo);
  const key = photo.pipeline?.id || photo.url;
  const error = subItems.errorOf(key);
  if (!rows.length) return error ? <p className="text-xs text-red-600" role="alert">{error}</p> : null;

  const open = rows.filter(r => !r.removed && !r.single_photo_id && !r.item_id);
  const picked = open.filter(r => selected[r.id]);
  const creating = subItems.isBusy(key);
  const working = creating || rows.some(r => subItems.isBusy(r.id));
  const lotPrice = roundPrice(rows.find(r => r.lot_price > 0)?.lot_price);

  return (
    <div className="space-y-2 rounded-lg border border-teal-200 bg-teal-50 p-2">
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      {rows.map(row => (
        <PhotoSubItemRow
          key={row.id}
          photo={photo}
          row={row}
          subItems={subItems}
          busy={busy || creating}
          checked={!!selected[row.id]}
          onCheck={value => setSelected(prev => ({ ...prev, [row.id]: value === true }))}
        />
      ))}
      <button type="button" disabled={busy || working || !open.length} onClick={() => subItems.createSingles(photo, open)} className={`${BUTTON} w-full justify-center border-teal-700 bg-teal-700 text-white`}>
        {creating && <Loader2 className="w-3 h-3 animate-spin" />}
        {creating ? 'Working…' : `Create single items (${open.length})`}
      </button>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || working || !picked.length} onClick={() => subItems.searchMany(photo, picked)} className={`${BUTTON} border-indigo-600 bg-indigo-600 text-white`}>
          Deep scan selected ({picked.length})
        </button>
        {lotPrice && (
          <button type="button" disabled={busy} onClick={() => tools.usePrice(photo, lotPrice)} className={`${BUTTON} border-slate-300 bg-white text-slate-700`}>
            {photo.price === lotPrice ? '✓ ' : 'Use '}whole lot ${lotPrice}
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500">Each deep scan uses one search credit.</p>
    </div>
  );
}