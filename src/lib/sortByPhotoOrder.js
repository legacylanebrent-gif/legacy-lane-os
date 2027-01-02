/**
 * Puts items in the same order as the sale's photos, so tags come out in
 * walk-through order. Items that did not come from a photo go last.
 */
export default function sortByPhotoOrder(items, images = []) {
  const position = new Map();
  images.forEach((image, index) => {
    if (image.pipeline?.id) position.set(image.pipeline.id, index);
    if (image.url) position.set(image.url, index);
  });
  const indexOf = item => {
    const source = item.specs?.photo_source;
    return position.get(source?.photo_id) ?? position.get(source?.photo_url) ?? images.length;
  };
  return [...items].sort((a, b) => indexOf(a) - indexOf(b));
}