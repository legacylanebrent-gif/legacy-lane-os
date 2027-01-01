import { useRef, useState } from 'react';
import { jobOf, viewStateOf } from '@/lib/photoAnalysisState';
import { photoKeyOf } from '@/hooks/usePhotoSubItems';

const isGroup = photo => jobOf(photo)?.classification === 'group' && viewStateOf(photo) !== 'blocked';

/** Offers multi-item photos one at a time to split or skip, then creates the kept items as single items. */
export default function useBatchSplit(photos, subItems) {
  const [progress, setProgress] = useState(null); // { done, total }
  const [failed, setFailed] = useState(0);
  const stopRef = useRef(false);

  const undecided = subItems.loaded
    ? photos.filter(p => isGroup(p) && !subItems.rowsOf(p).length && !subItems.wasSkipped(p))
    : [];
  // A split runs in the background while the next photo is already on screen.
  const waiting = undecided.filter(p => !subItems.isBusy(photoKeyOf(p)));
  const splitting = undecided.length - waiting.length;

  // Every found item that is not yet its own card, with the photo it came from.
  const items = photos.flatMap(photo => subItems.rowsOf(photo)
    .filter(row => !row.single_photo_id && !row.item_id)
    .map(row => ({ photo, row })));
  const kept = items.filter(({ row }) => !row.removed && (row.box || row.crop_url));

  // One photo at a time, because each one rewrites the sale's photo list.
  const create = async () => {
    const groups = photos
      .map(photo => ({ photo, rows: kept.filter(k => k.photo === photo).map(k => k.row) }))
      .filter(group => group.rows.length);
    stopRef.current = false;
    setFailed(0);
    setProgress({ done: 0, total: groups.length });
    for (let i = 0; i < groups.length && !stopRef.current; i += 1) {
      if ((await subItems.createSingles(groups[i].photo, groups[i].rows)) === null) setFailed(count => count + 1);
      setProgress({ done: i + 1, total: groups.length });
    }
    setProgress(null);
  };

  return { waiting, splitting, items, kept, progress, failed, create, stop: () => { stopRef.current = true; } };
}