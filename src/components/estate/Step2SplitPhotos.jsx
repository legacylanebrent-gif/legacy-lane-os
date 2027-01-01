import React, { forwardRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import SplitPhotosDialog from '@/components/estate/SplitPhotosDialog';
import SplitProgress from '@/components/estate/SplitProgress';
import SplitCreatingDialog from '@/components/estate/SplitCreatingDialog';
import useBatchSplit from '@/hooks/useBatchSplit';

const Step2SplitPhotos = forwardRef(function Step2SplitPhotos({ photos, subItems, disabled }, ref) {
  // The split state lives here so work keeps going while the window is closed.
  const split = useBatchSplit(photos, subItems);
  const [open, setOpen] = useState(false);
  const { waiting, splitting, items, progress, failed, stop } = split;
  const createAndClose = async () => {
    await split.create();
    setOpen(false);
  };

  return (
    <div ref={ref} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
      <p className="flex items-center gap-2 text-sm font-semibold text-cyan-800">
        <Scissors className="w-4 h-4" /> Step 2 — split multi-item photos
      </p>
      <p className="text-xs text-slate-600">
        {waiting.length} photo{waiting.length === 1 ? '' : 's'} to decide · {items.length} found item{items.length === 1 ? '' : 's'} to review
      </p>
      <SplitProgress splitting={splitting} progress={progress} failed={failed} onStop={stop} />
      <button
        data-step-button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!waiting.length && !items.length && !splitting}
        className="w-full py-2 rounded-lg border border-cyan-600 bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:border-slate-200 disabled:bg-white disabled:text-slate-400"
      >
        Open split window
      </button>
      {/* The split window is hidden while creating, so nothing in it can be changed. */}
      <SplitPhotosDialog open={open && !progress} onOpenChange={setOpen} split={{ ...split, create: createAndClose }} subItems={subItems} disabled={disabled} />
      <SplitCreatingDialog progress={progress} onStop={stop} />
    </div>
  );
});

export default Step2SplitPhotos;