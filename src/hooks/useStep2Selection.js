import { useState } from 'react';
import { viewStateOf, pictureSearched } from '@/lib/photoAnalysisState';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';

const jobFor = photo => photo.pipeline?.jobs?.analysis;

/** A photo can be ticked for Step 2 once Step 1 has described it. */
const canSearch = photo => !!jobFor(photo)?.basic && ['ready', 'needs_review', 'failed'].includes(viewStateOf(photo));

/** The photos ticked for Step 2, searched one batch at a time. */
export default function useStep2Selection(photos, startStep2) {
  const [picking, setPicking] = useState(false);
  const [picks, setPicks] = useState(() => new Set());
  const [batchDone, setBatchDone] = useState(false);

  const searchable = photos.filter(canSearch);
  // Ticked to begin with: every single item not yet searched by its picture.
  const suggested = searchable.filter(p => jobFor(p).classification === 'single' && !pictureSearched(jobFor(p)));
  const selectedIds = searchable.map(p => p.pipeline.id).filter(id => picks.has(id));

  const begin = () => {
    setPicks(new Set(suggested.map(p => p.pipeline.id)));
    setBatchDone(false);
    setPicking(true);
  };

  const toggle = (id, on) => setPicks(prev => {
    const next = new Set(prev);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  });

  const search = async () => {
    const ids = selectedIds;
    setBatchDone(false);
    const finished = await startStep2(ids, id => toggle(id, false));
    if (!finished) return;
    if (ids.length > ANALYSIS_BATCH_SIZE) setBatchDone(true);
    else setPicking(false);
  };

  return {
    picking,
    batchDone,
    selectedIds,
    suggestedCount: suggested.length,
    available: searchable.length > 0,
    isPicked: id => picks.has(id),
    canPick: canSearch,
    begin,
    toggle,
    search,
    cancel: () => { setPicking(false); setBatchDone(false); },
    closeBatchDialog: () => setBatchDone(false),
  };
}