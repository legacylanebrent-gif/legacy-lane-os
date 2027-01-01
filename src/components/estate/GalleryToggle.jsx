import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { hiddenFromGallery } from '@/lib/galleryVisibility';

/** Takes one single item's picture off the public sale gallery, or puts it back. */
export default function GalleryToggle({ saleId, photo, onStoredPhotos }) {
  const [saving, setSaving] = useState(false);

  const toggle = async hidden => {
    setSaving(true);
    try {
      const { data } = await base44.functions.invoke('saveSaleImageChanges', {
        sale_id: saleId,
        updates: [{ photo_id: photo.pipeline.id, gallery: { hidden, left_out: false } }],
      });
      onStoredPhotos(data.images);
    } catch (error) {
      window.alert(error.response?.data?.error || error.message || 'Could not update this photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <label className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
      <input
        type="checkbox"
        checked={hiddenFromGallery(photo)}
        disabled={saving}
        onChange={e => toggle(e.target.checked)}
        className="h-4 w-4 accent-cyan-600"
      />
      Remove picture from public sale gallery
    </label>
  );
}