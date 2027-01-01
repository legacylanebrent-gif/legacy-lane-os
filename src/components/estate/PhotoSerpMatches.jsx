import React, { useState } from 'react';
import MatchBadge, { rankOf } from '@/components/estate/MatchBadge';
import { roundPrice } from '@/lib/roundPrice';
import UseMatchButtons from '@/components/estate/UseMatchButtons';

/**
 * The search results the paid lookup actually returned and saved with this item.
 * These are comparable ASKING prices, not sold prices, and never the listing price.
 * Priced results come first and only three show until asked for more.
 */
export default function PhotoSerpMatches({ research, photo, busy, onUse }) {
  const [showAll, setShowAll] = useState(false);
  const evidence = research?.evidence;
  const saved = (evidence?.matches || [])
    .filter(m => m && (m.title || m.price))
    .sort((a, b) => rankOf(a) - rankOf(b) || Number(b.price > 0) - Number(a.price > 0));
  if (saved.length === 0) return null;

  // Already adopted when this item's title (and price, when the result had one)
  // is exactly what the result says.
  const isUsed = match => {
    const title = String(match?.title || '').trim();
    if (!title || title !== String(photo?.name || '').trim()) return false;
    const price = Number(match?.price);
    return price > 0 ? Number(photo?.price) === roundPrice(price) : true;
  };

  return (
    <div>
      <p className="text-xs text-slate-500 pb-1">
        Asking prices, not sold prices
        {saved.some(m => m.match) && evidence.avg_asking > 0 && ' · high and medium matches'}
        {evidence.avg_asking > 0 && ` · avg $${Math.round(evidence.avg_asking)}`}
        {evidence.min_asking > 0 && evidence.max_asking > 0 && ` · $${evidence.min_asking}–$${evidence.max_asking}`}
      </p>
      <div className="divide-y divide-slate-100">
        {(showAll ? saved : saved.slice(0, 3)).map((match, i) => {
          const text = match.title || 'Untitled listing';
          return (
            <div key={`${match.link || match.title}-${i}`} className="flex flex-wrap sm:flex-nowrap items-center gap-2 py-2">
              <span className={`w-12 flex-shrink-0 text-xs ${match.price > 0 ? 'font-semibold text-slate-800' : 'text-slate-400'}`}>
                {match.price > 0 ? `$${match.price}` : '—'}
              </span>
              {match.link
                ? <a href={match.link} target="_blank" rel="noopener noreferrer" className="order-first w-full break-words sm:order-none sm:w-auto sm:flex-1 sm:min-w-0 sm:truncate text-xs text-cyan-700 underline">{text}</a>
                : <span className="order-first w-full break-words sm:order-none sm:w-auto sm:flex-1 sm:min-w-0 sm:truncate text-xs text-slate-700">{text}</span>}
              <MatchBadge match={match.match} />
              {onUse && <UseMatchButtons match={match} busy={busy} isUsed={isUsed} onUse={onUse} />}
            </div>
          );
        })}
      </div>
      {saved.length > 3 && (
        <button type="button" onClick={() => setShowAll(v => !v)} className="text-xs font-semibold text-cyan-700 py-1">
          {showAll ? 'Show fewer' : `Show all ${saved.length}`}
        </button>
      )}
    </div>
  );
}