import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MarketDecisionCard from '@/components/estate/MarketDecisionCard';
import MarketThumbnailPicker from '@/components/estate/MarketThumbnailPicker';
import MarketPickedList from '@/components/estate/MarketPickedList';
import { keyOfPhoto } from '@/lib/saleLists';

const tabClass = active => `flex-1 py-2 rounded-md text-sm font-semibold ${active ? 'bg-white text-cyan-800 shadow' : 'text-slate-600'}`;
const viewClass = active => `rounded-full border px-3 py-1 text-xs font-semibold ${active ? 'border-cyan-600 bg-cyan-50 text-cyan-800' : 'border-slate-300 text-slate-600'}`;

export default function MarketListDialog({ open, onOpenChange, queue, listed, skipped, pool, choices, market }) {
  const [tab, setTab] = useState('review');
  const [view, setView] = useState('guided');
  const { choose, saving, posting, error } = market;
  const current = queue[0];
  const locked = saving || !!posting;

  useEffect(() => { if (open) setTab(current ? 'review' : 'list'); }, [open]);
  useEffect(() => {
    document.body.classList.toggle('split-open', open);
    return () => document.body.classList.remove('split-open');
  }, [open]);

  return (
    // The window stays open while posting so the list cannot be changed midway.
    <Dialog open={open} onOpenChange={value => !posting && onOpenChange(value)}>
      <DialogContent className="flex flex-col gap-3 w-[95vw] max-w-lg h-[90dvh] overflow-hidden p-4">
        <DialogHeader>
          <DialogTitle>Marketplace list</DialogTitle>
          <DialogDescription className="text-xs">Furniture and items $50 and up. Use this list for Facebook Marketplace and EstateSalen.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button type="button" onClick={() => setTab('review')} className={tabClass(tab === 'review')}>Review ({queue.length})</button>
          <button type="button" onClick={() => setTab('list')} className={tabClass(tab === 'list')}>My list ({listed.length})</button>
        </div>
        {error && <p className="text-xs text-red-600" role="alert">{error}</p>}

        {tab === 'review' && (
          <>
            <div className="flex gap-2">
              <button type="button" onClick={() => setView('guided')} className={viewClass(view === 'guided')}>One at a time</button>
              <button type="button" onClick={() => setView('thumbnails')} className={viewClass(view === 'thumbnails')}>Thumbnails</button>
            </div>
            {view === 'thumbnails' ? (
              <MarketThumbnailPicker photos={pool} choices={choices} disabled={locked} onToggle={(key, picked) => choose([key], picked ? null : 'list')} />
            ) : current ? (
              <MarketDecisionCard
                photo={current}
                disabled={locked}
                onSkip={() => choose([keyOfPhoto(current)], 'skip')}
                onAdd={() => choose([keyOfPhoto(current)], 'list')}
              />
            ) : (
              <div className="flex-1 space-y-2 text-sm text-slate-600">
                <p>Nothing left to review.</p>
                {skipped.length > 0 && (
                  <button type="button" disabled={locked} onClick={() => choose(skipped.map(keyOfPhoto), null)} className="font-semibold text-cyan-700 underline">
                    Review {skipped.length} skipped again
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {tab === 'list' && <MarketPickedList listed={listed} market={market} scrollClass="flex-1 min-h-0" />}
      </DialogContent>
    </Dialog>
  );
}