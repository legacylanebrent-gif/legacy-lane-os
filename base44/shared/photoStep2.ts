/**
 * Step 2 in batches, the same way as Step 1. Each photo's search answer is saved to its
 * own PhotoResult record, and the batch is copied into the sale in one conditional write.
 *
 *  step2_analyze search and price one selected photo, then save the answer
 *  step2_commit  copy saved answers into the sale
 *
 * The record is created BEFORE the paid search, so the same photo is never billed twice.
 */
import { JOB_KEY, SINGLE, LEASE_MS, jobOf, viewState, summarize, researchWithProviders, reviewFlags, applyResult, attachBrand } from './photoAnalysis.ts';
import { mutateSalePhotos, locatePhoto, authorizePhotoSale, initializePhoto } from './photoStore.ts';

const INTERRUPTED = 'The paid search was interrupted before its answer was stored. Retry only if you accept a possible second search credit.';

/** A photo can be searched once Step 1 has described it and it is not on hold or being worked on. */
function searchable(photo) {
  return ['ready', 'needs_review', 'failed'].includes(viewState(photo)) && !!jobOf(photo)?.basic;
}

function apply(photo, row) {
  const previous = jobOf(photo);
  const at = new Date().toISOString();
  const research = row.research || null;
  const flags = research ? reviewFlags(previous.basic, research) : previous.review_flags || [];
  const interrupted = !research && !row.error;
  const job = {
    ...previous,
    id: crypto.randomUUID(),
    state: research ? (flags.length ? 'needs_review' : 'ready') : interrupted ? 'outcome_unknown' : 'failed',
    stage: research ? 'final' : 'described',
    classification: SINGLE,
    classification_source: previous.classification === SINGLE ? previous.classification_source : 'operator',
    // A failed repeat search keeps the earlier answer, so the photo stays tagged as searched.
    research: research || previous.research || null,
    research_kind: 'keyword',
    use_search: false,
    review_flags: flags,
    error: research ? null : row.error || INTERRUPTED,
    retryable: false,
    finished_at: at,
    at,
  };
  photo.pipeline.jobs = { ...photo.pipeline.jobs, [JOB_KEY]: job };
  if (research) applyResult(photo, job);
  return job;
}

async function commit({ service, user, saleId }) {
  const Results = service.entities.PhotoResult;
  const rows = await Results.filter({ sale_id: saleId, step: 2 }, 'created_date', 500);
  let applied = [];
  let finished = [];
  const result = await mutateSalePhotos(service, saleId, user, images => {
    applied = [];
    finished = [];
    for (const row of rows) {
      // Still within its lease: the search may be running right now.
      const running = !row.research && !row.error && Date.parse(row.created_date) > Date.now() - LEASE_MS;
      const photo = images.find(p => p.pipeline.id === row.photo_id);
      if (running || (photo && viewState(photo) === 'blocked')) continue;
      finished.push(row.id);
      if (!photo || photo.pipeline.revision !== row.revision || !searchable(photo)) continue;
      const job = apply(photo, row);
      applied.push({ photo: structuredClone(photo), job });
    }
  });
  for (const { photo, job } of applied) {
    await attachBrand({ service, user, saleId }, { photo_id: photo.pipeline.id }, job, photo);
  }
  if (finished.length) await Results.deleteMany({ id: { $in: finished } });
  return { photos: applied.map(entry => entry.photo), counts: summarize(result.images) };
}

async function priceFromSearch(service, photo, basic, evidence) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await researchWithProviders(service, photo, basic, evidence);
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 2500 * attempt));
    }
  }
}

async function analyze({ service, user, saleId, body, credits, spendCredit, shopping }) {
  const sale = await service.entities.EstateSale.get(saleId);
  authorizePhotoSale(sale, user);
  const photo = locatePhoto((sale.images || []).map(initializePhoto), { photo_id: body.photo_id });
  if (!searchable(photo)) return { photo: null };

  const Results = service.entities.PhotoResult;
  const key = { sale_id: saleId, photo_id: photo.pipeline.id, revision: photo.pipeline.revision, step: 2 };
  let [row] = await Results.filter(key);
  // Already paid for: either finished, or still running from an earlier request.
  if (row && !row.research && !row.error) return { photo: null };
  if (!row) {
    const noCredits = { exhausted: true, message: 'No search credits are left. The remaining photos were not searched.' };
    if (!(await credits())?.allowed) return noCredits;
    row = await Results.create(key);
    if ((await spendCredit())?.allowed === false) {
      await Results.delete(row.id);
      return noCredits;
    }
    let answer;
    try {
      const job = jobOf(photo);
      const search = await shopping(photo, job.basic);
      const evidence = {
        matches: [...(search.matches || []), ...(job.research?.evidence?.matches || job.lens_cache || [])],
        price_note: search.price_note,
        query: search.query || null,
        source: 'serpapi_google_shopping',
      };
      answer = { research: await priceFromSearch(service, photo, job.basic, evidence) };
    } catch (error) {
      answer = { error: String(error.message || 'Web search failed').slice(0, 300) };
    }
    await Results.update(row.id, answer);
    row = { ...row, ...answer };
  }
  apply(photo, row);
  return { photo };
}

export async function runStep2(ctx) {
  authorizePhotoSale(await ctx.service.entities.EstateSale.get(ctx.saleId), ctx.user);
  return ctx.body.action === 'step2_commit' ? commit(ctx) : analyze(ctx);
}