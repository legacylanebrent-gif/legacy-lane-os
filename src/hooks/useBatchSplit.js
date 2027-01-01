import { useRef, useState } from 'react';
import { jobOf, viewStateOf } from '@/lib/photoAnalysisState';

const LANES = 3;
const isGroup = photo => jobOf(photo)?.classification === 'group' && viewStateOf(photo) !== 'blocked';

/** Finds the items in every multi-item photo, then creates the kept ones as single items. */
export default function useBatchSplit(photos, subItems) {
  const [progress, setProgress] = useState(null); // { label, done, total }
  const [failed, setFailed] = useState(0);
  const stopRef = useRef(false);

  const waiting = subItems.loaded ? photos.filter(p => isGroup(p) && !subItems.rowsOf(p).length) : [];

  // Every found item that is not yet its own card, with the photo it came from.
  const items = photos.flatMap(photo => subItems.rowsOf(photo)
    .filter(row => !row.single_photo_id && !row.item_id)
    .map(row => ({ photo, row })));
  const kept = items.filter(({ row }) => !row.removed && (row.box || row.crop_url));

  const runAll = async (label, list, lanes, work) => {
    stopRef.current = false;
    setFailed(0);
    let next = 0;
    let done = 0;
    setProgress({ label, done, total: list.length });
    await Promise.all(Array.from({ length: lanes }, async () => {
      while (next < list.length && !stopRef.current) {
        const ok = await work(list[next++]);
        if (!ok) setFailed(count => count + 1);
        done += 1;
        setProgress({ label, done, total: list.length });
      }
    }));
    setProgress(null);
  };

  const split = () => runAll('Splitting photos', waiting, LANES, async photo => !!(await subItems.detect(photo)));

  // One photo at a time, because each one rewrites the sale's photo list.
  const create = () => {
    const groups = photos
      .map(photo => ({ photo, rows: kept.filter(k => k.photo === photo).map(k => k.row) }))
      .filter(group => group.rows.length);
    return runAll('Creating single items', groups, 1, async ({ photo, rows }) => (await subItems.createSingles(photo, rows)) !== null);
  };

  return { waiting, items, kept, progress, failed, split, create, stop: () => { stopRef.current = true; } };
}