import React from 'react';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';

// Typical Step 1 pace seen on past runs, with photos processed a few at a time.
const SECONDS_PER_PHOTO = 3;

export default function Step1TimeEstimate({ pending, className = '', showKeepOpen = true }) {
  if (!(pending > 0)) return null;
  const batch = Math.min(pending, ANALYSIS_BATCH_SIZE);
  return (
    <p className={`text-xs font-bold text-slate-900 ${className}`}>
      Estimated Step 1 time: about {Math.ceil((batch * SECONDS_PER_PHOTO) / 60)} min for {pending > batch ? `each batch of ${batch}` : `${batch} photo${batch === 1 ? '' : 's'}`}.{showKeepOpen && ' Keep this page open while it runs.'}
    </p>
  );
}