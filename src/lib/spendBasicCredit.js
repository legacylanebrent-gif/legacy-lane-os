import { base44 } from '@/api/base44Client';

/** Takes one Basic Search credit before an AI photo action run in the browser. */
export async function spendBasicCredit(action, saleId) {
  const { data } = await base44.functions.invoke('checkGoogleLensCredits', { basic_action: action, sale_id: saleId });
  if (!data.allowed) throw new Error(data.reason);
}