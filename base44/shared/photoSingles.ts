import { mutateSalePhotos, photoError } from './photoStore.ts';
import { roundPrice } from './roundPrice.ts';

export const singlePhotoId = row => `sub-${row.id}`;

function singlePhoto(row) {
  const revision = crypto.randomUUID();
  const description = row.description || row.research?.description || row.label;
  const now = new Date().toISOString();
  return {
    url: row.crop_url,
    name: row.label,
    description,
    price: row.price > 0 ? roundPrice(row.price) : null,
    pipeline: {
      id: singlePhotoId(row),
      revision,
      edit_revision: crypto.randomUUID(),
      classification: 'single',
      operator_fields: ['name', 'price'],
      jobs: {
        analysis: {
          id: crypto.randomUUID(),
          revision,
          state: 'ready',
          stage: 'final',
          classification: 'single',
          classification_source: 'operator',
          basic: { title: row.label, description, suggested_price: row.price || null },
          research: row.research || null,
          review_flags: [],
          attempts: 1,
          created_at: now,
          at: now,
        },
      },
    },
  };
}

/** The group photo's wording, naming what is now listed on its own and what is not. */
function groupWording(rows, isSeparate) {
  const names = list => list.map(r => r.label).join(', ');
  const separate = rows.filter(isSeparate);
  const together = rows.filter(r => !isSeparate(r));
  const ordered = [...separate, ...together];
  let shown = ordered.length;
  const title = () => names(ordered.slice(0, shown)) + (shown < ordered.length ? ` and ${ordered.length - shown} more` : '');
  while (shown > 1 && title().length > 100) shown -= 1;
  return {
    name: title(),
    description: [
      separate.length ? `Listed separately: ${names(separate)}.` : '',
      together.length ? `Also in this photo: ${names(together)}.` : '',
    ].filter(Boolean).join(' '),
  };
}

/** Adds each kept crop to the sale as its own single-item photo, right after the group photo. */
export async function createSingles({ service, user, sale, photoKey, rows }) {
  const targets = rows.filter(r => !r.removed && !r.single_photo_id && !r.item_id && r.crop_url);
  if (!targets.length) throw photoError('There are no cropped items left to create.', 422);

  const creating = new Set(targets.map(r => r.id));
  const result = await mutateSalePhotos(service, sale.id, user, images => {
    const parent = images.find(p => p.pipeline.id === photoKey || p.url === photoKey);
    if (!parent) throw photoError('This photo is no longer on the sale. Reload the page.', 404);
    const fresh = targets.filter(r => !images.some(p => p.pipeline.id === singlePhotoId(r))).map(singlePhoto);
    images.splice(images.indexOf(parent) + 1, 0, ...fresh);
    Object.assign(parent, groupWording(rows, r => creating.has(r.id) || !!r.single_photo_id || !!r.item_id));
    parent.pipeline.operator_fields = [...new Set([...(parent.pipeline.operator_fields || []), 'name', 'description'])];
    parent.pipeline.edit_revision = crypto.randomUUID();
  });

  await service.entities.PhotoSubItem.bulkUpdate(targets.map(r => ({ id: r.id, single_photo_id: singlePhotoId(r) })));
  return result.images;
}