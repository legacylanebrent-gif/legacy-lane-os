import React, { useState } from 'react';
import { DollarSign } from 'lucide-react';
import AcceptPricesDialog from '@/components/estate/AcceptPricesDialog';
import { jobOf, viewStateOf } from '@/lib/photoAnalysisState';

/** A photo still waiting for a price that has a suggestion to post. */
function needsPrice(photo) {
  if (photo.price > 0 || viewStateOf(photo) === 'blocked') return false;
  const job = jobOf(photo);
  return (job?.research?.suggested_price ?? job?.basic?.suggested_price) > 0;
}

export default function Step3PostPrices({ photos, disabled, onPost }) {
  const [showNote, setShowNote] = useState(false);
  const count = photos.filter(needsPrice).length;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
      <button
        data-step-button
        type="button"
        onClick={() => { onPost(); setShowNote(true); }}
        disabled={disabled || count === 0}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-cyan-600 bg-white text-cyan-800 font-semibold text-sm hover:bg-cyan-50 disabled:border-slate-200 disabled:text-slate-400 transition-colors"
      >
        <DollarSign className="w-4 h-4" />
        Step 4 — accept suggested prices ({count})
      </button>
      <p className="text-xs text-slate-600">
        Fills empty Price fields only. Prices you chose with Use or typed yourself are not changed. No search credits used.
      </p>
      <AcceptPricesDialog open={showNote} onClose={() => setShowNote(false)} />
    </div>
  );
}