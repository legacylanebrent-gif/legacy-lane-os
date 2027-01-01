const PROMPT = `You are an estate sale pricing expert. Look at this photo carefully. This image likely contains MULTIPLE different items (e.g., books on a shelf, mugs on a table, baking pans in a cabinet, tools, etc.).

Identify every distinct item or group of similar items you can see. For each, provide:
- A short label (e.g. "Set of 6 mugs", "Vintage cookbooks (lot of 12)", "Cast iron skillet")
- An estimated estate sale price (what a buyer would reasonably pay at an estate sale — not retail)
- Any notable features

Then suggest a single "Lot Price" if selling everything in the photo together.

Be practical and realistic for an estate sale context.`;

const SCHEMA = {
  type: 'object',
  properties: {
    scene_summary: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          estate_sale_price: { type: 'number' },
          notes: { type: 'string' },
        },
      },
    },
    lot_price: { type: 'number' },
    lot_price_rationale: { type: 'string' },
  },
};

export const multiItemRequest = url => ({ prompt: PROMPT, file_urls: [url], response_json_schema: SCHEMA });