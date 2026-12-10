import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { SHARED_KEY_PURPOSES } from '../../shared/sharedApiKeyAuth.ts';

// Admin management of the app's shared keys.
//
// Adding a key is purely additive: an existing key (and the environment secret
// the endpoint already uses) keeps working, so no live integration is ever cut
// off while a new key is being issued. Revoking only stops that one key.
//
// Actions: list | create | revoke | activate | delete

function generateKey() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `esk_${hex}`;
}

export default async function (req) {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'POST only' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const service = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list';

    if (action === 'list') {
      const page = await service.entities.SharedApiKey.filter({}, { sort: '-created_date', limit: 100 });
      return Response.json({
        ok: true,
        keys: page?.items || [],
        purposes: SHARED_KEY_PURPOSES,
      });
    }

    if (action === 'create') {
      const name = String(body.name || '').trim();
      const purpose = body.purpose || 'houszu_lead_intake';
      if (!name) return Response.json({ error: 'Give the key a name.' }, { status: 400 });
      if (!SHARED_KEY_PURPOSES.includes(purpose)) {
        return Response.json({ error: 'Unknown purpose.' }, { status: 400 });
      }

      const keyValue = generateKey();
      const record = await service.entities.SharedApiKey.create({
        name,
        purpose,
        key_value: keyValue,
        key_prefix: keyValue.slice(0, 12),
        status: 'active',
        notes: String(body.notes || '').trim(),
        created_by_name: user.full_name || user.email,
      });

      return Response.json({ ok: true, key: record });
    }

    const id = body.id;
    if (!id) return Response.json({ error: 'id is required.' }, { status: 400 });

    const record = await service.entities.SharedApiKey.get(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!record) return Response.json({ error: 'Key not found.' }, { status: 404 });

    if (action === 'revoke') {
      await service.entities.SharedApiKey.update(id, {
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by_name: user.full_name || user.email,
      });
      return Response.json({ ok: true });
    }

    if (action === 'activate') {
      await service.entities.SharedApiKey.update(id, {
        status: 'active',
        revoked_at: null,
        revoked_by_name: null,
      });
      return Response.json({ ok: true });
    }

    if (action === 'delete') {
      await service.entities.SharedApiKey.delete(id);
      return Response.json({ ok: true });
    }

    return Response.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}