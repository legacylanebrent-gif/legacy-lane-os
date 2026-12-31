import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';

/**
 * Front-end transport for the canonical photo analysis pipeline.
 * All work happens server-side, one photo at a time, and every photo keeps its
 * own saved state — so closing the page loses nothing.
 */
const LANES = 3;

// A long run on a phone will lose the connection now and then (screen lock, app
// switch, weak signal). These two actions are safe to send again: a photo already
// claimed on the server is never handed out or billed a second time.
const RESENDABLE = ['next', 'status', 'step1_commit', 'step1_analyze', 'step2_commit', 'step2_analyze'];
const RETRY_DELAYS_MS = [2000, 4000, 8000, 16000, 30000];
const isDropped = error => !error.response || [429, 502, 503, 504].includes(error.response.status);

const pause = async ms => {
  await new Promise(resolve => setTimeout(resolve, ms));
  if (document.visibilityState === 'visible') return;
  await new Promise(resolve => document.addEventListener('visibilitychange', resolve, { once: true }));
};

const ref = photo => ({
  photo_id: photo?.pipeline?.id,
  image_revision: photo?.pipeline?.revision,
  edit_revision: photo?.pipeline?.edit_revision,
});

export default function useSalePhotoAnalysis({ saleId, onPhoto, onRunComplete }) {
  const [state, setState] = useState({ counts: null, credits: null, running: false, mode: null, progress: null, error: '' });
  const runningRef = useRef(false);
  // Goes up each time a run starts or is cancelled, so a cancelled run knows to stop.
  const runRef = useRef(0);

  const call = useCallback(async body => {
    const run = runRef.current;
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await base44.functions.invoke('salePhotoAnalysis', { sale_id: saleId, ...body });
        return response.data || {};
      } catch (error) {
        const dropped = isDropped(error);
        if (dropped && RESENDABLE.includes(body.action) && attempt < RETRY_DELAYS_MS.length) {
          await pause(RETRY_DELAYS_MS[attempt]);
          // Never send it again once the operator has cancelled.
          if (run === runRef.current) continue;
        }
        if (!error.response) throw new Error('The connection dropped. Finished photos are saved; run it again to continue.');
        throw new Error(error.response.data?.error || error.message || 'Photo analysis failed');
      }
    }
  }, [saleId]);

  const refresh = useCallback(async () => {
    if (!saleId) return;
    try {
      const data = await call({ action: 'status' });
      setState(s => ({ ...s, counts: data.counts || s.counts, credits: data.credits ?? s.credits }));
    } catch (error) {
      setState(s => ({ ...s, error: error.message }));
    }
  }, [saleId, call]);

  /** Copy saved answers into the sale. Step 1 also returns the next photos to analyze. */
  const commit = async (step = 1) => {
    const data = await call({ action: `step${step}_commit` });
    (data.photos || []).forEach(photo => onPhoto?.(photo));
    if (data.counts) setState(s => ({ ...s, counts: data.counts }));
    return data;
  };

  // Answers left over from an interrupted batch are picked up when the sale is opened.
  useEffect(() => {
    if (!saleId) return;
    (async () => {
      try {
        const searched = await commit(2);
        const data = await commit();
        if (data.photos?.length || searched.photos?.length) await onRunComplete?.();
      } catch (error) {
        console.error('Could not copy saved photo results:', error.message);
      }
      await refresh();
    })();
  }, [saleId]);

  const settle = result => {
    if (result.photo) onPhoto?.(result.photo);
    // A paid guest package includes a fixed number of AI descriptions. When they
    // run out the run stops cleanly and says so — manual entry stays available.
    if (result.allowance_exhausted) {
      setState(s => ({
        ...s,
        counts: result.counts || s.counts,
        credits: result.credits ?? s.credits,
        error: result.message || 'All included AI descriptions for this sale have been used. You can still add and price items by hand.',
      }));
      return;
    }
    if (result.counts || result.photo) setState(s => ({
      ...s,
      counts: result.counts || s.counts,
      credits: result.credits ?? s.credits,
      // One finished photo is visible progress even when the totals do not move.
      progress: s.progress && result.photo ? { ...s.progress, done: s.progress.done + 1 } : s.progress,
    }));
  };

  const drain = async cancelled => {
    let exhausted = false;
    // Saved answers go in first, so those photos are never analyzed twice.
    await commit();
    // A run stops after one batch; the operator starts the next one.
    let claimed = 0;
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (claimed < ANALYSIS_BATCH_SIZE && !cancelled()) {
        claimed += 1;
        const result = await call({ action: 'next', credits_exhausted: exhausted });
        if (cancelled()) return;
        if (result.exhausted) exhausted = true;
        settle(result);
        if (result.done) return;
      }
    }));
    await onRunComplete?.();
    await refresh();
  };

  const guard = (work, mode = null) => async (...args) => {
    if (!saleId) { setState(s => ({ ...s, error: 'Save the sale before analyzing photos.' })); return false; }
    if (runningRef.current) return false;
    runningRef.current = true;
    const run = ++runRef.current;
    const cancelled = () => run !== runRef.current;
    setState(s => ({ ...s, running: true, mode, progress: null, error: '' }));
    try { await work(cancelled, ...args); return !cancelled(); }
    catch (error) { if (!cancelled()) setState(s => ({ ...s, error: error.message })); return false; }
    finally {
      if (!cancelled()) {
        runningRef.current = false;
        setState(s => ({ ...s, running: false, mode: null, progress: null }));
      }
    }
  };

  /** Close the run at once, even if a request is hung, and keep what already finished. */
  const stop = async () => {
    runRef.current += 1;
    runningRef.current = false;
    setState(s => ({ ...s, running: false, mode: null, progress: null, error: '' }));
    try {
      await commit(2);
      await commit();
      await onRunComplete?.();
    } catch (error) {
      console.error('Could not copy saved photo results:', error.message);
    }
    await refresh();
  };

  // One finished Step 1 photo: show it now, before the batch is copied into the sale.
  const showFinished = result => {
    if (result.photo) onPhoto?.(result.photo);
    setState(s => ({
      ...s,
      progress: s.progress && { ...s.progress, done: s.progress.done + 1 },
      counts: s.counts && result.state ? {
        ...s.counts,
        pending: Math.max(0, s.counts.pending - 1),
        [result.state]: (s.counts[result.state] || 0) + 1,
      } : s.counts,
    }));
  };

  /** Analyze the next batch of photos that still need work, then stop. */
  const start = guard(async cancelled => {
    const queue = [...((await commit()).next || [])];
    if (cancelled()) return;
    // Only part-finished photos remain: the older path resumes them.
    if (!queue.length) return drain(cancelled);
    // Counted now: the lanes empty the queue before React reads it.
    const total = queue.length;
    setState(s => ({ ...s, progress: { total, done: 0 } }));
    let stopped = '';
    const lanes = await Promise.allSettled(Array.from({ length: LANES }, async () => {
      while (queue.length && !stopped && !cancelled()) {
        try {
          const result = await call({ action: 'step1_analyze', ...queue.shift() });
          if (cancelled()) return;
          if (result.allowance_exhausted) stopped = result.message;
          else showFinished(result);
        } catch (error) {
          stopped = error.message;
          throw error;
        }
      }
    }));
    if (cancelled()) return;
    await commit();
    await onRunComplete?.();
    await refresh();
    const failed = lanes.find(lane => lane.status === 'rejected');
    if (failed) throw failed.reason;
    if (stopped) setState(s => ({ ...s, error: stopped }));
  }, 'step1');

  /** Requeue failed / interrupted / credit-blocked photos, then run them. */
  const retryFailed = guard(async cancelled => {
    await call({ action: 'retry_failed' });
    if (!cancelled()) await drain(cancelled);
  }, 'step1');

  /** Step 2: the paid web search for one batch of the photos the operator selected. */
  const startStep2 = guard(async (cancelled, photoIds, onSearched) => {
    const queue = photoIds.slice(0, ANALYSIS_BATCH_SIZE);
    const total = queue.length;
    // Shown at once, so the window never falls back to the Step 1 count while getting ready.
    setState(s => ({ ...s, progress: { total, done: 0 } }));
    await commit(2);
    let stopped = '';
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (queue.length && !stopped && !cancelled()) {
        const photo_id = queue.shift();
        try {
          const result = await call({ action: 'step2_analyze', photo_id });
          if (cancelled()) return;
          if (result.exhausted) { stopped = result.message; return; }
          if (result.photo) onPhoto?.(result.photo);
          onSearched?.(photo_id);
          setState(s => ({ ...s, progress: s.progress && { ...s.progress, done: s.progress.done + 1 } }));
        } catch (error) {
          stopped = error.message;
        }
      }
    }));
    if (cancelled()) return;
    await commit(2);
    await onRunComplete?.();
    await refresh();
    if (stopped) throw new Error(stopped);
  }, 'step2');

  const single = (photo, body, { follow = true, mode = 'single' } = {}) => guard(async cancelled => {
    const result = await call({ ...body, ...ref(photo) });
    if (cancelled()) return;
    settle(result);
    if (follow) await drain(cancelled);
    else await refresh();
  }, mode)();

  /** Step 3: fill empty Price fields with the suggested prices. */
  const postPrices = guard(async () => {
    const data = await call({ action: 'step3_prices' });
    (data.photos || []).forEach(photo => onPhoto?.(photo));
  }, 'save');

  return {
    state,
    postPrices,
    refresh,
    start,
    startStep2,
    stop,
    retryFailed,
    retry: photo => single(photo, { action: 'retry' }),
    /** Re-read one photo. A cropped focus area is the image this run reads; null returns to the whole photo. */
    reanalyze: (photo, focus = null) => single(photo, { action: 'reanalyze', focus: focus || null }),
    /** Take the operator's own skip / do-not-scan marker off one photo, then analyze it. */
    releaseHold: photo => single(photo, { action: 'release_hold' }),
    research: photo => single(photo, { action: 'research' }),
    classify: (photo, classification) => single(photo, { action: 'classify', classification }),
    saveFields: (photo, fields) => single(photo, { action: 'save_fields', fields }, { follow: false, mode: 'save' }),
    applyPrice: photo => single(photo, { action: 'apply_price' }, { follow: false, mode: 'save' }),
  };
}