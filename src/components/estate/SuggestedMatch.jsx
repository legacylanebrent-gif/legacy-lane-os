import React from 'react';
import MatchBadge from '@/components/estate/MatchBadge';
import UseMatchButtons from '@/components/estate/UseMatchButtons';

const notUsed = () => false;

/** The search result the app picked as the closest to this photo. */
export default function SuggestedMatch({ match, busy, onUse }) {
  return (
    <div className="mx-3 mb-3 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <p className="text-xs font-semibold text-indigo-800">Suggested match</p>
        <MatchBadge match={match.match} />
        {match.price > 0 && <span className="text-xs font-semibold text-slate-800">${match.price}</span>}
      </div>
      {match.link
        ? <a href={match.link} target="_blank" rel="noopener noreferrer" className="block break-words text-xs text-cyan-700 underline">{match.title}</a>
        : <p className="break-words text-xs text-slate-700">{match.title}</p>}
      <div className="flex justify-end">
        <UseMatchButtons match={match} busy={busy} isUsed={notUsed} onUse={onUse} />
      </div>
    </div>
  );
}