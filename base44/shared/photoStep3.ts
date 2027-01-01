/**
 * Step 3: post each photo's suggested price into its Price field, in one write.
 * Only empty prices are filled, so a price taken with "Use" or typed by the
 * operator always wins. No AI call and no search credit.
 */
import { jobOf, holdPhoto } from './photoAnalysis.ts';
import { mutateSalePhotos } from './photoStore.ts';
import { roundPrice } from './roundPrice.ts';

export async function runStep3({ service, user, saleId }) {
  let posted = [];
  await mutateSalePhotos(service, saleId, user, images => {
    posted = [];
    for (const photo of images) {
      if (holdPhoto(photo) || photo.price > 0) continue;
      const job = jobOf(photo);
      // The same suggestion the photo card shows.
      const suggested = job?.research?.suggested_price ?? job?.basic?.suggested_price;
      if (!(suggested > 0)) continue;
      photo.price = roundPrice(suggested);
      photo.pipeline.edit_revision = crypto.randomUUID();
      posted.push(structuredClone(photo));
    }
  });
  return { photos: posted };
}