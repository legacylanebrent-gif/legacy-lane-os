import React from 'react';

/** One candidate at a time: Skip it or add it to the marketplace list. */
export default function MarketDecisionCard({ photo, disabled, onSkip, onAdd }) {
  return (
    <div className="flex flex-1 min-h-0 flex-col gap-2">
      <img src={photo.url} alt={photo.name || 'Sale item'} className="flex-1 min-h-0 w-full rounded-lg bg-slate-100 object-contain" />
      <div>
        <p className="text-sm font-semibold text-slate-900 break-words">{photo.name || 'Untitled item'}</p>
        <p className="text-sm font-bold text-slate-900">{photo.price > 0 ? `$${photo.price}` : 'No price yet'}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={disabled} onClick={onSkip} className="py-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 disabled:opacity-50">
          Skip
        </button>
        <button type="button" disabled={disabled} onClick={onAdd} className="py-3 rounded-lg bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">
          Add to List
        </button>
      </div>
    </div>
  );
}