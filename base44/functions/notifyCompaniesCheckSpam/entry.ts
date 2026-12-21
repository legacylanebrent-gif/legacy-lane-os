import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// A customer message from a company profile is delivered by email, and those
// emails can land in spam. Every few days, remind the companies that received
// an inquiry recently to check their inbox and their spam folder.
const WINDOW_DAYS = 14;
const GAP_DAYS = 3;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString();
    const gapSince = new Date(Date.now() - GAP_DAYS * 86400000).toISOString();

    const logs = await base44.asServiceRole.entities.CompanyEmailLog.filter(
      { email_type: 'contact_inquiry', sent_at: { $gte: since } },
      '-sent_at',
      500,
    );

    const counts = {};
    for (const log of logs) {
      if (!log.operator_id) continue;
      counts[log.operator_id] = (counts[log.operator_id] || 0) + 1;
    }

    let notified = 0;
    for (const [userId, count] of Object.entries(counts)) {
      // One nudge per company per gap, so the reminder never stacks up.
      const recent = await base44.asServiceRole.entities.Notification.filter({
        user_id: userId,
        type: 'reminder',
        related_entity_type: 'ContactInquiry',
        created_date: { $gte: gapSince },
      });
      if (recent.length > 0) continue;

      await base44.asServiceRole.entities.Notification.create({
        user_id: userId,
        type: 'reminder',
        title: 'Check your email and spam folder',
        message: `You received ${count} customer ${count === 1 ? 'inquiry' : 'inquiries'} through your business profile in the last two weeks. If you have not replied yet, check your inbox and your spam or junk folder — the message may be waiting there.`,
        link_to_page: '/MyProfile',
        related_entity_type: 'ContactInquiry',
      });
      notified += 1;
    }

    return Response.json({ success: true, companies_checked: Object.keys(counts).length, notified });
  } catch (error) {
    console.error('notifyCompaniesCheckSpam error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});