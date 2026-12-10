import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { translateHouszuLead, HOUSZU_LEAD_CONTRACT_VERSION } from '../../shared/houszuLeadIntake.ts';
import { authenticateSharedKey, markSharedKeyUsed, hasAnySharedKey } from '../../shared/sharedApiKeyAuth.ts';

// Canonical inbound lead intake from Houszu.
//
// POST /functions/houszuLeadIntake
// Headers: x-api-key: <HOUSZU_SHARED_API_KEY>   (x-houszu-shared-key also accepted)
// Body:    one lead object, or { "leads": [ ...leads ] }
//
// Every lead is translated into the EstateSalen Lead entity by the shared
// translator. houszu_lead_id is the idempotency key: the first delivery creates
// the lead, later deliveries refresh the contact / property / need fields of the
// SAME lead and never touch what EstateSalen owns (routing, conversion, score,
// operator notes).
//
// This is a webhook: it is reachable without a user session, so the shared key
// is the only thing standing in front of it and is checked before any work.

const MAX_LEADS_PER_REQUEST = 50;

const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

export default async function (req) {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'POST only' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const providedKey = req.headers.get('x-api-key') || req.headers.get('x-houszu-shared-key') || '';

    const base44 = createClientFromRequest(req);
    const service = base44.asServiceRole;

    // A key is accepted when it matches the environment secret this endpoint has
    // always used OR any active key added in the admin. Both stay valid at the
    // same time, so adding a key never cuts off the running integration.
    const auth = await authenticateSharedKey(service, providedKey, 'houszu_lead_intake');
    let authorized = auth.ok;

    // A platform admin signed in to this app may also post a lead by hand.
    if (!authorized) {
      const user = await base44.auth.me().catch(() => null);
      authorized = !!user && user.role === 'admin';
    }
    if (!authorized) {
      const configured = await hasAnySharedKey(service, 'houszu_lead_intake');
      return Response.json(
        { error: configured ? 'Unauthorized' : 'Lead intake is not configured.' },
        { status: configured ? 401 : 500 }
      );
    }
    await markSharedKeyUsed(service, auth.recordId);

    const incoming = Array.isArray(body) ? body : Array.isArray(body.leads) ? body.leads : [body];
    if (incoming.length === 0 || (incoming.length === 1 && !incoming[0])) {
      return Response.json({ error: 'No leads in payload.' }, { status: 400 });
    }
    if (incoming.length > MAX_LEADS_PER_REQUEST) {
      return Response.json({ error: `Send at most ${MAX_LEADS_PER_REQUEST} leads per request.` }, { status: 400 });
    }

    const skipped = [];
    const translated = [];
    const warnings = [];

    for (const raw of incoming) {
      const result = translateHouszuLead(raw);
      if (!result.ok) {
        skipped.push({ houszu_lead_id: raw?.houszu_lead_id || raw?.lead_id || null, reason: result.reason });
        continue;
      }
      translated.push(result);
      if (result.warnings.length > 0) {
        warnings.push({ houszu_lead_id: result.external_lead_id, warnings: result.warnings });
      }
    }

    let created = 0;
    let updated = 0;

    if (translated.length > 0) {
      const ids = translated.map((t) => t.external_lead_id);
      const existingPage = await service.entities.Lead.filter(
        { external_lead_id: { $in: ids } },
        { limit: MAX_LEADS_PER_REQUEST }
      );
      const existing = existingPage?.items || [];
      const byExternalId = new Map(existing.map((record) => [record.external_lead_id, record]));

      const toCreate = [];
      const toUpdate = [];

      for (const item of translated) {
        const match = byExternalId.get(item.external_lead_id);
        if (!match) {
          toCreate.push(item.lead);
          continue;
        }
        // Refresh only the fields Houszu owns; routing, conversion, score and
        // notes belong to EstateSalen and are left exactly as they are.
        const { external_lead_id, source, source_system, notes, lead_status, intake_received_at, ...refresh } = item.lead;
        toUpdate.push({ id: match.id, ...refresh });
      }

      if (toCreate.length > 0) {
        const records = await service.entities.Lead.bulkCreate(toCreate);
        created = (records || []).length;

        const admins = await service.entities.User.filter({ role: 'admin' });
        const notifications = (admins || []).map((admin) => ({
          user_id: admin.id,
          type: 'new_lead',
          title: 'New lead from Houszu',
          message: `${created} lead${created === 1 ? '' : 's'} arrived from Houszu and are waiting in the CRM.`,
          read: false,
          link_to_page: 'CRM',
          related_entity_type: 'Lead',
        }));
        if (notifications.length > 0) {
          await service.entities.Notification.bulkCreate(notifications);
        }
      }

      if (toUpdate.length > 0) {
        await service.entities.Lead.bulkUpdate(toUpdate);
        updated = toUpdate.length;
      }
    }

    return Response.json({
      ok: true,
      contract_version: HOUSZU_LEAD_CONTRACT_VERSION,
      received: incoming.length,
      created,
      updated,
      skipped,
      warnings,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}