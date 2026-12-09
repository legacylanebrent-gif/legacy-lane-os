/**
 * Reward engine — the ONE server-side path that awards points.
 *
 * Every reward card on My Rewards must be earned by something the server can see:
 *   - verified actions: the server loads the qualifying record the caller points at,
 *     proves it belongs to the caller, and derives the points itself.
 *   - asserted actions (sharing, rating, following): inherently client-side, so they
 *     are frequency-gated and hard-capped per day so they can never be farmed.
 *   - derived actions (first check-in, 3/5 sales, early bird, weekend shopper,
 *     daily visit, streaks): awarded by the engine from the caller's own records,
 *     never from a value the browser sends.
 *
 * One reward per (user, action, reference) — ever. Frequency (once/daily/weekly)
 * is enforced here, in Eastern time, so the card state and the award agree.
 */

export const REWARD_TZ = 'America/New_York';

// Client-asserted actions (no server-verifiable record exists).
const ASSERTED_ACTIONS = new Set(['share_app', 'share_sale', 'social_follow', 'rate_app']);
const ASSERTED_DAILY_CAP = 5;

// Older call sites / older clients used different ids for the same action.
const ALIASES = {
  check_in: 'checkin_sale',
  qr_check_in: 'checkin_sale',
  purchase: 'document_purchase',
  purchase_reward: 'document_purchase',
  operator_referral_sent: 'refer_operator',
};

export function etDayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: REWARD_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

function etHour(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en-US', {
    timeZone: REWARD_TZ, hour: '2-digit', hourCycle: 'h23',
  }).format(date));
}

function etWeekday(date = new Date()) {
  return new Intl.DateTimeFormat('en-US', { timeZone: REWARD_TZ, weekday: 'short' }).format(date);
}

export function monthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

function isoWeekKey(dayKey: string) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

async function getRecord(base44: any, entity: string, id: any) {
  if (!id) return null;
  try {
    const rows = await base44.asServiceRole.entities[entity].filter({ id });
    return rows?.[0] || null;
  } catch {
    // A malformed id is simply "no such record" — never a server error.
    return null;
  }
}

function deny(reason) {
  return { ok: false, reason };
}

function allow(extra = {}) {
  return { ok: true, ...extra };
}

/* ─────────────────────────── Verification ─────────────────────────── */

