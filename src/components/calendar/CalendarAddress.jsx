import React from 'react';
import { MapPin, Lock } from 'lucide-react';

/**
 * Shows a sale's address on a calendar card. Until the address is public
 * (24 hours before the sale starts) only the city and state are shown, with a
 * note that the street is still private.
 */
export default function CalendarAddress({ line, short }) {
  if (line) {
    return (
      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
        <MapPin className="w-3 h-3 flex-shrink-0" />
        <span className="truncate">{line}</span>
      </p>
    );
  }
  if (!short) return null;
  return (
    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
      <Lock className="w-3 h-3 flex-shrink-0" />
      <span className="truncate">{short} · address revealed 24 hrs before</span>
    </p>
  );
}