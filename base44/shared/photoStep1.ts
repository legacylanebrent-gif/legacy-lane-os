/**
 * Step 1 in batches. Each photo's answer is saved to its own PhotoResult record,
 * and the whole batch is copied into the sale in one conditional write.
 *
 *  step1_commit  copy saved answers into the sale, then list the next photos
 *  step1_analyze describe one photo and save the answer
 */
import { JOB_KEY, SINGLE, GROUP, jobOf, viewState, summarize, describeWithBase44, reviewFlags, applyResult, attachBrand } from './photoAnalysis.ts';
import { mutateSalePhotos, locatePhoto, authorizePhotoSale, initializePhoto } from './photoStore.ts';
import { saleAiAllowance, consumeDescriptionAllowance } from './saleEntitlement.ts';
import { useBasic, NO_BASIC_MESSAGE } from './searchCredits.ts';

export const BATCH_SIZE = 50;

/** A photo that still needs its very first description. Anything part-finished stays on the older path. */
function needsStep1(photo) {
  if (viewState(photo) !== 'pending') return false;
  const job = jobOf(photo);
  return !job || (!job.basic && !job.use_search && !job.research_kind);
}

function finishedJob(photo, row) {
  const at = new Date().toISOString();
  const basic = row.basic || null;
  const classification = basic ? (basic.photo_type === SINGLE ? SINGLE : GROUP) : null;
  const flags = basic ? reviewFlags(basic, null) : [];
  return {
    id: crypto.randomUUID(),
    revision: photo.pipeline.revision,
    state: !basic ? 'failed' : flags.length ? 'needs_review' : 'ready',
    stage: basic ? 'final' : 'claimed',
    claimed_at: at,
    created_at: at,
    finished_at: at,
    at,
    attempts: 1,
    classification,
    classification_source: basic ? 'ai' : null,
    basic,
    research: null,
    research_kind: null,
    use_search: false,
    lens_cache: null,
    review_flags: flags,
    error: row.error || null,
    retryable: false,
  };
}

function apply(photo, row) {
  const job = finishedJob(photo, row);
  photo.pipeline.jobs = { ...photo.pipeline.jobs, [JOB_KEY]: job };
  if (job.basic) applyResult(photo, job);
  return job;
}

async function describeWithRetry(describe, photo) {
  for (let attempt = 1; ; attempt++) {
    try {
      return { basic: await describe(photo) };
    } catch (error) {
      const status = error.status || 500;
      const transient = !error.definite_rejection && (status === 429 || status >= 500);
      if (!transient || attempt === 3) return { error: String(error.message || 'Photo analysis failed').slice(0, 300) };
      await new Promise(resolve => setTimeout(resolve, 2500 * attempt));
    }
  }
}

async function commit({ service, user, saleId }) {
  const Results = service.entities.PhotoResult;
  // Step 2 answers live in the same records and are copied in by photoStep2.
  const rows = (await Results.filter({ sale_id: saleId }, 'created_date', 500)).filter(row => row.step !== 2);
  let applied = [];
  let finished = [];
  const result = await mutateSalePhotos(service, saleId, user, images => {
    applied = [];
    finished = [];
    for (const row of rows) {
      const photo = images.find(p => p.pipeline.id === row.photo_id);
      // A photo put on hold mid-batch keeps its saved answer for later.
      if (photo && viewState(photo) === 'blocked') continue;
      finished.push(row.id);
      if (!photo || photo.pipeline.revision !== row.revision || !needsStep1(photo)) continue;
      const job = apply(photo, row);
      applied.push({ photo: structuredClone(photo), job });
    }
  });
  for (const { photo, job } of applied) {
    await attachBrand({ service, user, saleId }, { photo_id: photo.pipeline.id }, job, photo);
  }
  if (finished.length) await Results.deleteMany({ id: { $in: finished } });
  return {
    photos: applied.map(entry => entry.photo),
    next: result.images.filter(needsStep1).slice(0, BATCH_SIZE)
      .map(p => ({ photo_id: p.pipeline.id, image_revision: p.pipeline.revision })),
    counts: summarize(result.images),
  };
}

async function analyze({ service, user, saleId, body, describe }) {
  const sale = await service.entities.EstateSale.get(saleId);
  authorizePhotoSale(sale, user);
  const photo = locatePhoto((sale.images || []).map(initializePhoto), body);
  if (!needsStep1(photo)) return { photo: null };

  const Results = service.entities.PhotoResult;
  const key = { sale_id: saleId, photo_id: photo.pipeline.id, revision: photo.pipeline.revision };
  let [row] = await Results.filter(key);
  if (!row) {
    const gate = await saleAiAllowance(service, sale);
    if (gate.limited && gate.remaining <= 0) {
      return {
        allowance_exhausted: true,
        message: `This sale has used all ${gate.allowance} included AI descriptions. You can still add and price items manually.`,
      };
    }
    if (!(await useBasic(service, user, 'photo analysis', saleId))) {
      return { allowance_exhausted: true, message: NO_BASIC_MESSAGE };
    }
    const run = describe || (p => describeWithBase44(service, p));
    row = await Results.create({ ...key, ...(await describeWithRetry(run, photo)) });
    if (row.basic && gate.limited) {
      try {
        await consumeDescriptionAllowance(service, gate.entitlement_id);
      } catch (error) {
        console.error('Allowance consumption failed:', error?.message || error);
      }
    }
  }
  const job = apply(photo, row);
  return { photo, state: job.state };
}

export async function runStep1(ctx) {
  authorizePhotoSale(await ctx.service.entities.EstateSale.get(ctx.saleId), ctx.user);
  return ctx.body.action === 'step1_commit' ? commit(ctx) : analyze(ctx);
}