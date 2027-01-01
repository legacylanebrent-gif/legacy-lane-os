import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import SplitItemRow from '@/components/estate/SplitItemRow';
import SplitDecisionCard from '@/components/estate/SplitDecisionCard';
import SplitProgress from '@/components/estate/SplitProgress';
import { photoKeyOf } from '@/hooks/usePhotoSubItems';

const tabClass = active => `flex-1 py-2 rounded-md text-sm font-semibold ${active ? 'bg-white text-cyan-800 shadow' : 'text-slate-600'}`;

/** Step 2 in a window that fits the screen: decide on photos, then review what was found. */
export default function SplitPhotosDialog({ open, onOpenChange, split, subItems, disabled }) {
  const { waiting, splitting, items, kept, progress, failed, create, stop } = split;
  const [tab, setTab] = useState('decide');
  const locked = disabled || !!progress;
  const current = waiting[0];

  // Start on the found items when there is nothing left to decide.
  useEffect(() => { if (open) setTab(current ? 'decide' : 'found'); }, [open]);

  // Floating helper buttons must not cover the window's buttons.
  useEffect(() => {
    document.body.classList.toggle('split-open', open);
    return () => document.body.classList.remove('split-open');
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-3 w-[95vw] max-w-3xl h-[90dvh] overflow-hidden p-4">
        <DialogHeader>
          <DialogTitle>Split multi-item photos</DialogTitle>
          <DialogDescription className="text-xs">Only Split uses AI credits. Skip keeps the photo as it is and costs nothing.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button type="button" onClick={() => setTab('decide')} className={tabClass(tab === 'decide')}>Photos ({waiting.length})</button>
          <button type="button" onClick={() => setTab('found')} className={tabClass(tab === 'found')}>Found items ({items.length})</button>
        </div>

        <SplitProgress splitting={splitting} progress={progress} failed={failed} onStop={stop} />

        {tab === 'decide' && (current ? (
          <SplitDecisionCard
            photo={current}
            remaining={waiting.length}
            error={subItems.errorOf(photoKeyOf(current))}
            disabled={locked}
            onSplit={() => subItems.detect(current)}
            onSkip={() => subItems.skip(current)}
          />
        ) : (
          <p className="flex-1 text-sm text-slate-600">No photos left to decide.</p>
        ))}

        {tab === 'found' && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {items.length ? (
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {items.map(({ photo, row }) => (
                    <SplitItemRow key={row.id} photo={photo} row={row} subItems={subItems} disabled={locked} />
                  ))}
                </div>
              ) : <p className="text-sm text-slate-600">No found items yet.</p>}
            </div>
            {items.length > 0 && (
              <button type="button" onClick={create} disabled={locked || !kept.length} className="w-full py-3 rounded-lg bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:bg-slate-200 disabled:text-slate-500">
                Create {kept.length} single item{kept.length === 1 ? '' : 's'}
              </button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}