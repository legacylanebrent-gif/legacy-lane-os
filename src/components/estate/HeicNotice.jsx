import React from 'react';
import { Info } from 'lucide-react';

/** Shown when the picked photos include iPhone HEIC files. */
export default function HeicNotice() {
  return (
    <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
      <Info className="w-4 h-4 flex-shrink-0" />
      <p>
        <span className="font-semibold">For future photos:</span> on your iPhone, set Settings → Camera → Formats → Most Compatible, and it will shoot JPEG.
      </p>
    </div>
  );
}