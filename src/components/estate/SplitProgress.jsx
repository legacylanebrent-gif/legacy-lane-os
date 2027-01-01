import React from 'react';
import { Loader2 } from 'lucide-react';

/** Status of background splitting and single item creation. */
export default function SplitProgress({ splitting, progress, failed, onStop }) {
  return (
    <>
      {splitting > 0 && (
        <p className="flex items-center gap-2 text-xs text-slate-700" role="status">
          <Loader2 className="w-4 h-4 animate-spin" /> Splitting {splitting} photo{splitting === 1 ? '' : 's'}. Keep this page open.
        </p>
      )}
      {progress && (
        <div className="flex items-center gap-2 text-xs text-slate-700" role="status">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="flex-1">Creating single items: {progress.done} of {progress.total} photos. Keep this page open.</span>
          <button type="button" onClick={onStop} className="font-semibold text-red-700 underline">Stop</button>
        </div>
      )}
      {!progress && failed > 0 && (
        <p className="text-xs text-red-600" role="alert">{failed} photo{failed === 1 ? '' : 's'} did not finish. Try again.</p>
      )}
    </>
  );
}