import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** A group photo's single items, tucked under its card. */
export default function SplitSinglesCollapse({ count, forceOpen, children }) {
  const [open, setOpen] = useState(false);
  const shown = open || forceOpen;
  return (
    <div className="ml-3 mt-1 border-l-2 border-cyan-200 pl-2 space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!shown)}
        disabled={forceOpen}
        aria-expanded={shown}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
      >
        Single items from this photo ({count})
        <ChevronDown className={`w-4 h-4 transition-transform ${shown ? 'rotate-180' : ''}`} />
      </button>
      {shown && children}
    </div>
  );
}