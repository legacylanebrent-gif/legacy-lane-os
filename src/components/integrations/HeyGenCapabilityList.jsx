import React from 'react';
import { Check, X } from 'lucide-react';

// Renders the capability registry exactly as the last discovery evaluated it:
// supported means the authorized account actually exposes the backing provider tool.
export default function HeyGenCapabilityList({ capabilities }) {
  if (!capabilities || capabilities.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No capability discovery recorded yet. Run a test to read the tools this account exposes.
      </p>
    );
  }

  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {capabilities.map((capability) => (
        <div key={capability.key} className="flex items-start gap-2 text-sm">
          {capability.supported ? (
            <Check className="w-4 h-4 mt-0.5 text-emerald-600 flex-shrink-0" />
          ) : (
            <X className="w-4 h-4 mt-0.5 text-slate-300 flex-shrink-0" />
          )}
          <span className={capability.supported ? 'text-slate-700' : 'text-slate-400'}>
            {capability.label}
            {!capability.supported && <span className="text-xs text-slate-400"> — not offered by this account</span>}
          </span>
        </div>
      ))}
    </div>
  );
}