import React from 'react';
import { Scissors, SkipForward } from 'lucide-react';

/** One multi-item photo at a time: split it with AI, or leave it as one. */
export default function SplitDecisionCard({ photo, remaining, error, disabled, onSplit, onSkip }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
      <p className="text-xs font-semibold text-slate-900">{remaining} photo{remaining === 1 ? '' : 's'} left to decide</p>
      <img key={photo.url} src={photo.url} alt={photo.name || 'Multi-item photo'} className="w-full max-h-80 object-contain rounded-lg bg-slate-100" />
      {photo.name && <p className="text-xs text-slate-700 break-words">{photo.name}</p>}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onSkip} disabled={disabled} className="inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 disabled:opacity-50">
          <SkipForward className="w-4 h-4" /> Skip
        </button>
        <button type="button" onClick={onSplit} disabled={disabled} className="inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-cyan-600 bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">
          <Scissors className="w-4 h-4" /> Split
        </button>
      </div>
    </div>
  );
}