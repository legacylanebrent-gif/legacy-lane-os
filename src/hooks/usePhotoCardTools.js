import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { multiItemRequest } from '@/lib/multiItemPricing';

/** Skip, Clear and multi-item pricing for one sale photo. */
export default function usePhotoCardTools({ saleId, analysis, onStoredPhotos }) {
  const [multi, setMulti] = useState({});
  const keyOf = photo => photo.pipeline?.id || photo.url;

  const changeHold = async (photo, body) => {
    try {
      const response = await base44.functions.invoke('toggleSaleImageSkip', {
        sale_id: saleId,
        photo_id: photo.pipeline?.id,
        image_url: photo.url,
        image_revision: photo.pipeline?.revision,
        ...body,
      });
      onStoredPhotos(response.data.images);
      await analysis.refresh();
      return true;
    } catch (error) {
      window.alert(error.response?.data?.error || error.message || 'Could not update this photo.');
      return false;
    }
  };

  const skip = photo => changeHold(photo, { skip_item: true });

  const clear = async photo => {
    if (!window.confirm("Clear this photo's title, description and price?")) return;
    const cleared = await changeHold(photo, { skip_item: false, clear_data: true });
    if (cleared) setMulti(prev => ({ ...prev, [keyOf(photo)]: null }));
  };

  const priceItems = async photo => {
    const key = keyOf(photo);
    setMulti(prev => ({ ...prev, [key]: { loading: true } }));
    try {
      const result = await base44.integrations.Core.InvokeLLM(multiItemRequest(photo.url));
      setMulti(prev => ({ ...prev, [key]: { result } }));
      // Fills only an empty title or description, never the operator's own wording.
      const fields = {};
      if (!photo.name && result.scene_summary) fields.name = result.scene_summary;
      if (!photo.description) {
        const list = (result.items || []).map(item => `${item.label} (~$${item.estate_sale_price})`).join(', ');
        if (list || result.scene_summary) fields.description = list || result.scene_summary;
      }
      if (Object.keys(fields).length) await analysis.saveFields(photo, fields);
    } catch (error) {
      setMulti(prev => ({ ...prev, [key]: { error: error.message || 'Could not price these items.' } }));
    }
  };

  return {
    skip,
    clear,
    priceItems,
    usePrice: (photo, price) => analysis.saveFields(photo, { price }),
    multiOf: photo => multi[keyOf(photo)] || null,
  };
}