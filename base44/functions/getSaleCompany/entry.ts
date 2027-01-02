import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Only business details that belong on a public sale page.
const PUBLIC_FIELDS = [
  'id', 'full_name', 'company_name', 'company_description', 'company_website', 'business_phone',
  'company_logo_url', 'company_logo', 'logo_dark', 'logo_light',
  'address_city', 'city', 'address_state', 'state',
];
const PUBLIC_STATUSES = ['upcoming', 'active', 'completed'];

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { sale_id } = await req.json();
    if (!sale_id) return Response.json({ error: 'sale_id is required' }, { status: 400 });

    const sale = await base44.asServiceRole.entities.EstateSale.get(sale_id);
    if (!sale?.operator_id) return Response.json({ company: null });

    // A draft sale's company is only for the people who can already open the draft.
    if (!PUBLIC_STATUSES.includes(sale.status)) {
      const user = await base44.auth.me().catch(() => null);
      const allowed = user && (user.role === 'admin' || user.id === sale.operator_id || sale.sale_team?.includes(user.id));
      if (!allowed) return Response.json({ company: null });
    }

    const owner = await base44.asServiceRole.entities.User.get(sale.operator_id);
    if (!owner) return Response.json({ company: null });

    const company = Object.fromEntries(PUBLIC_FIELDS.filter(key => owner[key]).map(key => [key, owner[key]]));
    return Response.json({ company });
  } catch (error) {
    console.error('getSaleCompany failed:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});