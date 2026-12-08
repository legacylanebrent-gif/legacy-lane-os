import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { callPartnerApi } from '../../shared/houszuComms.ts';

// ─────────────────────────────────────────────────────────────
// houszuCommsMigration — admin-only preparation of the existing local
// communications for canonical migration.
//
// recount  local counts, for reconciliation
// plan     migration_plan (READ-ONLY, writes nothing) with a plan digest
// import   migration_import, refused unless the plan reports ready AND the
//          caller passes confirm: true
//
// Nothing here disables or deletes a local record: the local store stays the
// working system until canonical delivery is verified.
// ─────────────────────────────────────────────────────────────

async function buildPayload(base44) {
  const [msgPage, notifPage, linkPage] = await Promise.all([
    base44.asServiceRole.entities.Message.filter({}, { sort: 'created_date', limit: 500 }),
    base44.asServiceRole.entities.Notification.filter({}, { sort: 'created_date', limit: 500 }),
    base44.asServiceRole.entities.HouszuCommsUserLink.filter({ status: 'authorized' }, { limit: 500 }),
  ]);

  const messages = msgPage?.items || [];
  const notifications = notifPage?.items || [];
  const canonicalByUser = new Map((linkPage?.items || []).map((l) => [l.user_id, l.canonical_user_id]));

  const threads = new Map();
  for (const m of messages) {
    const key = m.conversation_id || ['dm', ...[m.sender_id, m.recipient_id].sort()].join(':');
    if (!threads.has(key)) threads.set(key, { local_id: key, participants: new Set(), messages: [] });
    const thread = threads.get(key);
    if (m.sender_id) thread.participants.add(m.sender_id);
    if (m.recipient_id) thread.participants.add(m.recipient_id);
    thread.messages.push({
      local_id: m.id,
      sender_local_user_id: m.sender_id,
      sender_canonical_user_id: canonicalByUser.get(m.sender_id) || null,
      body: m.message || '',
      source_timestamp: m.created_date,
      read_by: m.read && canonicalByUser.get(m.recipient_id) ? [canonicalByUser.get(m.recipient_id)] : [],
    });
  }

  const conversations = [...threads.values()].map((thread) => ({
    local_id: thread.local_id,
    // The gateway keys conversation quarantine on local_thread_id; send it
    // explicitly so a thread is never reported as missing its identifier.
    local_thread_id: thread.local_id,
    type: 'direct',
    participants: [...thread.participants].map((uid) => ({
      local_user_id: uid,
      canonical_user_id: canonicalByUser.get(uid) || null,
    })),
    messages: thread.messages,
  }));

  const notifRows = notifications.map((n) => ({
    local_id: n.id,
    recipient_local_user_id: n.user_id,
    recipient_canonical_user_id: canonicalByUser.get(n.user_id) || null,
    title: n.title || '',
    body: n.message || '',
    category: n.type || 'system',
    created_at: n.created_date,
    read: n.read === true,
  }));

  return { conversations, notifications: notifRows };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'recount');

    if (action === 'recount') {
      const [messages, notifications, unread, links] = await Promise.all([
        base44.asServiceRole.entities.Message.count({}),
        base44.asServiceRole.entities.Notification.count({}),
        base44.asServiceRole.entities.Notification.count({ read: false }),
        base44.asServiceRole.entities.HouszuCommsUserLink.count({ status: 'authorized' }),
      ]);
      return Response.json({ local: { messages, notifications, unread_notifications: unread }, authorized_links: links });
    }

    const payload = await buildPayload(base44);
    const plan = await callPartnerApi('migration_plan', payload);

    if (action === 'plan') {
      return Response.json({
        plan,
        submitted_summary: {
          conversations: payload.conversations.length,
          messages: payload.conversations.reduce((n, c) => n + c.messages.length, 0),
          notifications: payload.notifications.length,
        },
      });
    }

    if (action === 'import') {
      if (plan?.ready !== true) {
        return Response.json(
          { error: 'The migration plan is not ready: unresolved identities must be fixed first.', code: 'MIGRATION_NOT_READY', plan },
          { status: 409 }
        );
      }
      if (body.confirm !== true) {
        return Response.json({ error: 'confirm: true is required to write.', code: 'CONFIRMATION_REQUIRED', plan }, { status: 400 });
      }
      const result = await callPartnerApi('migration_import', { ...payload, confirm: true }, 60000);
      return Response.json({ plan, result });
    }

    return Response.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message, code: error.code || null }, { status: 500 });
  }
}