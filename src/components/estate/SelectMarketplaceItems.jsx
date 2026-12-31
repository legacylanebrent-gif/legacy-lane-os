import React, { useState } from 'react';
import { Store } from 'lucide-react';

const MIN_PRICE = 50;

/** Ticks every photo priced at $50 or more, so the operator only has to untick exceptions. */
export default function SelectMarketplaceItems({ photos, selectedCount, disabled, onSelect }) {
  const [picked, setPicked] = useState(false);
  const matches = photos.filter(photo => Number(photo.price) >= MIN_PRICE);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => { onSelect(matches); setPicked(true); }}
        disabled={disabled || matches.length === 0}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-900 bg-white text-slate-900 font-semibold text-sm hover:bg-slate-50 disabled:border-slate-200 disabled:text-slate-400 transition-colors"
      >
        <Store className="w-4 h-4" />
        Select items ${MIN_PRICE} and up ({matches.length})
      </button>
      {picked && selectedCount > 0 && (
        <p className="rounded-lg border border-cyan-200 bg-cyan-50 p-2 text-xs font-semibold text-slate-900" role="status">
          These items can all be posted to the local and dealer marketplaces. Scroll up through your photos and deselect
          any that do not apply.
        </p>
      )}
    </div>
  );
}