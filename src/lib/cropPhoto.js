import { base44 } from '@/api/base44Client';

const loadImage = url => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('The photo could not be loaded for cropping.'));
  image.src = url;
});

/** Cuts the box (fractions of the photo) out, uploads it and returns its address. */
export async function cropToUrl(photoUrl, box) {
  const image = await loadImage(photoUrl);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(box.w * image.naturalWidth));
  canvas.height = Math.max(1, Math.round(box.h * image.naturalHeight));
  canvas.getContext('2d').drawImage(
    image,
    Math.round(box.x * image.naturalWidth), Math.round(box.y * image.naturalHeight), canvas.width, canvas.height,
    0, 0, canvas.width, canvas.height,
  );
  const blob = await new Promise((resolve, reject) => canvas.toBlob(
    value => (value ? resolve(value) : reject(new Error('The cropped area could not be created.'))),
    'image/jpeg', 0.92,
  ));
  const { file_url } = await base44.integrations.Core.UploadPublicFile({
    file: new File([blob], 'focus-area.jpg', { type: 'image/jpeg' }),
  });
  return file_url;
}