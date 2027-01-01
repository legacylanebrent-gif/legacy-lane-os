import { base44 } from '@/api/base44Client';
import usePhotoSubItems from '@/hooks/usePhotoSubItems';
import usePhotoGallery from '@/hooks/usePhotoGallery';
import uploadSalePhoto from '@/lib/uploadSalePhoto';

/** Clear, multi-item pricing and crop suggestions for sale photos. */
export default function usePhotoCardTools({ saleId, analysis, onStoredPhotos }) {
  const subItems = usePhotoSubItems(saleId, async images => {
    onStoredPhotos(images);
    await analysis.refresh();
  });

  const gallery = usePhotoGallery(saleId, async images => {
    onStoredPhotos(images);
    await analysis.refresh();
  });

  const clear = async photo => {
    try {
      const response = await base44.functions.invoke('toggleSaleImageSkip', {
        sale_id: saleId,
        photo_id: photo.pipeline?.id,
        image_url: photo.url,
        image_revision: photo.pipeline?.revision,
        skip_item: false,
        clear_data: true,
      });
      onStoredPhotos(response.data.images);
      await analysis.refresh();
    } catch (error) {
      window.alert(error.response?.data?.error || error.message || 'Could not update this photo.');
    }
  };

  const retake = async (photo, file) => {
    const image = await uploadSalePhoto(file);
    const response = await base44.functions.invoke('saveSaleImageChanges', {
      sale_id: saleId,
      updates: [{ photo_id: photo.pipeline?.id, image_url: photo.url, retake: image }],
    });
    onStoredPhotos(response.data.images);
    await analysis.refresh();
  };

  const priceItems = async photo => {
    const result = await subItems.detect(photo);
    if (!result) return;
    // Fills only an empty title or description, never the operator's own wording.
    const fields = {};
    if (!photo.name && result.scene_summary) fields.name = result.scene_summary;
    if (!photo.description) fields.description = result.rows.map(r => `${r.label} (~$${r.price})`).join(', ');
    if (Object.keys(fields).length) await analysis.saveFields(photo, fields);
  };

  return {
    subItems,
    gallery,
    clear,
    retake,
    priceItems,
    usePrice: (photo, price) => analysis.saveFields(photo, { price }),
  };
}