import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const query = (body.query || '').trim();
        const category = (body.category || '').trim();
        const categories = Array.isArray(body.categories) ? body.categories : [];

        if (!query) {
            return Response.json({ error: 'Tell us what you are hunting for' }, { status: 400 });
        }

        const prompt = `You help an estate sale shopper turn what they are hunting for into a short list of things to watch for at sales.

What they are hunting for: "${query}"
${category ? `Category they picked: "${category}".` : 'They did not pick a category, so choose the best one yourself.'}

Return exactly three groups, in this order:

1. key "specific" — 3 to 5 concrete items that match what they described: the exact item, plus other pieces by the same brand, maker or designer. These are the specific things they would love to find.
2. key "similar" — 3 to 5 items that are just like what they described but from OTHER brands or makers, so they have alternatives when the exact piece is not there.
3. key "category" — 5 to 8 general kinds of items in the wider category, so they can pick a whole area to watch instead of one exact item.

Rules:
- Every description is one short sentence, under 20 words.
- Never invent a brand or maker you are not sure of; leave brand empty when unknown.
- estimated_value_min and estimated_value_max are typical estate sale prices in US dollars, whole numbers.
- Also return inferred_category (one category name${categories.length ? `, preferring one from this list: ${categories.join(', ')}` : ''}) and suggested_related_categories (3 or 4 other categories worth a look).`;

        const result = await base44.integrations.Core.InvokeLLM({
            prompt,
            response_json_schema: {
                type: 'object',
                properties: {
                    inferred_category: { type: 'string' },
                    groups: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                key: { type: 'string', enum: ['specific', 'similar', 'category'] },
                                items: {
                                    type: 'array',
                                    items: {
                                        type: 'object',
                                        properties: {
                                            title: { type: 'string' },
                                            description: { type: 'string' },
                                            brand: { type: 'string' },
                                            subcategory: { type: 'string' },
                                            era: { type: 'string' },
                                            estimated_value_min: { type: 'number' },
                                            estimated_value_max: { type: 'number' }
                                        },
                                        required: ['title', 'description']
                                    }
                                }
                            },
                            required: ['key', 'items']
                        }
                    },
                    suggested_related_categories: {
                        type: 'array',
                        items: { type: 'string' }
                    }
                },
                required: ['groups']
            }
        });

        return Response.json(result);
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});