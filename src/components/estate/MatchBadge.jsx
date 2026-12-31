import React from 'react';

const MATCHES = {
  high: { rank: 0, label: 'High match', tone: 'border-green-300 bg-green-50 text-green-700' },
  medium: { rank: 1, label: 'Medium match', tone: 'border-amber-300 bg-amber-50 text-amber-700' },
  weak: { rank: 2, label: 'Weak match', tone: 'border-slate-200 bg-slate-50 text-slate-500' },
};

/** Sort position of a search result. Results saved before ranking all tie. */
export const rankOf = result => MATCHES[result?.match]?.rank ?? 0;

export default function MatchBadge({ match }) {
  const info = MATCHES[match];
  if (!info) return null;
  return (
    <span className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${info.tone}`}>
      {info.label}
    </span>
  );
}