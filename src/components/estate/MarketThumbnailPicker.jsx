import React from 'react';
import { Check } from 'lucide-react';
import { keyOfPhoto } from '@/lib/saleLists';

/** All candidates at once: tap a picture to add it to the list, tap again to take it off. */
export default function MarketThumbnailPicker({ photos, choices, disabled, onToggle }) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      {!photos.length && <p className="text-sm text-slate-600">No items to choose from.</p>}
      <div className="grid grid-cols-3 gap-2">
        {photos.map(photo => {
          const picked = choices[keyOfPhoto(photo)] === 'list';
          return (
            <button
              key={keyOfPhoto(photo)}
              type="button"
              disabled={disabled}
              aria-pressed={picked}
              onClick={() => onToggle(keyOfPhoto(photo), picked)}
              className={`relative overflow-hidden rounded-lg border-2 bg-white text-left ${picked ? 'border-cyan-600' : 'border-slate-200'}`}
            >
              <img src={photo.thumbnail_url || photo.url} alt={photo.name || 'Sale item'} loading="lazy" className="aspect-square w-full object-cover" />
              {picked && (
                <span className="absolute right-1 top-1 rounded-full bg-cyan-600 p-1 text-white"><Check className="w-3 h-3" /></span>
              )}
              <span className="block truncate px-1 pt-0.5 text-[11px] text-slate-700">{photo.name || 'Untitled item'}</span>
              <span className="block px-1 pb-1 text-xs font-bold text-slate-900">{photo.price > 0 ? `$${photo.price}` : 'No price'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}