import { roundPrice } from './roundPrice.ts';

/** Web-searching AI price lookup for a chosen listing title that came without a price. */
export async function priceFromTitle(service, title, imageUrl) {
  const found = await service.integrations.Core.InvokeLLM({
    prompt: `Search the web for current asking and sold prices of this item: "${title}". The attached photo shows the actual item. Give one realistic estate sale price in USD (used, local, not retail). Ignore estatesales.net. If you find no prices for this item or a very close equivalent, return 0.`,
    add_context_from_internet: true,
    model: 'gemini_3_flash',
    file_urls: [imageUrl],
    response_json_schema: { type: 'object', properties: { price: { type: 'number' } }, required: ['price'] },
  });
  return found?.price > 0 ? roundPrice(Math.round(found.price)) : null;
}