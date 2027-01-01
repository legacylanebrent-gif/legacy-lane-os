import React from 'react';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function matchesPhotoSearch(photo, search) {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [photo.name, photo.description, photo.price, photo.synopsis]
    .some(value => String(value ?? '').toLowerCase().includes(q));
}

export default function PhotoSearchBox({ value, onChange, shown, total }) {
  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          placeholder="Search items by name, description, or price..."
          value={value}
          onChange={e => onChange(e.target.value)}
          className="pr-8 text-sm bg-white"
        />
        {value && (
          <button type="button" onClick={() => onChange('')} aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {value && <p className="text-xs text-slate-500">Showing {shown} of {total} items</p>}
    </div>
  );
}