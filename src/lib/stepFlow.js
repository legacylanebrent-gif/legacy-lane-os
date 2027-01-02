import { jobOf, viewStateOf, pictureSearched } from '@/lib/photoAnalysisState';
import { isSplitSingle } from '@/lib/galleryVisibility';

/** A step counts as "mostly completed" at this share of its photos. */
export const MOSTLY = 0.8;

const DONE_STATES = ['ready', 'needs_review', 'awaiting_credits'];
const isGroup = photo => jobOf(photo)?.classification === 'group';

const progressOf = (list, isDone) => {
  const done = list.filter(isDone).length;
  return { done, total: list.length, complete: !list.length || done >= list.length * MOSTLY };
};

/** Stoplight color: red not started, yellow under way, green finished. */
export const lightOf = (done, total) => {
  if (total > 0 && done >= total) return 'green';
  return done > 0 ? 'yellow' : 'red';
};

/**
 * Each step's stoplight color, and why it is still locked (null once open).
 * Step 3 is optional, so it gates nothing.
 */
export function stepProgress(photos, subItems, listGenerated) {
  const active = photos.filter(p => viewStateOf(p) !== 'blocked');
  const singles = active.filter(p => !isGroup(p) && !p.excluded_from_public);

  const analyzed = progressOf(active.filter(p => !isSplitSingle(p)), p => DONE_STATES.includes(viewStateOf(p)));
  const split = progressOf(active.filter(isGroup), photo => {
    const rows = subItems.rowsOf(photo);
    return subItems.wasSkipped(photo) || (rows.length > 0
      && rows.every(r => r.removed || r.single_photo_id || r.item_id || !(r.box || r.crop_url)));
  });
  const searched = progressOf(singles, p => pictureSearched(jobOf(p)));
  const priced = progressOf(singles, p => p.price > 0);

  const step1 = lightOf(analyzed.done, analyzed.total);
  // With no multi-item photos, Step 2 is finished as soon as Step 1 is.
  const noSplits = !split.total && step1 === 'green';
  const status = {
    1: step1,
    2: subItems.loaded && noSplits ? 'green' : lightOf(split.done, split.total),
    3: lightOf(searched.done, searched.total),
    4: lightOf(priced.done, priced.total),
    5: listGenerated ? 'green' : 'red',
  };

  if (!subItems.loaded) {
    const loading = 'Checking your progress…';
    return { status, locks: { 2: loading, 3: loading, 4: loading, 5: loading, 6: loading } };
  }

  const after1 = analyzed.complete && photos.length > 0
    ? null : `Unlocks when Step 1 is mostly done (${analyzed.done} of ${analyzed.total} photos analyzed).`;
  const after2 = after1 || (split.complete
    ? null : `Unlocks when Step 2 is mostly done (${split.done} of ${split.total} multi-item photos split or skipped).`);
  const after4 = after2 || (priced.complete
    ? null : `Unlocks when Step 4 is mostly done (${priced.done} of ${priced.total} photos priced).`);
  const after5 = after4 || (listGenerated ? null : 'Unlocks after you generate the pricing list (Step 5 in Descriptions & Pricing).');

  return { status, locks: { 2: after1, 3: after2, 4: after2, 5: after4, 6: after5 } };
}