const VERIFIERS: Record<string, (base44: any, userId: string, referenceId?: string) => Promise<any>> = {
  checkin_sale: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'CheckIn', referenceId);
    if (!rec) return deny('Check-in record not found');
    if (rec.created_by_id !== userId) return deny('That check-in is not yours');
    return allow({ record: rec });
  },

  save_sale: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'Connection', referenceId);
    if (!rec) return deny('Saved sale not found');
    if (rec.connected_user_id !== userId && rec.created_by_id !== userId) {
      return deny('That saved sale is not yours');
    }
    return allow({ record: rec });
  },

  create_wishlist: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'WantedItem', referenceId);
    if (!rec) return deny('Wanted item not found');
    if (rec.buyer_id !== userId && rec.created_by_id !== userId) {
      return deny('That wanted item is not yours');
    }
    return allow({ record: rec });
  },

  document_purchase: async (base44, userId, referenceId) => {
    let rec = await getRecord(base44, 'Income', referenceId);
    let amount = rec ? Math.abs(rec.amount || 0) : 0;
    if (!rec) {
      rec = await getRecord(base44, 'Transaction', referenceId);
      amount = rec ? Math.abs(rec.total ?? rec.price ?? 0) : 0;
    }
    if (!rec) return deny('Purchase record not found');
    if (rec.created_by_id !== userId) return deny('That purchase is not yours');
    return allow({ record: rec, amount });
  },

  spend_100: async (base44, userId, referenceId) => {
    const v = await VERIFIERS.document_purchase(base44, userId, referenceId);
    if (!v.ok) return v;
    if ((v.amount || 0) < 100) return deny('Purchase is under $100');
    return v;
  },

  spend_500: async (base44, userId, referenceId) => {
    const v = await VERIFIERS.document_purchase(base44, userId, referenceId);
    if (!v.ok) return v;
    if ((v.amount || 0) < 500) return deny('Purchase is under $500');
    return v;
  },

  write_review: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'Review', referenceId);
    if (!rec) return deny('Review not found');
    if (rec.reviewer_id !== userId && rec.created_by_id !== userId) {
      return deny('That review is not yours');
    }
    return allow({ record: rec });
  },

  upload_photo: async (base44, userId, referenceId) => {
    const checkIn = await getRecord(base44, 'CheckIn', referenceId);
    if (checkIn) {
      if (checkIn.created_by_id !== userId) return deny('That check-in is not yours');
      if (!checkIn.photo_url) return deny('This check-in has no photo');
      return allow({ record: checkIn });
    }
    // A Cool Finds photo story is the other place a member uploads photos.
    const story = await getRecord(base44, 'CoolFindStory', referenceId);
    if (!story) return deny('Uploaded photo not found');
    if (story.author_id !== userId && story.created_by_id !== userId) {
      return deny('That photo story is not yours');
    }
    if (!(story.photos?.length || story.featured_image_url)) return deny('That story has no photo');
    return allow({ record: story });
  },

  message_operator: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'Message', referenceId);
    if (!rec) return deny('Message not found');
    if (rec.sender_id !== userId) return deny('That message is not yours');
    return allow({ record: rec });
  },

  add_calendar: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'UserCalendarEntry', referenceId);
    if (!rec) return deny('Calendar entry not found');
    if (rec.user_id !== userId && rec.created_by_id !== userId) {
      return deny('That calendar entry is not yours');
    }
    return allow({ record: rec });
  },

  phone_verified: async (base44, userId) => {
    const user = await getRecord(base44, 'User', userId);
    if (!user) return deny('User not found');
    const phone = (user.phone || user.cell_phone || user.business_phone || '').trim();
    if (!phone) return deny('Add a phone number to your profile first');
    return allow({ record: user });
  },

  profile_complete: async (base44, userId) => {
    const user = await getRecord(base44, 'User', userId);
    if (!user) return deny('User not found');
    const hasName = !!((user.full_name || '').trim());
    const hasPhone = !!((user.phone || user.cell_phone || user.business_phone || '').trim());
    const hasLocation = !!(user.location?.lat && user.location?.lng)
      || !!((user.zip_code || user.address_zip || user.city || '').toString().trim());
    if (!hasName || !hasPhone || !hasLocation) {
      return deny('Add your name, phone and city to your profile first');
    }
    return allow({ record: user });
  },

  refer_user: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'Referral', referenceId);
    if (!rec) return deny('Referral not found');
    if (rec.referrer_id !== userId) return deny('That referral is not yours');
    return allow({ record: rec });
  },

  refer_operator: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'Referral', referenceId);
    if (!rec) return deny('Referral not found');
    if (rec.referrer_id !== userId) return deny('That referral is not yours');
    return allow({ record: rec });
  },

  newsletter_signup: async (base44, userId) => {
    const prefs = await base44.asServiceRole.entities.EmailPreferences.filter({ user_id: userId });
    if (!prefs?.length) return deny('Subscribe to email updates first');
    return allow({ record: prefs[0] });
  },

  community_helper: async (base44, userId, referenceId) => {
    const rec = await getRecord(base44, 'CoolFindComment', referenceId);
    if (!rec) return deny('Comment not found');
    if (rec.author_id !== userId && rec.created_by_id !== userId) {
      return deny('That comment is not yours');
    }
    return allow({ record: rec });
  },

  feedback_submit: async (base44, userId, referenceId) => {
    let rec = await getRecord(base44, 'PunchListItem', referenceId);
    if (!rec) {
      // The feedback form does not always hand back the record id — fall back to
      // the caller's own most recent submission, which is still proof they reported one.
      const rows = await base44.asServiceRole.entities.PunchListItem.filter(
        { requested_by_id: userId }, '-created_date', 1,
      );
      rec = rows?.[0] || null;
    }
    if (!rec) return deny('Submit feedback first');
    if (rec.requested_by_id !== userId && rec.created_by_id !== userId) {
      return deny('That feedback is not yours');
    }
    return allow({ record: rec });
  },
};

/* ─────────────────────────── Awarding ─────────────────────────── */

