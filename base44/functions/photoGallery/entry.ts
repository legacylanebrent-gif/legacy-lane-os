import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizePhotoSale, locatePhoto, mutateSalePhotos, photoError } from '../../shared/photoStore.ts';
import { hiddenFromGallery } from '../../shared/galleryVisibility.ts';
import { readDimensions, withDimensions } from '../../shared/photoDimensions.ts';
import { useBasic, NO_BASIC_MESSAGE } from '../../shared/searchCredits.ts';

const PUBLIC_STATUSES = ['upcoming', 'active', 'completed'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    const service = base44.asServiceRole;
    const Galleries = service.entities.PhotoGallery;
    const body = await req.json().catch(() => ({}));
    const { sale_id: saleId, photo_id: photoId, action } = body;
    if (!saleId) throw photoError('sale_id required', 400);
    const sale = await service.entities.EstateSale.get(saleId);
    if (!sale) throw photoError('Sale not found', 404);

    if (action === 'list') {
      const team = user && (user.role === 'admin' || sale.operator_id === user.id || (sale.sale_team || []).includes(user.id));
      if (!team && !PUBLIC_STATUSES.includes(sale.status)) throw photoError('Forbidden', 403);
      const hidden = new Set((sale.images || []).filter(p => p.excluded_from_public || hiddenFromGallery(p)).map(p => p.pipeline?.id));
      const rows = await Galleries.filter({ sale_id: saleId }, 'created_date', 1000);
      return Response.json({ galleries: team ? rows : rows.filter(r => !hidden.has(r.photo_id)) });
    }

    authorizePhotoSale(sale, user);
    const photo = locatePhoto(sale.images || [], { photo_id: photoId });
    let [gallery] = await Galleries.filter({ sale_id: saleId, photo_id: photoId }, 'created_date', 1);
    let changes;
    let dimensions = null;
    let notice = '';

    if (action === 'add') {
      const added = (body.photos || []).filter(p => /^https:\/\//.test(p?.url))
        .map(p => ({ id: crypto.randomUUID(), url: p.url, thumbnail_url: p.thumbnail_url || p.url }));
      if (!added.length) throw photoError('No photos to add', 400);
      changes = { photos: [...(gallery?.photos || []), ...added] };
      if (await useBasic(service, user, 'Read dimensions', saleId)) {
        // A failed reading never loses the photos.
        dimensions = await readDimensions(service, added.map(p => p.url)).catch(() => {
          notice = 'Photos added, but the dimensions could not be read. You can type them in.';
          return null;
        });
      } else notice = `Photos added. ${NO_BASIC_MESSAGE} Dimensions were not read.`;
      if (dimensions) changes = { ...changes, ...dimensions };
    } else if (action === 'remove') {
      changes = { photos: (gallery?.photos || []).filter(p => p.id !== body.extra_id) };
    } else if (action === 'dimensions') {
      const number = value => (Number(value) > 0 ? Number(value) : 0);
      dimensions = { width: number(body.width), depth: number(body.depth), height: number(body.height), unit: body.unit === 'cm' ? 'cm' : 'in' };
      changes = dimensions;
    } else throw photoError('Unknown action', 400);

    gallery = gallery
      ? await Galleries.update(gallery.id, changes)
      : await Galleries.create({ sale_id: saleId, photo_id: photo.pipeline.id, ...changes });

    let images = null;
    if (dimensions) {
      const saved = await mutateSalePhotos(service, saleId, user, current => {
        const target = locatePhoto(current, { photo_id: photoId });
        // Keep the typed dimensions safe from a later re-analysis.
        if (target.description) {
          target.pipeline.operator_fields = [...new Set([...(target.pipeline.operator_fields || []), 'description'])];
        }
        target.description = withDimensions(target.description, gallery);
        target.pipeline.edit_revision = crypto.randomUUID();
      });
      images = saved.images;
    }
    return Response.json({ gallery, images, notice });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status || 500 });
  }
}