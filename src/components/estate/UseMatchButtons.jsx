import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { roundPrice } from '@/lib/roundPrice';

/** Use a search result as is, or with its asking price cut by 25% for estate-sale pricing. */
export default function UseMatchButtons({ match, busy, isUsed, onUse }) {
  const reduced = match.price > 0 ? { ...match, price: roundPrice(Math.round(match.price * 0.75)) } : null;

  // Saving takes a few seconds on a large sale, so the tapped button says so.
  const [status, setStatus] = useState(null);
  const tap = async choice => {
    setStatus({ price: choice.price, state: 'saving' });
    const ok = await onUse(choice);
    setStatus({ price: choice.price, state: ok === false ? 'failed' : 'saved' });
  };

  const button = (choice, label) => {
    const mine = status && status.price === choice.price ? status.state : null;
    const used = mine === 'saved' || isUsed(choice);
    return (
      <button
        type="button"
        disabled={busy || mine === 'saving'}
        onClick={() => tap(choice)}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold ${mine === 'saving' ? '' : 'disabled:opacity-50'} ${used ? 'border-green-300 bg-green-50 text-green-700' : 'border-indigo-300 bg-indigo-50 text-indigo-800'}`}
      >
        {mine === 'saving' && <Loader2 className="w-3 h-3 animate-spin" />}
        {mine !== 'saving' && used && <Check className="w-3 h-3" />}
        {mine === 'saving' ? 'Saving…' : label}
      </button>
    );
  };

  return (
    <div className="ml-auto sm:ml-0 flex flex-shrink-0 flex-wrap items-center justify-end gap-1.5">
      {status?.state === 'failed' && <span className="text-xs text-red-600" role="alert">Not saved, tap again</span>}
      {button(match, isUsed(match) ? 'Used' : match.price > 0 ? 'Use' : 'Use + AI price')}
      {reduced && button(reduced, `−25% $${reduced.price}`)}
    </div>
  );
}