import React from 'react';
import { X, Undo2 } from 'lucide-react';
import CropThumb from '@/components/estate/CropThumb';

/** One found item in the batch split list. */
export default function SplitItemRow({ photo, row, subItems, disabled }) {
  const error = subItems.errorOf(row.id);
  return (
    <div className={`flex items-center gap-2 rounded-lg border p-2 ${row.removed ? 'border-dashed border-slate-300 bg-slate-50 opacity-60' : 'border-slate-200 bg-white'}`}>
      <CropThumb url={photo.url} box={row.box} />
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-medium text-slate-800 break-words ${row.removed ? 'line-through' : ''}`}>{row.label}</p>
        <p className="text-sm font-bold text-slate-900">${row.price || 0}</p>
        {!row.box && !row.crop_url && <p className="text-[11px] text-amber-700">No crop yet. Use “Fix crop” on its photo card.</p>}
        {error && <p className="text-[11px] text-red-600" role="alert">{error}</p>}
      </div>
      <button
        type="button"
        disabled={disabled || subItems.isBusy(row.id)}
        onClick={() => subItems.update(row, { removed: !row.removed })}
        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border bg-white text-xs font-semibold disabled:opacity-50 ${row.removed ? 'border-slate-300 text-cyan-700' : 'border-red-200 text-red-700'}`}
      >
        {row.removed ? <><Undo2 className="w-3 h-3" /> Undo</> : <><X className="w-3 h-3" /> Remove</>}
      </button>
    </div>
  );
}