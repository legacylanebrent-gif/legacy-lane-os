import React, { forwardRef } from 'react';
import { Loader2, Scissors } from 'lucide-react';
import SplitItemRow from '@/components/estate/SplitItemRow';
import SplitDecisionCard from '@/components/estate/SplitDecisionCard';
import useBatchSplit from '@/hooks/useBatchSplit';
import { photoKeyOf } from '@/hooks/usePhotoSubItems';

const BUTTON = 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border font-semibold text-sm disabled:border-slate-200 disabled:bg-white disabled:text-slate-400';

const Step2SplitPhotos = forwardRef(function Step2SplitPhotos({ photos, subItems, disabled }, ref) {
  const { waiting, splitting, items, kept, progress, failed, create, stop } = useBatchSplit(photos, subItems);
  const locked = disabled || !!progress;
  const current = waiting[0];

  return (
    <div ref={ref} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
      <p className="flex items-center gap-2 text-sm font-semibold text-cyan-800">
        <Scissors className="w-4 h-4" /> Step 2 — split multi-item photos
      </p>
      <p className="text-xs text-slate-600">
        Go through your multi-item photos one at a time. Only Split uses AI credits; Skip keeps the photo as it is and costs nothing.
      </p>

      {current && (
        <SplitDecisionCard
          photo={current}
          remaining={waiting.length}
          error={subItems.errorOf(photoKeyOf(current))}
          disabled={locked}
          onSplit={() => subItems.detect(current)}
          onSkip={() => subItems.skip(current)}
        />
      )}
      {splitting > 0 && (
        <p className="flex items-center gap-2 text-xs text-slate-700" role="status">
          <Loader2 className="w-4 h-4 animate-spin" /> Splitting {splitting} photo{splitting === 1 ? '' : 's'}. Keep this page open.
        </p>
      )}

      {progress && (
        <div className="flex items-center gap-2 text-xs text-slate-700" role="status">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="flex-1">Creating single items: {progress.done} of {progress.total} photos. Keep this page open.</span>
          <button type="button" onClick={stop} className="font-semibold text-red-700 underline">Stop</button>
        </div>
      )}
      {!progress && failed > 0 && (
        <p className="text-xs text-red-600" role="alert">{failed} photo{failed === 1 ? '' : 's'} did not finish. Tap the button to try again.</p>
      )}

      {items.length > 0 && (
        <>
          <p className="text-xs font-semibold text-slate-900">{kept.length} of {items.length} found items will become single items.</p>
          <div className="max-h-[28rem] overflow-y-auto space-y-1.5">
            {items.map(({ photo, row }) => (
              <SplitItemRow key={row.id} photo={photo} row={row} subItems={subItems} disabled={locked} />
            ))}
          </div>
          <button type="button" onClick={create} disabled={locked || !kept.length} className={`${BUTTON} border-cyan-600 bg-cyan-600 text-white hover:bg-cyan-700`}>
            Create {kept.length} single item{kept.length === 1 ? '' : 's'}
          </button>
          <p className="text-[11px] text-slate-500">New single items are pre-selected in Step 3 for deep scan.</p>
        </>
      )}
    </div>
  );
});

export default Step2SplitPhotos;