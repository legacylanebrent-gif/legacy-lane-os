import React, { useState } from 'react';
import { Loader2, Search, Check } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import CropThumb from '@/components/estate/CropThumb';
import PhotoFocusCropDialog from '@/components/estate/PhotoFocusCropDialog';
import PhotoSerpMatches from '@/components/estate/PhotoSerpMatches';

/** One item found inside a photo: crop, price, deep scan and its results. */
export default function PhotoSubItemRow({ photo, row, subItems, checked, onCheck, busy }) {
  const [cropping, setCropping] = useState(false);
  const searching = subItems.isBusy(row.id);
  const error = subItems.errorOf(row.id) || row.error;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-2">
      <div className="flex items-center gap-2">
        <Checkbox checked={checked} onCheckedChange={onCheck} aria-label={`Select ${row.label}`} />
        <button type="button" onClick={() => setCropping(true)} className="flex-shrink-0 text-center">
          <CropThumb url={photo.url} box={row.box} />
          <span className="block text-[10px] text-cyan-700 underline">Fix crop</span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-800 break-words">{row.label}</p>
          <p className="text-sm font-bold text-slate-900">${row.price || 0}</p>
          {row.item_id && <p className="flex items-center gap-1 text-[11px] text-green-700"><Check className="w-3 h-3" /> In inventory</p>}
        </div>
        <button
          type="button"
          disabled={busy || searching}
          onClick={() => subItems.search(photo, row)}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-indigo-300 bg-indigo-50 text-xs font-semibold text-indigo-800 disabled:opacity-50"
        >
          {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
          {row.research ? 'Rescan' : 'Deep scan'}
        </button>
      </div>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <PhotoSerpMatches
        research={row.research}
        photo={{ price: row.price }}
        busy={busy}
        isUsed={match => match.price > 0 && match.price === row.price}
        onUse={match => (match.price > 0 ? subItems.update(row, { price: match.price }) : false)}
      />
      <PhotoFocusCropDialog
        open={cropping}
        photo={photo}
        initialBox={row.box}
        confirmLabel="Save crop"
        allowWholePhoto={false}
        onClose={() => setCropping(false)}
        onConfirm={async ({ url, x, y, w, h }) => {
          await subItems.update(row, { box: { x, y, w, h }, crop_url: url });
          setCropping(false);
        }}
      />
    </div>
  );
}