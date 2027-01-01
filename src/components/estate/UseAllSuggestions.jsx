import React, { useRef, useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { applyMatch, pendingSuggestion } from '@/lib/suggestedMatch';
import { viewStateOf } from '@/lib/photoAnalysisState';
import { roundPrice } from '@/lib/roundPrice';

/** Accepts every waiting suggested match, one photo at a time. */
export default function UseAllSuggestions({ photos, disabled, describe, onSave }) {
  const [progress, setProgress] = useState(null);
  const [failed, setFailed] = useState(0);
  const stopRef = useRef(false);

  const queue = photos
    .filter(p => ['ready', 'needs_review'].includes(viewStateOf(p)))
    .map(photo => ({ photo, match: pendingSuggestion(photo) }))
    .filter(entry => entry.match);

  const run = async () => {
    if (!window.confirm(`Use the suggested match on ${queue.length} photo(s)? Titles and descriptions are replaced, and empty prices are filled (asking prices are cut by 25%). This uses AI credits.`)) return;
    stopRef.current = false;
    setFailed(0);
    for (let i = 0; i < queue.length && !stopRef.current; i += 1) {
      setProgress({ done: i, total: queue.length });
      const { photo, match } = queue[i];
      const reduced = match.price > 0 ? { ...match, price: roundPrice(Math.round(match.price * 0.75)) } : match;
      const ok = await applyMatch(photo, reduced, describe, onSave, { keepPrice: true });
      if (ok === false) setFailed(count => count + 1);
    }
    setProgress(null);
  };

  if (!queue.length && !progress && !failed) return null;

  return (
    <div className="space-y-1">
      {progress ? (
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-800">
          <Loader2 className="w-4 h-4 animate-spin" /> Applying {progress.done + 1} of {progress.total}…
          <button type="button" onClick={() => { stopRef.current = true; }} className="ml-auto underline">Stop</button>
        </div>
      ) : queue.length > 0 && (
        <button
          type="button"
          onClick={run}
          disabled={disabled}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Wand2 className="w-4 h-4" /> Use all suggested matches ({queue.length})
        </button>
      )}
      {failed > 0 && !progress && <p className="text-xs text-red-600" role="alert">{failed} could not be saved. Press the button to try again.</p>}
    </div>
  );
}