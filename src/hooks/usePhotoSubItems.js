import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { cropToUrl } from '@/lib/cropPhoto';

export const photoKeyOf = photo => photo.pipeline?.id || photo.url;

/** The separate items found in each sale photo, with their deep scans. */
export default function usePhotoSubItems(saleId, onCreated) {
  const [rows, setRows] = useState([]);
  const [pending, setPending] = useState({});
  const [errors, setErrors] = useState({});
  const [loaded, setLoaded] = useState(false);

  const call = async body => {
    try {
      const { data } = await base44.functions.invoke('photoSubItems', { sale_id: saleId, ...body });
      return data;
    } catch (error) {
      throw new Error(error.response?.data?.error || error.message);
    }
  };

  useEffect(() => {
    if (saleId) call({ action: 'list' }).then(data => { setRows(data.rows); setLoaded(true); });
  }, [saleId]);

  const replace = row => setRows(prev => prev.map(r => (r.id === row.id ? row : r)));

  // Runs one request while marking its line (or photo) busy; failures show there.
  const run = async (key, work) => {
    setPending(prev => ({ ...prev, [key]: true }));
    setErrors(prev => ({ ...prev, [key]: '' }));
    try {
      return await work();
    } catch (error) {
      setErrors(prev => ({ ...prev, [key]: error.message }));
      return null;
    } finally {
      setPending(prev => ({ ...prev, [key]: false }));
    }
  };

  const detect = photo => run(photoKeyOf(photo), async () => {
    const key = photoKeyOf(photo);
    const data = await call({ action: 'detect', photo_id: key });
    setRows(prev => [...prev.filter(r => r.photo_id !== key), ...data.rows]);
    return data;
  });

  /** Returns false once search credits run out. */
  const search = async (photo, row) => (await run(row.id, async () => {
    const cropUrl = row.crop_url || (row.box ? await cropToUrl(photo.url, row.box) : null);
    if (!cropUrl) throw new Error('Tap the picture to crop this item first.');
    const data = await call({ action: 'search', id: row.id, crop_url: cropUrl });
    if (data.exhausted) throw Object.assign(new Error(data.message), { exhausted: true });
    replace(data.row);
    return true;
  })) !== null;

  const searchMany = async (photo, list) => {
    for (const row of list) {
      if (!(await search(photo, row))) break;
    }
  };

  const update = async (row, patch) => (await run(row.id, async () => {
    replace((await call({ action: 'update', id: row.id, ...patch })).row);
    return true;
  })) === true;

  /** Takes a search result's title (and price, when it has one) for this line. */
  const useMatch = async (row, match) => (await run(row.id, async () => {
    const data = await call({ action: 'use_match', id: row.id, title: match.title, price: match.price });
    replace(data.row);
    if (data.images) await onCreated(data.images);
    return true;
  })) === true;

  /** Deletes the single item card made from this line. */
  const removeSingle = row => run(row.id, async () => {
    const data = await call({ action: 'remove_single', id: row.id });
    replace(data.row);
    await onCreated(data.images);
  });

  const describe = (photo, title, findPrice) =>
    call({ action: 'describe', photo_id: photoKeyOf(photo), title, find_price: findPrice });

  /** Saves any missing crops, then adds each kept item to the sale as its own photo. */
  const createSingles = (photo, list) => run(photoKeyOf(photo), async () => {
    const key = photoKeyOf(photo);
    for (const row of list) {
      if (row.crop_url || !row.box) continue;
      const cropUrl = await cropToUrl(photo.url, row.box);
      await call({ action: 'update', id: row.id, box: row.box, crop_url: cropUrl });
    }
    const data = await call({ action: 'create_singles', photo_id: key });
    setRows(prev => [...prev.filter(r => r.photo_id !== key), ...data.rows]);
    await onCreated(data.images);
  });

  /** Leaves a multi-item photo as one, without using any AI credits. */
  const skip = photo => run(photoKeyOf(photo), async () => {
    const { row } = await call({ action: 'skip', photo_id: photoKeyOf(photo) });
    setRows(prev => [...prev, row]);
    return true;
  });

  return {
    skip,
    wasSkipped: photo => rows.some(r => r.photo_id === photoKeyOf(photo) && r.split_skipped),
    detect, search, searchMany, update, createSingles, useMatch, removeSingle, describe, loaded,
    suggestCrop: async photo => (await call({ action: 'detect', single: true, photo_id: photoKeyOf(photo) })).box,
    rowsOf: photo => rows.filter(r => r.photo_id === photoKeyOf(photo) && !r.split_skipped),
    isBusy: key => !!pending[key],
    errorOf: key => errors[key] || '',
  };
}