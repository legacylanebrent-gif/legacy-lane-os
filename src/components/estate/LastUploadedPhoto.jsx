import React from 'react';

/** Bookmark for batch imports: the newest photo on the sale, so the next pick can start after it. */
export default function LastUploadedPhoto({ images }) {
  const last = images?.[images.length - 1];
  if (!last) return null;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left">
      <img
        src={last.thumbnail_url || last.url}
        alt="Last uploaded"
        className="w-20 h-20 flex-shrink-0 rounded-md bg-white object-contain"
      />
      <div>
        <p className="text-sm font-semibold text-slate-900">Last uploaded photo ({images.length} on this sale)</p>
        <p className="text-xs text-slate-500">Start your next batch with the photo after this one.</p>
      </div>
    </div>
  );
}