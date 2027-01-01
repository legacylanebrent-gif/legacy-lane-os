import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MarketDecisionCard from '@/components/estate/MarketDecisionCard';
import { keyOfPhoto } from '@/lib/saleLists';

const tabClass = active => `flex-1 py-2 rounded-md text-sm font-semibold ${active ? 'bg-white text-cyan-800 shadow' : 'text-slate-600'}`;

export default function MarketListDialog({ open, onOpenChange, queue, listed, skipped, market }) {
  const [tab, setTab] = useState('review');
  const { choose, post, saving, posting, message, error } = market;
  const current = queue[0];
  const locked = saving || !!posting;

  useEffect(() => { if (open) setTab(current ? 'review' : 'list'); }, [open]);
  useEffect(() => {
    document.body.classList.toggle('split-open', open);
    return () => document.body.classList.remove('split-open');
  }, [open]);

  const createAndPost = () => {
    if (window.confirm(`Create inventory items and post ${listed.length} to the EstateSalen Marketplace now? Buyers will be able to see them and their photos.`)) {
      post(listed.map(keyOfPhoto));
    }
  };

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

        {tab === 'review' && (current ? (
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
        ))}

        {tab === 'list' && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5">
              {!listed.length && <p className="text-sm text-slate-600">No items on the list yet.</p>}
              {listed.map(photo => (
                <div key={keyOfPhoto(photo)} className="flex items-center gap-2 rounded-lg border border-slate-200 p-1.5">
                  <img src={photo.thumbnail_url || photo.url} alt="" className="w-12 h-12 rounded object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-800 break-words">{photo.name || 'Untitled item'}</p>
                    <p className="text-sm font-bold text-slate-900">{photo.price > 0 ? `$${photo.price}` : 'No price yet'}</p>
                  </div>
                  <button type="button" disabled={locked} onClick={() => choose([keyOfPhoto(photo)], 'skip')} className="text-xs font-semibold text-red-700 disabled:opacity-50">
                    Remove
                  </button>
                </div>
              ))}
            </div>
            {message && <p className="text-xs font-semibold text-green-700" role="status">{message}</p>}
            <button type="button" onClick={createAndPost} disabled={locked || !listed.length} className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:bg-slate-200 disabled:text-slate-500">
              {posting && <Loader2 className="w-4 h-4 animate-spin" />}
              {posting ? `Posting — ${posting}. Keep this window open.` : 'Create inventory items & post to Marketplace'}
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}