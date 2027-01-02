/**
 * The operator's public-gallery choices, separate from excluded_from_public (kept
 * merchandise). A hidden photo stays on the sale, price list and inventory.
 * Stored in pipeline.jobs.gallery, which the sale record keeps through every save:
 * hidden = the per-photo checkbox, left_out = the publish answer.
 * Keep in step with src/lib/galleryVisibility.js.
 */
export function hiddenFromGallery(photo: any) {
  const choice = photo?.pipeline?.jobs?.gallery;
  // Split single items are for pricing and description: private until the operator includes them.
  if (photo?.pipeline?.id?.startsWith('sub-') && choice?.left_out !== false) return true;
  return !!(choice?.hidden || choice?.left_out);
}

export function setGalleryChoice(photo: any, choice: any) {
  if (!choice) return;
  photo.pipeline.jobs = { ...photo.pipeline.jobs, gallery: { ...photo.pipeline.jobs?.gallery, ...choice } };
}

/** Resetting a photo's analysis must not put a removed picture back in public. */
export const galleryJobs = (photo: any) => (photo.pipeline?.jobs?.gallery ? { gallery: photo.pipeline.jobs.gallery } : {});