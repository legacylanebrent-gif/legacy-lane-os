import React from 'react';
import { Lock } from 'lucide-react';

/** Disables a step's controls and says what opens it. */
export default function StepGate({ lock, status, children }) {
  return (
    <div className="space-y-1" data-step-status={status}>
      <fieldset disabled={!!lock} className={`min-w-0 ${lock ? 'opacity-50' : ''}`}>
        {children}
      </fieldset>
      {lock && (
        <p className="flex items-start gap-1.5 text-[11px] text-slate-600">
          <Lock className="w-3 h-3 mt-0.5 flex-shrink-0" /> {lock}
        </p>
      )}
    </div>
  );
}