import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { callPartnerApi, SYSTEM_EVENT_TYPES } from '../../shared/houszuComms.ts';

// ─────────────────────────────────────────────────────────────
// houszuCommsSystemEvent — publishes an APPLICATION-GENERATED system notice
// to the canonical service.
//
// Two gates, both local, before anything is published:
//   1. the platform switch (HouszuCommsSettings.event_publishing_enabled) must
//      be on, so a half-verified mapping can never double-notify a person;
//   2. every recipient must actually hold the business relationship the event
//      claims. An active EstateSalen authorization is NOT relationship
//      eligibility: a follower notice only reaches people who follow that
//      company, and a sale-owner notice only the sale's owner.
// ─────────────────────────────────────────────────────────────

async function eligibleLocalUsers(base44, relationship, recipientIds, sourceEvidence) {
  if (relationship === 'company_follow') {
    let operatorId = sourceEvidence?.operator_id || '';
    if (!operatorId && sourceEvidence?.record_type === 'estate_sale' && sourceEvidence?.record_id) {
      const sale = await base44.asServiceRole.entities.EstateSale.get(sourceEvidence.record_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      operatorId = sale?.operator_id || '';
    }
    if (!operatorId) return { eligible: [], reason: 'source_evidence_has_no_owner' };

    const follows = await base44.asServiceRole.entities.CompanyFollow.filter(
      { operator_id: operatorId, consumer_user_id: { $in: recipientIds } },
      { limit: 500 }
    );
    const followers = new Set((follows?.items || []).map((f) => f.consumer_user_id));
    return { eligible: recipientIds.filter((id) => followers.has(id)), reason: null };
  }

  if (relationship === 'sale_owner') {
    let operatorId = sourceEvidence?.operator_id || '';
    if (!operatorId && sourceEvidence?.record_type === 'estate_sale' && sourceEvidence?.record_id) {
      const sale = await base44.asServiceRole.entities.EstateSale.get(sourceEvidence.record_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      operatorId = sale?.operator_id || '';
    }
    return { eligible: operatorId ? recipientIds.filter((id) => id === operatorId) : [], reason: operatorId ? null : 'source_evidence_has_no_owner' };
  }

  return { eligible: [], reason: 'unsupported_relationship' };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const eventType = String(body.event_type || '');
    const recipientIds = Array.isArray(body.recipient_user_ids) ? body.recipient_user_ids.filter(Boolean) : [];
    const relationship = String(body.relationship || '');
    const sourceEvidence = body.source_evidence || {};

    if (!SYSTEM_EVENT_TYPES.includes(eventType)) {
      return Response.json({ error: 'event_type is not an approved system event', code: 'UNKNOWN_EVENT', allowed: SYSTEM_EVENT_TYPES }, { status: 400 });
    }
    if (!recipientIds.length) return Response.json({ error: 'recipient_user_ids is required' }, { status: 400 });
    if (!sourceEvidence.record_type || !sourceEvidence.record_id) {
      return Response.json({ error: 'source_evidence { record_type, record_id } is required' }, { status: 400 });
    }
    if (!body.idempotency_key) return Response.json({ error: 'idempotency_key is required' }, { status: 400 });
    if (!body.title || !body.body) return Response.json({ error: 'title and body are required' }, { status: 400 });

    const settingsPage = await base44.asServiceRole.entities.HouszuCommsSettings.filter(
      { settings_key: 'default' },
      { limit: 1 }
    );
    const settings = settingsPage?.items?.[0] || null;
    if (!settings?.event_publishing_enabled) {
      return Response.json({
        published: false,
        reason: 'event_publishing_disabled',
        message: 'Canonical system notice publishing is switched off until delivery and eligibility are verified.',
      });
    }

    const { eligible, reason } = await eligibleLocalUsers(base44, relationship, recipientIds, sourceEvidence);
    if (!eligible.length) {
      return Response.json({
        published: false,
        reason: reason || 'no_eligible_recipients',
        ineligible: recipientIds,
        message: 'No recipient holds the business relationship this event claims, so nothing was published.',
      });
    }

    const linkPage = await base44.asServiceRole.entities.HouszuCommsUserLink.filter(
      { user_id: { $in: eligible }, status: 'authorized' },
      { limit: 500 }
    );
    const canonicalRecipients = (linkPage?.items || [])
      .map((l) => l.canonical_user_id)
      .filter(Boolean)
      .map((id) => ({ user_id: id }));

    if (!canonicalRecipients.length) {
      return Response.json({
        published: false,
        reason: 'no_authorized_canonical_recipients',
        eligible_local: eligible,
        ineligible: recipientIds.filter((id) => !eligible.includes(id)),
      });
    }

    const result = await callPartnerApi('system_events_publish', {
      event_type: eventType,
      recipients: canonicalRecipients,
      source_evidence: { record_type: sourceEvidence.record_type, record_id: sourceEvidence.record_id },
      idempotency_key: String(body.idempotency_key),
      title: String(body.title),
      body: String(body.body),
      ...(body.related_record ? { related_record: body.related_record } : {}),
      ...(body.destination ? { destination: body.destination } : {}),
    }, 20000);

    return Response.json({
      published: true,
      result,
      eligible_local: eligible,
      ineligible: recipientIds.filter((id) => !eligible.includes(id)),
    });
  } catch (error) {
    const status = error.status >= 400 && error.status < 600 ? error.status : 500;
    return Response.json({ error: error.message, code: error.code || null }, { status });
  }
}