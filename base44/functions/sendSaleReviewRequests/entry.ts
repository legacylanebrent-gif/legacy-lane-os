import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// After a sale is completed, ask the people who actually checked in to review the
// company. Two things gate every send: the operator's own approval
// (ReviewRequestSettings.enabled) and one request per sale (ReviewRequestSend), so
// a sale can never ask the same crowd twice and nobody is emailed without consent.
const APP_URL = 'https://estatesalen.com';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    // Workflow-invoked: the URL is public, so only an admin may run it.
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Authentication required' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Admin access required' }, { status: 403 });

    const { sale_id } = await req.json().catch(() => ({}));
    if (!sale_id) return Response.json({ error: 'sale_id required' }, { status: 400 });

    const sale = await base44.asServiceRole.entities.EstateSale.get(sale_id).catch(() => null);
    if (!sale) return Response.json({ error: 'Sale not found' }, { status: 404 });
    if (sale.status !== 'completed') return Response.json({ skipped: 'sale_not_completed' });

    const settings = await base44.asServiceRole.entities.ReviewRequestSettings.filter(
      { operator_id: sale.operator_id },
      '-updated_at',
      1,
    );
    if (!settings[0]?.enabled) return Response.json({ skipped: 'review_requests_off' });

    const already = await base44.asServiceRole.entities.ReviewRequestSend.filter({ sale_id }, '-sent_at', 200);
    if (already.length > 0) return Response.json({ skipped: 'already_sent', sent: already.length });

    // The company's public page is where the review form lives, so the link always
    // points at the operator's own page rather than at a listing that may not exist.
    const reviewUrl = `${APP_URL}/BusinessProfile?id=${encodeURIComponent(sale.operator_id)}#reviews`;

    const checkins = await base44.asServiceRole.entities.CheckIn.filter(
      { location_id: sale_id },
      '-created_date',
      500,
    );
    const excluded = new Set([sale.operator_id, ...(sale.sale_team || [])]);
    const attendeeIds = [
      ...new Set(checkins.map((c) => c.created_by_id).filter((id) => id && !excluded.has(id))),
    ];
    if (attendeeIds.length === 0) return Response.json({ skipped: 'no_attendees' });

    const operator = await base44.asServiceRole.entities.User.get(sale.operator_id).catch(() => null);
    const companyName = operator?.company_name || sale.operator_name || 'the estate sale company';

    let sent = 0;
    let withoutEmail = 0;
    for (const attendeeId of attendeeIds) {
      const attendee = await base44.asServiceRole.entities.User.get(attendeeId).catch(() => null);
      if (!attendee?.email) {
        withoutEmail += 1;
        continue;
      }

      const result = await base44.asServiceRole.integrations.Core.SendEmail({
        to: attendee.email,
        template_name: 'SaleReviewRequest',
        variables: {
          first_name: attendee.full_name?.split(' ')[0] || 'there',
          company_name: companyName,
          sale_title: sale.title,
          review_url: reviewUrl,
        },
      }).catch((error) => ({ success: false, reason: error.message }));

      if (result?.success === false) continue;

      await base44.asServiceRole.entities.ReviewRequestSend.create({
        operator_id: sale.operator_id,
        sale_id,
        sale_title: sale.title,
        recipient_user_id: attendeeId,
        recipient_email: attendee.email,
        sent_at: new Date().toISOString(),
      });
      sent += 1;
    }

    return Response.json({ sale_id, sent, without_email: withoutEmail, review_url: reviewUrl });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}