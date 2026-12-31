import React, { useState } from 'react';
import { Check } from 'lucide-react';
import MatchBadge, { rankOf } from '@/components/estate/MatchBadge';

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
    return price > 0 ? Number(photo?.price) === price : true;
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
          const used = isUsed(match);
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
              {onUse && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onUse(match)}
                  className={`ml-auto sm:ml-0 flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold disabled:opacity-50 ${used ? 'border-green-300 bg-green-50 text-green-700' : 'border-indigo-300 bg-indigo-50 text-indigo-800'}`}
                >
                  {used ? <><Check className="w-3 h-3" /> Used</> : 'Use'}
                </button>
              )}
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