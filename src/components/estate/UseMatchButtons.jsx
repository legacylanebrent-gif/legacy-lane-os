import React from 'react';
import { Check } from 'lucide-react';

/** Sites whose asking prices run well above what an estate sale can get. */
const HIGH_PRICE_SITES = /chairish|1st\s?dibs/i;

/** Use a search result as is or, for high-priced sites, with its price cut by 25%. */
export default function UseMatchButtons({ match, busy, isUsed, onUse }) {
  const reduced = match.price > 0 && HIGH_PRICE_SITES.test(`${match.source} ${match.link}`)
    ? { ...match, price: Math.round(match.price * 0.75) }
    : null;

  const button = (choice, label) => {
    const used = isUsed(choice);
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => onUse(choice)}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold disabled:opacity-50 ${used ? 'border-green-300 bg-green-50 text-green-700' : 'border-indigo-300 bg-indigo-50 text-indigo-800'}`}
      >
        {used && <Check className="w-3 h-3" />}
        {label}
      </button>
    );
  };

  return (
    <div className="ml-auto sm:ml-0 flex flex-shrink-0 gap-1.5">
      {button(match, isUsed(match) ? 'Used' : 'Use')}
      {reduced && button(reduced, `−25% $${reduced.price}`)}
    </div>
  );
}