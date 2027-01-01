import React from 'react';
import { roundPrice } from '@/lib/roundPrice';

/** The one price line shown on a photo card. */
export default function PhotoCardPrice({ price, pricing, compsAvg }) {
  const suggested = pricing?.suggested_price != null ? roundPrice(pricing.suggested_price) : null;
  const hasRange = pricing?.price_low != null && pricing?.price_high != null;

  if (price > 0) {
    return (
      <p className="text-sm">
        <span className="font-bold text-slate-900">Your price ${price}</span>
        {suggested != null && <span className="text-xs text-slate-500"> · suggested ${suggested}</span>}
      </p>
    );
  }
  if (suggested != null) {
    return (
      <p className="text-sm">
        <span className="font-bold text-indigo-700">Suggested ${suggested}</span>
        {hasRange && <span className="text-xs text-slate-500"> · ${pricing.price_low}–${pricing.price_high}</span>}
      </p>
    );
  }
  if (compsAvg > 0) return <p className="text-sm font-semibold text-slate-700">Comps average ${Math.round(compsAvg)}</p>;
  return <p className="text-xs text-slate-400">No price yet</p>;
}