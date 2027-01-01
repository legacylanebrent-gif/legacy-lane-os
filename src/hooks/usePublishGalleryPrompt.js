import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { isSplitSingle } from '@/lib/galleryVisibility';

/** Asks about split single items before a sale is published. */
export default function usePublishGalleryPrompt({ saleId, photos, onStoredPhotos, publish }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const singles = (photos || []).filter(isSplitSingle);

  const ask = () => (saleId && singles.length ? setOpen(true) : publish());

  const choose = async include => {
    setBusy(true);
    try {
      const { data } = await base44.functions.invoke('saveSaleImageChanges', {
        sale_id: saleId,
        updates: singles.map(p => ({ photo_id: p.pipeline.id, gallery: { left_out: !include } })),
      });
      onStoredPhotos(data.images);
      setOpen(false);
      await publish();
    } catch (error) {
      window.alert(error.response?.data?.error || error.message || 'Could not save your gallery choice.');
    } finally {
      setBusy(false);
    }
  };

  return { ask, dialog: { open, busy, count: singles.length, onChoose: choose, onClose: () => setOpen(false) } };
}