export async function awardReward(base44: any, { userId, actionId, referenceId = null, notes = '', dryRun = false }: any) {
  const actions = await base44.asServiceRole.entities.RewardAction.filter({
    action_id: actionId, is_active: true,
  });
  if (!actions?.length) {
    return { success: false, action_id: actionId, message: 'Reward is not available' };
  }
  const action = actions[0];
  const points = action.points || 0;
  if (points <= 0) {
    return { success: false, action_id: actionId, message: 'Reward has no points configured' };
  }

  const prior = await base44.asServiceRole.entities.UserReward.filter(
    { user_id: userId, action_id: actionId }, '-created_date', 400,
  );
  const today = etDayKey();
  const week = isoWeekKey(today);
  const frequency = action.frequency || 'unlimited';

  if (referenceId && prior.some((r) => r.reference_id === referenceId)) {
    return { success: false, action_id: actionId, message: 'Already rewarded for this event' };
  }
  if (frequency === 'once' && prior.length > 0) {
    return { success: false, action_id: actionId, message: 'This one-time reward is already earned' };
  }
  if (frequency === 'daily' && prior.some((r) => r.created_date && etDayKey(new Date(r.created_date)) === today)) {
    return { success: false, action_id: actionId, message: 'Already earned today' };
  }
  if (frequency === 'weekly' && prior.some((r) => r.created_date && isoWeekKey(etDayKey(new Date(r.created_date))) === week)) {
    return { success: false, action_id: actionId, message: 'Already earned this week' };
  }
  if (ASSERTED_ACTIONS.has(actionId)) {
    const todayCount = prior.filter((r) => r.created_date && etDayKey(new Date(r.created_date)) === today).length;
    if (todayCount >= ASSERTED_DAILY_CAP) {
      return { success: false, action_id: actionId, message: 'Daily limit reached for this reward' };
    }
  }

  const payload: any = {
    user_id: userId,
    action_id: actionId,
    action_name: action.action_name,
    points_earned: points,
    month: monthKey(),
    notes: notes || '',
  };
  if (referenceId) payload.reference_id = referenceId;

  if (!dryRun) {
    await base44.asServiceRole.entities.UserReward.create(payload);
  }

  return {
    success: true,
    action_id: actionId,
    action_name: action.action_name,
    points_earned: points,
    message: `+${points} points — ${action.action_name}`,
  };
}

