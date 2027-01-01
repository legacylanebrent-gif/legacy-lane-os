import { base44 } from '@/api/base44Client';
import { createResizedImageDataUrl, createThumbnailDataUrl } from '@/utils/imageOptimizer';

const isHeic = file => {
  const ext = (file.name || '').split('.').pop().toLowerCase();
  return ext === 'heic' || ext === 'heif' || file.type === 'image/heic' || file.type === 'image/heif';
};

/** Resizes and uploads one sale photo with its thumbnail. */
export default async function uploadSalePhoto(file) {
  let resizedDataUrl, thumbDataUrl;
  try {
    [resizedDataUrl, thumbDataUrl] = await Promise.all([
      createResizedImageDataUrl(file, 800),
      createThumbnailDataUrl(file)
    ]);
  } catch (error) {
    // Only some browsers (Safari) can open HEIC to resize it; elsewhere it goes up as-is.
    if (!isHeic(file)) throw error;
    const result = await base44.integrations.Core.UploadFile({ file });
    return { url: result.file_url, thumbnail_url: result.file_url };
  }
  const [resizedBlob, thumbBlob] = await Promise.all([
    (await fetch(resizedDataUrl)).blob(),
    (await fetch(thumbDataUrl)).blob()
  ]);
  const jpegName = file.name.replace(/\.hei[cf]$/i, '.jpg');
  const resizedFile = new File([resizedBlob], jpegName, { type: 'image/jpeg' });
  const thumbFile = new File([thumbBlob], `thumb_${jpegName}`, { type: 'image/jpeg' });

  const [original, thumb] = await Promise.all([
    base44.integrations.Core.UploadFile({ file: resizedFile }),
    base44.integrations.Core.UploadFile({ file: thumbFile })
  ]);

  return { url: original.file_url, thumbnail_url: thumb.file_url };
}