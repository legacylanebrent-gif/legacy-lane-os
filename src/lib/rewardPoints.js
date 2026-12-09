import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

/**
 * Awards points for one action.
 *
 * The client only names the action (and, for verified actions, the record it just
 * created). Points, ownership, frequency and bonus tiers are all decided by the
 * server, so this never mints points on its own.
 *
 * Fire-and-forget by default: a rewards hiccup must never break the action the
 * person was actually doing.
 */
export async function awardPoints(actionId, { referenceId = null, notes = '', silent = true } = {}) {
  try {
    const res = await base44.functions.invoke('completeRewardAction', {
      action_id: actionId,
      reference_id: referenceId || undefined,
      notes: notes || undefined,
    });
    const data = res?.data;
    if (!silent && data?.success) toast.success(data.message);
    return data || null;
  } catch (error) {
    console.error('Reward not recorded:', error);
    return null;
  }
}