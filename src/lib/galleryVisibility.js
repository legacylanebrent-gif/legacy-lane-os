/** Public-gallery choices. Keep in step with base44/shared/galleryVisibility.ts. */
export const hiddenFromGallery = photo => {
  const choice = photo?.pipeline?.jobs?.gallery;
  return !!(choice?.hidden || choice?.left_out);
};

/** A single item that was split out of a multi-item photo. */
export const isSplitSingle = photo => !!photo?.pipeline?.id?.startsWith('sub-');