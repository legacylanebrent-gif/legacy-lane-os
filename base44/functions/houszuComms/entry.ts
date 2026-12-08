import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { callAsUser, USER_OPERATIONS } from '../../shared/houszuComms.ts';

// ─────────────────────────────────────────────────────────────
// houszuComms — the ONLY path from the EstateSalen browser to canonical
// communications.
//
// The browser names an operation and its own fields. It can never name an
// identity: the canonical user is read from this user's server-side link
// record, and the end-user assertion is minted here with the partner
// credential. A browser-supplied user_session, canonical_user_id or user_id
// is stripped before the call is forwarded.
// ─────────────────────────────────────────────────────────────

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operation = String(body.operation || '');
    if (!USER_OPERATIONS.includes(operation)) {
      return Response.json({ error: 'Unsupported operation', code: 'UNKNOWN_OPERATION' }, { status: 400 });
    }

    const page = await base44.asServiceRole.entities.HouszuCommsUserLink.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    );
    const link = page?.items?.[0] || null;

    if (!link || link.status !== 'authorized' || !link.canonical_user_id) {
      // Same envelope the UI already understands, so the surface shows a clear
      // "connect" message instead of an empty inbox.
      return Response.json({
        ok: false,
        connected: false,
        status: link?.status || 'consent_required',
        error: {
          code: 'NOT_CONNECTED',
          message: 'This account has not authorized EstateSale in HouszuOS yet. Use the connection page to authorize it.',
        },
      });
    }

    // Strip every identity field the browser could have supplied.
    const payload = { ...body };
    delete payload.operation;
    delete payload.user_session;
    delete payload.canonical_user_id;
    delete payload.user_id;
    delete payload.recipient_user_id;

    const data = await callAsUser(operation, payload, link.canonical_user_id, user.id);

    await base44.asServiceRole.entities.HouszuCommsUserLink.update(link.id, {
      last_verified_at: new Date().toISOString(),
      last_error_code: '',
      last_error_message: '',
    });

    return Response.json({ connected: true, data });
  } catch (error) {
    const status = error.status >= 400 && error.status < 600 ? error.status : 500;
    return Response.json(
      { error: error.message, code: error.code || null, retryable: error.retryable === true },
      { status }
    );
  }
}