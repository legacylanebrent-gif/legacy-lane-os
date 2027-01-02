import React, { useState } from 'react';
import { Store } from 'lucide-react';
import MarketListDialog from '@/components/estate/MarketListDialog';
import MarketPickedList from '@/components/estate/MarketPickedList';
import useMarketList from '@/hooks/useMarketList';
import { lightOf } from '@/lib/stepFlow';
import { marketCandidates, keyOfPhoto } from '@/lib/saleLists';

export default function Step6MarketList({ saleId, photos, subItems, disabled, onPosted }) {
  const [open, setOpen] = useState(false);
  const market = useMarketList(saleId, onPosted);
  const choices = market.choices || {};
  const candidates = marketCandidates(photos, subItems);
  const queue = candidates.filter(p => !choices[keyOfPhoto(p)]);
  const skipped = candidates.filter(p => choices[keyOfPhoto(p)] === 'skip');
  // Anything added stays listed, even if its price changes afterwards.
  const listed = photos.filter(p => choices[keyOfPhoto(p)] === 'list');

  return (
    <div
      data-step-status={lightOf(listed.length + skipped.length, listed.length + skipped.length + queue.length)}
      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5"
    >
      <button
        data-step-button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled || !market.choices || !subItems.loaded || (!candidates.length && !listed.length)}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-cyan-600 bg-white text-cyan-800 font-semibold text-sm hover:bg-cyan-50 disabled:border-slate-200 disabled:text-slate-400"
      >
        <Store className="w-4 h-4" /> Build Marketplace list
      </button>
      <p className="text-xs text-slate-600">{queue.length} to review · {listed.length} on your list</p>
      {market.error && !open && <p className="text-xs text-red-600" role="alert">{market.error}</p>}
      {!open && listed.length > 0 && (
        <section className="space-y-1.5 border-t border-slate-200 pt-2">
          <h3 className="text-sm font-bold text-slate-900">On your Marketplace list ({listed.length})</h3>
          <MarketPickedList listed={listed} market={market} scrollClass="max-h-80" />
        </section>
      )}
      <MarketListDialog
        open={open}
        onOpenChange={setOpen}
        queue={queue}
        listed={listed}
        skipped={skipped}
        pool={photos.filter(p => candidates.includes(p) || choices[keyOfPhoto(p)] === 'list')}
        choices={choices}
        market={market}
      />
    </div>
  );
}