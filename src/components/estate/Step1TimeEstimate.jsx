import React from 'react';

// Typical Step 1 pace seen on past runs, with photos processed a few at a time.
const SECONDS_PER_PHOTO = 3;

export default function Step1TimeEstimate({ pending, className = '' }) {
  if (!(pending > 0)) return null;
  return (
    <p className={`text-xs font-bold text-slate-900 ${className}`}>
      Estimated Step 1 time: about {Math.ceil((pending * SECONDS_PER_PHOTO) / 60)} min for {pending} photo{pending === 1 ? '' : 's'}. Keep this page open while it runs.
    </p>
  );
}