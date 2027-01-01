import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import uploadSalePhoto from '@/lib/uploadSalePhoto';

/** Extra views and dimensions for a sale's photos, keyed by the main photo's ID. */
export default function usePhotoGallery(saleId, onImages) {
  const [galleries, setGalleries] = useState({});

  useEffect(() => {
    if (!saleId) return;
    base44.functions.invoke('photoGallery', { action: 'list', sale_id: saleId })
      .then(res => setGalleries(Object.fromEntries(res.data.galleries.map(g => [g.photo_id, g]))))
      .catch(error => console.error('Could not load extra photos:', error.message));
  }, [saleId]);

  const send = async (photo, payload) => {
    const { data } = await base44.functions.invoke('photoGallery', { sale_id: saleId, photo_id: photo.pipeline?.id, ...payload });
    setGalleries(prev => ({ ...prev, [data.gallery.photo_id]: data.gallery }));
    if (data.images) await onImages(data.images);
    return data;
  };

  return {
    of: photo => galleries[photo.pipeline?.id],
    add: async (photo, files) => {
      const photos = [];
      for (const file of files) photos.push(await uploadSalePhoto(file));
      return send(photo, { action: 'add', photos });
    },
    remove: (photo, extraId) => send(photo, { action: 'remove', extra_id: extraId }),
    saveDimensions: (photo, dimensions) => send(photo, { action: 'dimensions', ...dimensions }),
  };
}