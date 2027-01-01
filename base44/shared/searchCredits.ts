/**
 * Basic Search credits: one per AI action on a sale photo (analysis, sorting, splitting,
 * description, AI price lookup). Deep Search (SerpAPI) keeps its own counter.
 */
export const BASIC_DEFAULT_LIMIT = 2000;
export const NO_BASIC_MESSAGE = 'No Basic Search credits are left this month.';

async function planLimit(service, user) {
  if (!user?.selected_package) return BASIC_DEFAULT_LIMIT;
  const pkg = await service.entities.SubscriptionPackage.get(user.selected_package).catch(() => null);
  const declared = parseInt(pkg?.limits?.basic_searches, 10);
  return Number.isNaN(declared) ? BASIC_DEFAULT_LIMIT : declared;
}

async function loadAccount(service, user) {
  const Accounts = service.entities.OperatorAICreditAccount;
  // Always the oldest record, so photos processed side by side count on the same one.
  const oldest = async () => (await Accounts.filter({ operator_id: user.id }, 'created_date', 1))[0];
  let account = await oldest();
  if (!account) {
    await Accounts.create({ operator_id: user.id });
    account = await oldest();
  }
  const month = new Date().toISOString().slice(0, 7);
  if (account.basic_period !== month) {
    account = await Accounts.update(account.id, { basic_period: month, basic_used: 0 });
  }
  return account;
}

export async function basicBalance(service, user) {
  const account = await loadAccount(service, user);
  const limit = await planLimit(service, user);
  const used = account.basic_used || 0;
  const purchased = account.basic_purchased || 0;
  const purchasedUsed = account.basic_purchased_used || 0;
  const remaining = Math.max(0, limit - used) + Math.max(0, purchased - purchasedUsed);
  return { accountId: account.id, limit, used, purchased, purchased_used: purchasedUsed, remaining };
}

/** One history line per search, so usage can be compared with the bills. */
export async function logSearch(service, user, tier, action, saleId) {
  await service.entities.OperatorAICreditLedger.create({
    operator_id: user.id,
    ai_mode: 'analyze',
    model_used: tier === 'deep' ? 'serpapi' : 'base44-ai',
    credits_charged: 1,
    credit_reason: `${tier === 'deep' ? 'Deep' : 'Basic'} Search: ${action}${saleId ? ` (sale ${saleId})` : ''}`,
  });
}

/** Takes one Basic credit (monthly first, then bought ones). False when none are left. */
export async function useBasic(service, user, action, saleId) {
  const balance = await basicBalance(service, user);
  if (balance.remaining <= 0) return false;
  const field = balance.used < balance.limit ? 'basic_used' : 'basic_purchased_used';
  await service.entities.OperatorAICreditAccount.updateMany({ id: balance.accountId }, { $inc: { [field]: 1 } });
  await logSearch(service, user, 'basic', action, saleId);
  return true;
}

export async function requireBasic(service, user, action, saleId) {
  if (await useBasic(service, user, action, saleId)) return;
  throw Object.assign(new Error(NO_BASIC_MESSAGE), { status: 403, definite_rejection: true });
}