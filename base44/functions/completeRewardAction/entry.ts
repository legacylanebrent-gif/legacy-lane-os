import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { runRewardAction } from '../../shared/rewardEngine.ts';

/**
 * The single endpoint the app uses to award points.
 *
 * The client only names the action and (for verified actions) the record it just
 * created. Points, ownership, frequency and every bonus tier are decided by the
 * reward engine on the server, so a browser can never mint points.
 */
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const actionId = body?.action_id;
    if (!actionId) return Response.json({ error: 'Missing action_id' }, { status: 400 });

    const result = await runRewardAction(base44, {
      userId: user.id,
      actionId,
      referenceId: body?.reference_id || null,
      notes: body?.notes || '',
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}