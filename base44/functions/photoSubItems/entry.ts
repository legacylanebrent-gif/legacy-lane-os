import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizePhotoSale, mutateSalePhotos, photoError } from '../../shared/photoStore.ts';
import { researchWithProviders } from '../../shared/photoAnalysis.ts';
import { lensPhoto } from '../../shared/photoProviders.ts';
import { createSingles, singlePhotoId } from '../../shared/photoSingles.ts';
import { priceFromTitle } from '../../shared/titlePrice.ts';
import { roundPrice } from '../../shared/roundPrice.ts';
import { requireBasic } from '../../shared/searchCredits.ts';

const SEARCH_LEASE_MS = 3 * 60 * 1000;

const DETECT_SCHEMA = {
  type: 'object',
  properties: {
    scene_summary: { type: 'string' },
    lot_price: { type: 'number' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          price: { type: 'number' },
          box_2d: { type: 'array', items: { type: 'number' } },
        },
      },
    },
  },
};

const MULTI_PROMPT = `You are an estate sale pricing expert. This photo contains several items. List each distinct item or group of similar items (at most 12), the most valuable or interesting first. For each give a short label (e.g. "Set of 6 mugs", "Cast iron skillet"), a realistic estate sale price in USD (not retail), and box_2d: a tight bounding box as [ymin, xmin, ymax, xmax] on a 0-1000 scale. Also give scene_summary and a lot_price for selling everything together.`;

const SINGLE_PROMPT = `Find the one main item for sale in this photo. Return exactly one entry in items with its label and box_2d: a tight bounding box around the whole item as [ymin, xmin, ymax, xmax] on a 0-1000 scale.`;

function toBox(value) {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const [top, left, bottom, right] = value.map(n => Math.min(Math.max(Number(n) / 1000, 0), 1));
  const box = { x: left, y: top, w: right - left, h: bottom - top };
  return box.w > 0.02 && box.h > 0.02 ? box : null;
}

