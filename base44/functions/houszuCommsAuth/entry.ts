import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { buildAuthorizeUrl, exchangeAuthorizationCode, clearCachedSession } from '../../shared/houszuComms.ts';

// ─────────────────────────────────────────────────────────────
// houszuCommsAuth — the consumer authorization lifecycle.
//
// start      (signed in)  creates a single-use state bound to THIS user and
//                         returns the branded HouszuOS consent URL.
// callback   (public GET) validates the state, redeems the code server-side
//                         and links the canonical identity to the user who
//                         STARTED the flow — never to whoever opened the link.
// status     (signed in)  reports the local link state.
// disconnect (signed in)  clears the local link and cached assertion.
// ─────────────────────────────────────────────────────────────

// The exact callback destination registered for ESTATESALEN. Sent unchanged to
// the consent screen; the platform function host is used because a registered
// callback must not move with the app's custom domain.
const REDIRECT_URI = 'https://estatesalen.base44.app/functions/houszuCommsAuth';
const ATTEMPT_TTL_MS = 15 * 60 * 1000;

function appOrigin(req) {
  const header = req.headers.get('x-base44-app-url') || '';
  if (header) return header.replace(/\/+$/, '');
  return 'https://estatesalen.com';
}

function back(req, status, extra) {
  const params = new URLSearchParams({ status });
  Object.entries(extra || {}).forEach(([k, v]) => { if (v) params.set(k, String(v)); });
  return Response.redirect(appOrigin(req) + '/CommunicationsConnect?' + params.toString(), 302);
}

async function upsertLink(base44, userId, email, canonicalUserId, grant, scopes) {
  const now = new Date().toISOString();
  const page = await base44.asServiceRole.entities.HouszuCommsUserLink.filter(
    { user_id: userId },
    { sort: '-created_date', limit: 1 }
  );
  const existing = page?.items?.[0] || null;
  const record = {
    user_id: userId,
    user_email: email || '',
    canonical_user_id: canonicalUserId,
    status: 'authorized',
    scopes: Array.isArray(scopes) ? scopes : [],
    grant_id: grant || '',
    authorized_at: now,
    last_verified_at: now,
    last_error_code: '',
    last_error_message: '',
  };
  if (existing) await base44.asServiceRole.entities.HouszuCommsUserLink.update(existing.id, record);
  else await base44.asServiceRole.entities.HouszuCommsUserLink.create(record);
}

export default async function (req) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const denied = url.searchParams.get('error');

    // ── Return leg from the branded consent screen (public, state-bound) ──
    if (req.method === 'GET' && (code || state || denied)) {
      const base44 = createClientFromRequest(req);

      if (denied) return back(req, 'denied');
      if (!code || !state) return back(req, 'invalid_request');

      const page = await base44.asServiceRole.entities.HouszuCommsAuthAttempt.filter(
        { state },
        { sort: '-created_date', limit: 1 }
      );
      const attempt = page?.items?.[0] || null;
      if (!attempt) return back(req, 'invalid_state');

      if (attempt.status === 'consumed') return back(req, 'replayed');
      if (attempt.status !== 'pending') return back(req, 'invalid_state');
      if (Date.parse(attempt.expires_at) < Date.now()) {
        await base44.asServiceRole.entities.HouszuCommsAuthAttempt.update(attempt.id, { status: 'expired' });
        return back(req, 'expired');
      }

      // Claim the attempt before redeeming, so a second delivery of the same
      // callback can never redeem the code twice.
      await base44.asServiceRole.entities.HouszuCommsAuthAttempt.update(attempt.id, {
        status: 'consumed',
        consumed_at: new Date().toISOString(),
      });

      try {
        const exchanged = await exchangeAuthorizationCode(code, state, attempt.redirect_uri || REDIRECT_URI);
        const canonicalUserId = exchanged?.canonical_user_id;
        if (!canonicalUserId) throw new Error('The gateway did not return a canonical user id.');

        await upsertLink(
          base44,
          attempt.user_id,
          attempt.user_email,
          canonicalUserId,
          exchanged?.grant_id,
          exchanged?.scopes
        );
        clearCachedSession(canonicalUserId);
        return back(req, 'connected');
      } catch (err) {
        await base44.asServiceRole.entities.HouszuCommsAuthAttempt.update(attempt.id, {
          status: 'error',
          error_code: err.code || 'EXCHANGE_FAILED',
          error_message: err.message,
        });
        return back(req, 'failed', { code: err.code || 'EXCHANGE_FAILED' });
      }
    }

    // ── Signed-in actions ──
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'status');

    if (action === 'start') {
      const state = crypto.randomUUID();
      await base44.asServiceRole.entities.HouszuCommsAuthAttempt.create({
        state,
        user_id: user.id,
        user_email: user.email || '',
        redirect_uri: REDIRECT_URI,
        expires_at: new Date(Date.now() + ATTEMPT_TTL_MS).toISOString(),
        status: 'pending',
      });
      return Response.json({
        authorize_url: buildAuthorizeUrl(state, REDIRECT_URI),
        redirect_uri: REDIRECT_URI,
        expires_in_seconds: ATTEMPT_TTL_MS / 1000,
      });
    }

    const page = await base44.asServiceRole.entities.HouszuCommsUserLink.filter(
      { user_id: user.id },
      { sort: '-created_date', limit: 1 }
    );
    const link = page?.items?.[0] || null;

    // Host sign-out clears the delegated server session (the cached assertion)
    // without destroying the grant, so a later sign-in does not re-authorize.
    if (action === 'end_session') {
      if (link?.canonical_user_id) clearCachedSession(link.canonical_user_id);
      return Response.json({ ok: true, status: link?.status || 'consent_required' });
    }

    // Clears the delegated server session only. The grant itself stays intact,
    // so a normal sign-out does not force the person to authorize again.
    if (action === 'end_session') {
      if (link?.canonical_user_id) clearCachedSession(link.canonical_user_id);
      return Response.json({ connected: link?.status === 'authorized', session_cleared: true });
    }

    if (action === 'disconnect') {
      if (link) {
        clearCachedSession(link.canonical_user_id);
        await base44.asServiceRole.entities.HouszuCommsUserLink.update(link.id, {
          status: 'disconnected',
          canonical_user_id: '',
          last_error_code: '',
          last_error_message: '',
        });
      }
      return Response.json({ connected: false, status: 'disconnected' });
    }

    return Response.json({
      connected: link?.status === 'authorized',
      status: link?.status || 'consent_required',
      authorized_at: link?.authorized_at || null,
      last_verified_at: link?.last_verified_at || null,
      last_error_code: link?.last_error_code || null,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}