async function awardStreaks(base44: any, userId: string, dryRun: boolean) {
  const visits = await base44.asServiceRole.entities.UserReward.filter(
    { user_id: userId, action_id: 'daily_visit' }, '-created_date', 400,
  );
  // A visit's day is its reference_id (the ET day key written at award time); older
  // rows without one fall back to their creation date.
  const days = new Set(
    visits
      .map((v) => (/^\d{4}-\d{2}-\d{2}$/.test(v.reference_id || '')
        ? v.reference_id
        : (v.created_date ? etDayKey(new Date(v.created_date)) : null)))
      .filter(Boolean),
  );
  days.add(etDayKey());

  let streak = 0;
  let cursor = new Date();
  while (days.has(etDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }

  const out: any[] = [];
  if (streak >= 7) {
    out.push(await awardReward(base44, {
      userId, actionId: 'monthly_streak_7', referenceId: 'streak_7',
      notes: `${streak}-day visit streak`, dryRun,
    }));
  }
  if (streak >= 30) {
    out.push(await awardReward(base44, {
      userId, actionId: 'monthly_streak_30', referenceId: 'streak_30',
      notes: `${streak}-day visit streak`, dryRun,
    }));
  }
  return out;
}

async function awardCheckInBonuses(base44: any, userId: string, checkIn: any, dryRun: boolean) {
  const out: any[] = [];
  const checkIns = await base44.asServiceRole.entities.CheckIn.filter(
    { created_by_id: userId }, '-created_date', 300,
  );

  // First check-in: this is the only one the user has ever made.
  if (checkIns.length <= 1) {
    out.push(await awardReward(base44, {
      userId, actionId: 'first_checkin', referenceId: checkIn.id,
      notes: 'First estate sale check-in', dryRun,
    }));
  }

  // 3 / 5 distinct sales attended this month.
  const month = monthKey();
  const distinctSales = new Set(
    checkIns
      .filter((c) => (c.created_date || '').slice(0, 7) === month && c.location_id)
      .map((c) => c.location_id),
  ).size;
  if (distinctSales >= 3) {
    out.push(await awardReward(base44, {
      userId, actionId: 'attend_3_sales', referenceId: `sales3_${month}`,
      notes: `${distinctSales} sales attended this month`, dryRun,
    }));
  }
  if (distinctSales >= 5) {
    out.push(await awardReward(base44, {
      userId, actionId: 'attend_5_sales', referenceId: `sales5_${month}`,
      notes: `${distinctSales} sales attended this month`, dryRun,
    }));
  }

  // Early bird: checked in before 10:00 AM Eastern.
  const when = checkIn.created_date ? new Date(checkIn.created_date) : new Date();
  if (etHour(when) < 10) {
    out.push(await awardReward(base44, {
      userId, actionId: 'early_bird', referenceId: checkIn.id,
      notes: 'Checked in before 10 AM', dryRun,
    }));
  }

  // Weekend shopper: checked in on Saturday or Sunday.
  const weekday = etWeekday(when);
  if (weekday === 'Sat' || weekday === 'Sun') {
    out.push(await awardReward(base44, {
      userId, actionId: 'weekend_shopper', referenceId: checkIn.id,
      notes: `${weekday} sale visit`, dryRun,
    }));
  }

  return out;
}

/**
 * Runs one reward action for a user. Returns the individual award results so the
 * UI can show exactly what was earned (base + any bonus tiers).
 */
export async function runRewardAction(base44: any, { userId, actionId, referenceId = null, notes = '', dryRun = false }: any) {
  const id = ALIASES[actionId] || actionId;
  if (!id) return { success: false, message: 'Missing action', awards: [] };

  const awards: any[] = [];

  if (id === 'daily_visit') {
    awards.push(await awardReward(base44, {
      userId, actionId: 'daily_visit', referenceId: etDayKey(), notes, dryRun,
    }));
    awards.push(...(await awardStreaks(base44, userId, dryRun)));
    return summarise(awards);
  }

  if (id === 'checkin_sale') {
    const v = await VERIFIERS.checkin_sale(base44, userId, referenceId);
    if (!v.ok) return { success: false, message: v.reason, awards: [] };
    awards.push(await awardReward(base44, {
      userId, actionId: 'checkin_sale', referenceId, notes, dryRun,
    }));
    awards.push(...(await awardCheckInBonuses(base44, userId, v.record, dryRun)));
    return summarise(awards);
  }

  if (id === 'document_purchase') {
    const v = await VERIFIERS.document_purchase(base44, userId, referenceId);
    if (!v.ok) return { success: false, message: v.reason, awards: [] };
    awards.push(await awardReward(base44, {
      userId, actionId: 'document_purchase', referenceId, notes, dryRun,
    }));
    if ((v.amount || 0) >= 100) {
      awards.push(await awardReward(base44, {
        userId, actionId: 'spend_100', referenceId, notes: 'Purchase of $100 or more', dryRun,
      }));
    }
    if ((v.amount || 0) >= 500) {
      awards.push(await awardReward(base44, {
        userId, actionId: 'spend_500', referenceId, notes: 'Purchase of $500 or more', dryRun,
      }));
    }
    return summarise(awards);
  }

  const verifier = VERIFIERS[id];
  if (verifier) {
    const v = await verifier(base44, userId, referenceId);
    if (!v.ok) return { success: false, message: v.reason, awards: [] };
  }

  awards.push(await awardReward(base44, { userId, actionId: id, referenceId, notes, dryRun }));
  return summarise(awards);
}

function summarise(awards: any[]) {
  const earned = awards.filter((a) => a?.success);
  const points = earned.reduce((sum, a) => sum + (a.points_earned || 0), 0);
  const message = earned.length
    ? earned.map((a) => a.message).join(' • ')
    : (awards[0]?.message || 'No points earned this time');
  return {
    success: earned.length > 0,
    points_earned: points,
    message,
    awards,
  };
}

/** Exposed for the test harness: verifier presence per action. */
export function hasVerifier(actionId: string) {
  return !!VERIFIERS[ALIASES[actionId] || actionId];
}

export function resolveActionId(actionId: string) {
  return ALIASES[actionId] || actionId;
}