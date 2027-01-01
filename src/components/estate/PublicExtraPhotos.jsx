import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent } from '@/components/ui/dialog';

/** More views of the item currently shown in the public sale gallery. */
export default function PublicExtraPhotos({ saleId, photo }) {
  const [galleries, setGalleries] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    base44.functions.invoke('photoGallery', { action: 'list', sale_id: saleId })
      .then(res => setGalleries(res.data.galleries))
      .catch(error => console.error('Could not load extra photos:', error.message));
  }, [saleId]);

  const extras = galleries.find(g => g.photo_id === photo?.pipeline?.id)?.photos || [];
  if (!extras.length) return null;

  return (
    <div className="mb-4">
      <p className="mb-2 text-sm font-semibold text-slate-700">More views of this item</p>
      <div className="flex flex-wrap gap-2">
        {extras.map((extra, i) => (
          <button key={extra.id} type="button" onClick={() => setOpen(extra.url)}>
            <img src={extra.thumbnail_url} alt={`${photo.name || 'Item'}, view ${i + 2}`} className="h-20 w-20 rounded-lg object-cover" loading="lazy" />
          </button>
        ))}
      </div>
      <Dialog open={!!open} onOpenChange={() => setOpen(null)}>
        <DialogContent className="max-w-3xl">
          {open && <img src={open} alt={photo.name || 'Item view'} className="max-h-[80vh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}