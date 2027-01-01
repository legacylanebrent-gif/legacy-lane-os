import React from 'react';
import { Scissors, SkipForward } from 'lucide-react';

/** One multi-item photo at a time, sized to fill the window without scrolling. */
export default function SplitDecisionCard({ photo, remaining, error, disabled, onSplit, onSkip }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      <p className="text-xs font-semibold text-slate-900">{remaining} photo{remaining === 1 ? '' : 's'} left to decide</p>
      <div className="relative flex-1 min-h-0 rounded-lg bg-slate-100">
        <img key={photo.url} src={photo.url} alt={photo.name || 'Multi-item photo'} className="absolute inset-0 w-full h-full object-contain" />
      </div>
      {photo.name && <p className="text-xs text-slate-700 break-words line-clamp-2">{photo.name}</p>}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onSkip} disabled={disabled} className="inline-flex items-center justify-center gap-2 py-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 disabled:opacity-50">
          <SkipForward className="w-4 h-4" /> Skip
        </button>
        <button type="button" onClick={onSplit} disabled={disabled} className="inline-flex items-center justify-center gap-2 py-3 rounded-lg border border-cyan-600 bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">
          <Scissors className="w-4 h-4" /> Split
        </button>
      </div>
    </div>
  );
}