const findPhoto = (sale, key) => {
  const photo = (sale.images || []).find(p => p?.pipeline?.id === key || p?.url === key);
  if (!photo) throw photoError('This photo is no longer on the sale. Reload the page.', 404);
  return photo;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    if (!body.sale_id) return Response.json({ error: 'sale_id is required' }, { status: 400 });

    const service = base44.asServiceRole;
    const sale = await service.entities.EstateSale.get(body.sale_id);
    authorizePhotoSale(sale, user);
    const Rows = service.entities.PhotoSubItem;

    if (body.action === 'list') {
      const rows = await Rows.filter({ sale_id: sale.id }, 'created_date', 2000);
      // A single item whose card was deleted can be created again.
      const onSale = new Set((sale.images || []).map(p => p?.pipeline?.id));
      return Response.json({
        rows: rows.map(r => (r.single_photo_id && !onSale.has(singlePhotoId(r)) ? { ...r, single_photo_id: '' } : r)),
      });
    }

    if (body.action === 'create_singles') {
      const parent = findPhoto(sale, body.photo_id);
      const onSale = new Set((sale.images || []).map(p => p?.pipeline?.id));
      const rows = (await Rows.filter({ sale_id: sale.id, photo_id: body.photo_id }, 'created_date', 200))
        .map(r => (r.single_photo_id && !onSale.has(singlePhotoId(r)) ? { ...r, single_photo_id: '' } : r));
      const images = await createSingles({ service, user, sale, photoKey: parent.pipeline?.id || parent.url, rows });
      return Response.json({ images, rows: await Rows.filter({ sale_id: sale.id, photo_id: body.photo_id }, 'created_date', 200) });
    }

    // Remembers that the operator chose to keep this photo as one, so it is not offered again.
    if (body.action === 'skip') {
      findPhoto(sale, body.photo_id);
      const row = await Rows.create({ sale_id: sale.id, photo_id: body.photo_id, label: 'Kept as one photo', split_skipped: true });
      return Response.json({ row });
    }

    if (body.action === 'detect') {
      const photo = findPhoto(sale, body.photo_id);
      const single = body.single === true;
      await requireBasic(service, user, single ? 'crop suggestion' : 'split photo', sale.id);
      const found = await service.integrations.Core.InvokeLLM({
        prompt: single ? SINGLE_PROMPT : MULTI_PROMPT,
        file_urls: [photo.url],
        response_json_schema: DETECT_SCHEMA,
        model: 'gemini_3_flash',
      });
      const items = (found.items || []).filter(i => i.label);
      if (single) return Response.json({ box: toBox(items[0]?.box_2d) });
      if (!items.length) throw photoError('No separate items were found in this photo.', 422);
      // Searched or inventoried lines were paid for or used, so they are kept.
      const old = await Rows.filter({ sale_id: sale.id, photo_id: body.photo_id }, 'created_date', 200);
      const kept = old.filter(r => r.research || r.item_id || r.searching_at || r.removed || r.single_photo_id);
      const stale = old.filter(r => !kept.includes(r)).map(r => r.id);
      if (stale.length) await Rows.deleteMany({ id: { $in: stale } });
      const names = new Set(kept.map(r => r.label.toLowerCase()));
      const fresh = items.filter(i => !names.has(i.label.toLowerCase())).slice(0, 12);
      if (fresh.length) {
        await Rows.bulkCreate(fresh.map(i => ({
          sale_id: sale.id,
          photo_id: body.photo_id,
          label: i.label,
          price: i.price > 0 ? roundPrice(Math.round(i.price)) : 0,
          lot_price: found.lot_price > 0 ? roundPrice(Math.round(found.lot_price)) : 0,
          box: toBox(i.box_2d),
        })));
      }
      return Response.json({
        rows: await Rows.filter({ sale_id: sale.id, photo_id: body.photo_id }, 'created_date', 200),
        scene_summary: found.scene_summary || '',
      });
    }

    // A short description of the item, worded for the search result the operator chose.
    const describe = async (imageUrl, title) => {
      await requireBasic(service, user, 'description', sale.id);
      return String(await service.integrations.Core.InvokeLLM({
        prompt: `Write a two sentence estate sale description of the item in this photo. The operator identified it as "${title}" from a web listing. Describe only what is visible plus that name; do not claim authenticity, age or condition you cannot see, and do not mention websites, sellers or prices. Reply with the description only.`,
        file_urls: [imageUrl],
      })).trim();
    };
    const lookUpPrice = async (imageUrl, title) => {
      await requireBasic(service, user, 'price lookup', sale.id);
      return priceFromTitle(service, title, imageUrl);
    };

    if (body.action === 'describe') {
      if (!body.title) throw photoError('A title is required', 400);
      const url = findPhoto(sale, body.photo_id).url;
      const title = String(body.title);
      const [description, price] = await Promise.all([
        describe(url, title),
        body.find_price ? lookUpPrice(url, title) : null,
      ]);
      return Response.json({ description, price });
    }

    const row = await Rows.get(body.id);
    if (!row || row.sale_id !== sale.id) throw photoError('Item not found', 404);

    // Takes back a created single item: its card leaves the sale and the line is marked removed.
    if (body.action === 'remove_single') {
      const { images } = await mutateSalePhotos(service, sale.id, user, photos => {
        const index = photos.findIndex(p => p.pipeline.id === singlePhotoId(row));
        if (index !== -1) photos.splice(index, 1);
      });
      return Response.json({ images, row: await Rows.update(row.id, { removed: true, single_photo_id: '' }) });
    }

    if (body.action === 'use_match') {
      const title = String(body.title || '').trim();
      if (!title) throw photoError('This result has no title', 422);
      const image = row.crop_url || findPhoto(sale, row.photo_id).url;
      const [description, price] = await Promise.all([
        describe(image, title),
        body.price > 0 ? roundPrice(Number(body.price)) : lookUpPrice(image, title),
      ]);
      const patch = { label: title, description };
      if (price > 0) patch.price = price;
      let images = null;
      // Once this line has its own card, the card takes the same title, description and price.
      if (row.single_photo_id && (sale.images || []).some(p => p?.pipeline?.id === singlePhotoId(row))) {
        const fields = { name: title, description, ...(price > 0 ? { price } : {}) };
        ({ images } = await mutateSalePhotos(service, sale.id, user, photos => {
          const single = photos.find(p => p.pipeline.id === singlePhotoId(row));
          if (!single) return;
          Object.assign(single, fields);
          single.pipeline.operator_fields = [...new Set([...(single.pipeline.operator_fields || []), ...Object.keys(fields)])];
          single.pipeline.edit_revision = crypto.randomUUID();
        }));
      }
      return Response.json({ images, row: await Rows.update(row.id, patch) });
    }

    if (body.action === 'update') {
      const patch = {};
      if (body.price >= 0) patch.price = roundPrice(Number(body.price));
      if (typeof body.removed === 'boolean') patch.removed = body.removed;
      if (body.box) Object.assign(patch, { box: body.box, crop_url: String(body.crop_url || '') });
      return Response.json({ row: await Rows.update(row.id, patch) });
    }

    if (body.action === 'search') {
      if (row.searching_at && Date.now() - Date.parse(row.searching_at) < SEARCH_LEASE_MS) {
        throw photoError('This item is already being searched.', 409);
      }
      if (!/^https:\/\//i.test(body.crop_url || '')) throw photoError('The crop is missing.', 400);
      const spend = async check => (await base44.functions.invoke('checkGoogleLensCredits', { ...check, sale_id: sale.id })).data;
      const noCredits = { exhausted: true, message: 'No search credits are left.' };
      if (!(await spend({ check_only: true }))?.allowed) return Response.json(noCredits);
      await Rows.update(row.id, { searching_at: new Date().toISOString(), crop_url: body.crop_url, error: '' });
      if ((await spend({}))?.allowed === false) {
        await Rows.update(row.id, { searching_at: null });
        return Response.json(noCredits);
      }
      let patch;
      try {
        const crop = { url: body.crop_url };
        const lens = await lensPhoto(crop, crypto.randomUUID());
        const research = await researchWithProviders(service, crop, { title: row.label, suggested_price: row.price }, lens, !!row.research);
        patch = { research, searching_at: null };
      } catch (error) {
        patch = { error: String(error.message || 'Web search failed').slice(0, 300), searching_at: null };
      }
      return Response.json({ row: await Rows.update(row.id, patch) });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('photoSubItems failed', { message: error.message, status: error.status });
    return Response.json({ error: error.message }, { status: error.status || 500 });
  }
}