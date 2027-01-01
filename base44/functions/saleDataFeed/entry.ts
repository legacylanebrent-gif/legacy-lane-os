/**
 * REST Pull Endpoint — Estate Sale Data Feed
 * 
 * Usage: POST /saleDataFeed
 * Body: { api_key: "their-key" }
 * 
 * Returns full sale details + all inventory items for the company.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveCredentialCompany } from '../../shared/legacyFeedScope.ts';
import { hiddenFromGallery } from '../../shared/galleryVisibility.ts';

Deno.serve(async (req) => {
  // Allow CORS so external websites can call this
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
  }

  const body = await req.json();
  const { api_key } = body;

  if (!api_key) {
    return Response.json({ error: 'api_key is required' }, { status: 400, headers: corsHeaders });
  }

  const base44 = createClientFromRequest(req);

  // Look up the API key
  const apiKeys = await base44.asServiceRole.entities.CompanyApiKey.filter({ api_key, is_active: true });

  if (apiKeys.length === 0) {
    return Response.json({ error: 'Invalid or inactive API key' }, { status: 401, headers: corsHeaders });
  }

  const apiKeyRecord = apiKeys[0];
  const operatorId = apiKeyRecord.operator_id;

  // Phase 3D.4 isolation repair (Parts 1/2/4): the feed is COMPANY-scoped, not
  // operator-scoped. An operator may own Sales across multiple Companies;
  // selecting by operator_id leaked cross-Company data. The authenticated
  // credential resolves ONE authoritative Company. Client-supplied fields
  // (including any company_id) are never read — credential ownership wins.
  const companyRes = await resolveCredentialCompany(base44, apiKeyRecord);
  if (!companyRes.ok) {
    console.error(`[saleDataFeed] company resolution denied (${companyRes.reason})`);
    return Response.json({ error: 'Feed is Company-scoped: no authoritative Company resolvable from this credential', reason: companyRes.reason }, { status: 403, headers: corsHeaders });
  }
  const companyId = companyRes.company_id;
  const companyName = companyRes.company_name;

  // Sales belonging to the authenticated Company ONLY — never operator-wide.
  const sales = await base44.asServiceRole.entities.EstateSale.filter({ company_id: companyId });

  // Fetch all inventory items for this Estate Sale Company Owner's sales
  const saleIds = sales.map(s => s.id);
  let items = [];
  for (const saleId of saleIds) {
    const saleItems = await base44.asServiceRole.entities.Item.filter({ estate_sale_id: saleId });
    items = items.concat(saleItems);
  }

  // Structure the response
  const feed = {
    generated_at: new Date().toISOString(),
    operator_id: operatorId,
    operator_name: apiKeyRecord.operator_name,
    company_id: companyId,
    company_name: companyName,
    sales: sales.map(sale => ({
      id: sale.id,
      company_id: companyId,
      title: sale.title,
      description: sale.description,
      status: sale.status,
      sale_type: sale.sale_type,
      sale_dates: sale.sale_dates || [],
      address: sale.property_address,
      location: sale.location,
      images: (sale.images || []).filter(img => !hiddenFromGallery(img)),
      categories: sale.categories || [],
      payment_methods: sale.payment_methods || [],
      special_notes: sale.special_notes,
      total_items: sale.total_items,
      estimated_value: sale.estimated_value,
      created_date: sale.created_date,
      updated_date: sale.updated_date,
      items: items
        .filter(item => item.estate_sale_id === sale.id)
        .map(item => ({
          id: item.id,
          title: item.title,
          description: item.description,
          price: item.price,
          original_price: item.original_price,
          category: item.category,
          subcategory: item.subcategory,
          condition: item.condition,
          status: item.status,
          images: item.images || [],
          quantity: item.quantity,
          sku: item.sku,
          tags: item.tags || [],
          fulfillment_options: item.fulfillment_options || [],
          created_date: item.created_date,
          updated_date: item.updated_date
        }))
    }))
  };

  return Response.json({ success: true, data: feed }, { status: 200, headers: corsHeaders });
});