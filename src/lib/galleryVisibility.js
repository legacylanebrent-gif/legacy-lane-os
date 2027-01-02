/** Public-gallery choices. Keep in step with base44/shared/galleryVisibility.ts. */
/** A single item that was split out of a multi-item photo. */
export const isSplitSingle = photo => !!photo?.pipeline?.id?.startsWith('sub-');

export const hiddenFromGallery = photo => {
  const choice = photo?.pipeline?.jobs?.gallery;
  // Split single items are for pricing and description: private until the operator includes them.
  if (isSplitSingle(photo) && choice?.left_out !== false) return true;
  return !!(choice?.hidden || choice?.left_out);
};