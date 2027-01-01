const KEYS = ['width', 'depth', 'height'];

/** e.g. `36" W x 18" D x 30" H`; empty when nothing was measured. */
export function dimensionText(d) {
  const mark = d?.unit === 'cm' ? ' cm' : '"';
  return KEYS.filter(k => d?.[k] > 0).map(k => `${d[k]}${mark} ${k[0].toUpperCase()}`).join(' x ');
}

/** The description with its single "Dimensions:" line replaced (or removed). */
export function withDimensions(description, dimensions) {
  const base = String(description || '').replace(/\n*Dimensions: .*$/m, '').trim();
  const text = dimensionText(dimensions);
  return text ? [base, `Dimensions: ${text}`].filter(Boolean).join('\n\n') : base;
}

/** Reads the numbers off a tape measure shown in the added photos. */
export async function readDimensions(service, urls) {
  const found = await service.integrations.Core.InvokeLLM({
    prompt: 'These are photos of one item for sale, such as a piece of furniture. Where a tape measure or ruler with numbers is held against the item, read the item\'s width (left to right), depth (front to back) and height from the markings. Only report a measurement you can actually read on the tape in a photo. Never estimate from the look of the item. Use 0 for anything not measured. Tape measures often show feet marks; give totals in inches unless the tape is metric.',
    file_urls: urls,
    response_json_schema: {
      type: 'object',
      properties: { width: { type: 'number' }, depth: { type: 'number' }, height: { type: 'number' }, unit: { type: 'string', enum: ['in', 'cm'] } },
      required: ['width', 'depth', 'height', 'unit'],
    },
  });
  const read = Object.fromEntries(KEYS.filter(k => found?.[k] > 0).map(k => [k, found[k]]));
  return Object.keys(read).length ? { ...read, unit: found.unit === 'cm' ? 'cm' : 'in' } : null;
}