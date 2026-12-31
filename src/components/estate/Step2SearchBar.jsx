import React, { useEffect } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';

/** Stays at the bottom of the screen while the operator scrolls and ticks photos. */
export default function Step2SearchBar({ count, creditText, busy, error, onSearch, onCancel }) {
  // The floating helper buttons would sit on top of this bar.
  useEffect(() => {
    document.body.classList.add('step2-picking');
    return () => document.body.classList.remove('step2-picking');
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg">
      <div className="mx-auto max-w-md space-y-1.5">
        {error && <p className="text-center text-xs text-red-600" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button type="button" onClick={onSearch} disabled={busy || count === 0} className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white">
            <Search className="w-4 h-4" />
            Search {count} selected photo{count === 1 ? '' : 's'}
          </Button>
        </div>
        <p className="text-center text-[11px] text-slate-500">
          One search credit per photo{count > ANALYSIS_BATCH_SIZE ? `, in batches of ${ANALYSIS_BATCH_SIZE}` : ''}.
          {creditText ? ` ${creditText}.` : ''}
        </p>
      </div>
    </div>
  );
}