import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

const POST_BATCH = 20;

/** Skip / Add to List answers for a sale, and posting the list to the marketplace. */
export default function useMarketList(saleId, onPosted) {
  const [choices, setChoices] = useState(null);
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const invoke = async (name, body) => {
    try {
      return (await base44.functions.invoke(name, { sale_id: saleId, ...body })).data;
    } catch (e) {
      throw new Error(e.response?.data?.error?.message || e.response?.data?.error || e.message);
    }
  };
  const apply = data => setChoices(Object.fromEntries(data.choices.map(c => [c.photo_id, c.choice])));

  useEffect(() => {
    if (saleId) invoke('saleMarketList', { action: 'list' }).then(apply).catch(e => setError(e.message));
  }, [saleId]);

  const choose = async (photoIds, choice) => {
    setSaving(true);
    setError('');
    try {
      apply(await invoke('saleMarketList', { action: 'choose', photo_ids: photoIds, choice }));
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const post = async photoIds => {
    setError('');
    setMessage('');
    let posted = 0;
    let needsPrice = 0;
    let onPublish = false;
    try {
      for (let i = 0; i < photoIds.length; i += POST_BATCH) {
        const photo_ids = photoIds.slice(i, i + POST_BATCH);
        setPosting(`${i} of ${photoIds.length} done`);
        await invoke('createItemsFromPhotos', { photo_ids });
        const data = await invoke('saleMarketList', { action: 'post', photo_ids });
        posted += data.posted;
        needsPrice += data.needs_price;
        onPublish = data.on_publish;
      }
      setMessage(`${posted} item${posted === 1 ? '' : 's'} ${onPublish ? 'will be added to the Marketplace when you publish the sale' : 'posted to the Marketplace'}${needsPrice ? ` · ${needsPrice} need a price first` : ''}.`);
      await onPosted?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setPosting('');
    }
  };

  return { choices, saving, posting, message, error, choose, post };
}