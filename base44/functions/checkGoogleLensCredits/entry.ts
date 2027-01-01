import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { basicBalance, useBasic, logSearch, NO_BASIC_MESSAGE } from '../../shared/searchCredits.ts';

// Free tier default limit
const FREE_TIER_LIMIT = 50;

// The monthly Google Lens allowance belongs to the plan the person is on: the package's
// own monthly limit when it declares one, a high ceiling for tiers that include SERP,
// otherwise the free allowance.
async function resolvePlanLimit(base44, user) {
  if (!user?.selected_package) return FREE_TIER_LIMIT;
  try {
    const pkg = await base44.asServiceRole.entities.SubscriptionPackage.get(user.selected_package);
    const declared = pkg?.limits?.google_lens_searches ?? pkg?.limits?.serp_searches;
    if (declared != null && declared !== '') {
      const parsed = parseInt(declared, 10);
      return isNaN(parsed) ? 10000 : parsed;
    }
    if ((pkg?.allowed_features || []).includes('serpapi')) return 10000;
    return FREE_TIER_LIMIT;
  } catch {
    return FREE_TIER_LIMIT;
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const checkOnly = body.check_only === true;

    // Basic Search: the balance, or one credit for an AI photo action run in the browser.
    if (body.basic_balance) return Response.json(await basicBalance(base44.asServiceRole, user));
    if (body.basic_action) {
      const allowed = await useBasic(base44.asServiceRole, user, String(body.basic_action), body.sale_id);
      return Response.json({ allowed, reason: allowed ? '' : NO_BASIC_MESSAGE });
    }

    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    // Find credit account
    let accounts = await base44.asServiceRole.entities.OperatorAICreditAccount.filter({ operator_id: user.id });
    let account;

    if (accounts.length === 0) {
      // First time — create account and auto-determine limit from subscription
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

      // The plan decides the allowance: a package that declares a monthly Lens limit
      // wins even when it does not carry the serpapi feature key.
      const baseLimit = await resolvePlanLimit(base44, user);

      account = await base44.asServiceRole.entities.OperatorAICreditAccount.create({
        operator_id: user.id,
        google_lens_searches_limit: baseLimit,
        google_lens_searches_used: 0,
        google_lens_purchased_searches: 0,
        google_lens_purchased_used: 0,
        google_lens_period_start: periodStart,
        google_lens_period_end: periodEnd,
        subscription_tier: user.subscription_tier || 'starter',
      });
    } else {
      account = accounts[0];

      // Reset if period has changed
      const accountPeriodStart = account.google_lens_period_start;
      if (!accountPeriodStart || new Date(accountPeriodStart).getMonth() !== now.getMonth() || 
          new Date(accountPeriodStart).getFullYear() !== now.getFullYear()) {
        // New month — reset counters
        const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
        await base44.asServiceRole.entities.OperatorAICreditAccount.update(account.id, {
          google_lens_searches_used: 0,
          google_lens_purchased_used: 0,
          google_lens_period_start: periodStart,
          google_lens_period_end: periodEnd,
        });
        account = await base44.asServiceRole.entities.OperatorAICreditAccount.filter({ operator_id: user.id });
        account = account[0];
      }
    }

    // Keep the stored allowance in step with the plan, so an allowance edited on the
    // package reaches accounts created under the older numbers. A manual -1
    // (unlimited) grant is left untouched.
    const planLimit = await resolvePlanLimit(base44, user);
    if (planLimit > 0 && account.google_lens_searches_limit !== -1 && account.google_lens_searches_limit !== planLimit) {
      await base44.asServiceRole.entities.OperatorAICreditAccount.update(account.id, {
        google_lens_searches_limit: planLimit,
      });
      account.google_lens_searches_limit = planLimit;
    }

    const baseLimit = account.google_lens_searches_limit || 0;
    const baseUsed = account.google_lens_searches_used || 0;
    const purchased = account.google_lens_purchased_searches || 0;
    const purchasedUsed = account.google_lens_purchased_used || 0;

    const remainingPurchased = Math.max(0, purchased - purchasedUsed);
    const remainingBase = baseLimit === -1 ? Infinity : Math.max(0, baseLimit - baseUsed);
    const totalRemaining = remainingPurchased + remainingBase;

    if (totalRemaining <= 0) {
      return Response.json({
        allowed: false,
        reason: 'No Google Lens searches remaining. Purchase more credits to continue.',
        base_limit: baseLimit,
        base_used: baseUsed,
        purchased: purchased,
        purchased_used: purchasedUsed,
        remaining: 0,
      });
    }

    // If just checking (no consumption), return current state
    if (checkOnly) {
      return Response.json({
        allowed: true,
        base_limit: baseLimit,
        base_used: baseUsed,
        purchased: purchased,
        purchased_used: purchasedUsed,
        remaining: totalRemaining === Infinity ? 999999 : totalRemaining,
      });
    }

    // Consume from purchased first, then base
    const consumeFromPurchased = Math.min(1, remainingPurchased);
    const consumeFromBase = consumeFromPurchased > 0 ? 0 : Math.min(1, remainingBase);

    await base44.asServiceRole.entities.OperatorAICreditAccount.update(account.id, {
      google_lens_purchased_used: purchasedUsed + consumeFromPurchased,
      google_lens_searches_used: baseUsed + consumeFromBase,
    });

    await logSearch(base44.asServiceRole, user, 'deep', 'picture search', body.sale_id);

    // Refresh account
    const refreshed = await base44.asServiceRole.entities.OperatorAICreditAccount.filter({ operator_id: user.id });
    const updated = refreshed[0];

    return Response.json({
      allowed: true,
      base_limit: baseLimit,
      base_used: (updated.google_lens_searches_used || 0),
      purchased: purchased,
      purchased_used: (updated.google_lens_purchased_used || 0),
      remaining: Math.max(0,
        (purchased || 0) - (updated.google_lens_purchased_used || 0) +
        (baseLimit === -1 ? 999999 : Math.max(0, baseLimit - (updated.google_lens_searches_used || 0)))
      ),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});