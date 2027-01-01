import React from 'react';
import { AlertTriangle, Crop } from 'lucide-react';

/** The longer reading material for one photo: description, match, price reasoning and warnings. */
export default function PhotoCardDetails({ photo, job, pricing }) {
  const research = job?.research;
  const hasMatchReason = !!research?.match_strength_reason;
  // The match rating already says a match is weak, so that warning is not repeated.
  const warnings = [...new Set((job?.review_flags || []).filter(Boolean))]
    .filter(flag => !(hasMatchReason && /weak match/i.test(flag)));
  const hasRange = pricing?.price_low != null && pricing?.price_high != null;

  return (
    <div className="space-y-2 text-xs leading-relaxed text-slate-600">
      {photo?.description ? <p className="whitespace-pre-line">{photo.description}</p> : <p className="text-slate-400">No description yet.</p>}
      {hasMatchReason && (
        <p><span className="font-semibold text-slate-800">Search match: </span>{research.match_strength_reason}</p>
      )}
      {(pricing?.price_basis || (photo?.price > 0 && hasRange)) && (
        <p>
          <span className="font-semibold text-slate-800">Price suggestion: </span>
          {hasRange && `range $${pricing.price_low}–$${pricing.price_high}. `}
          {pricing.price_basis}
        </p>
      )}
      {warnings.map(flag => (
        <p key={flag} className="flex items-start gap-1.5 text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> {flag}
        </p>
      ))}
      {job?.focus?.url && (
        <p className="flex items-center gap-1.5 text-cyan-800">
          <Crop className="w-3.5 h-3.5" /> Reading the isolated area you picked
        </p>
      )}
    </div>
  );
}