import React from 'react';
import { Loader2 } from 'lucide-react';
import { keyOfPhoto } from '@/lib/saleLists';

/** The photos on the operator's marketplace list, with Remove and the post button. */
export default function MarketPickedList({ listed, market, scrollClass }) {
  const { choose, post, saving, posting, message } = market;
  const locked = saving || !!posting;

  const createAndPost = () => {
    if (window.confirm(`Create inventory items for ${listed.length} and add them to the EstateSalen Marketplace? Buyers see them once the sale is published.`)) {
      post(listed.map(keyOfPhoto));
    }
  };

  return (
    <>
      <div className={`space-y-1.5 overflow-y-auto ${scrollClass}`}>
        {!listed.length && <p className="text-sm text-slate-600">No items on the list yet.</p>}
        {listed.map(photo => (
          <div key={keyOfPhoto(photo)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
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
        {posting ? `Posting — ${posting}. Keep this page open.` : 'Create inventory items & post to Marketplace'}
      </button>
    </>
  );
}