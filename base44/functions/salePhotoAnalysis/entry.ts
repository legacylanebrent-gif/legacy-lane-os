import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { runPhotoAnalysis } from '../../shared/photoAnalysis.ts';
import { lensPhoto, shoppingPhoto } from '../../shared/photoProviders.ts';
import { runStep1 } from '../../shared/photoStep1.ts';
import { runStep2 } from '../../shared/photoStep2.ts';
import { runStep3 } from '../../shared/photoStep3.ts';

/**
 * The single canonical entry point for photo descriptions, identification and
 * suggested pricing. No other path writes photo name / description / AI price.
 */
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (!body.sale_id) return Response.json({ error: 'sale_id is required' }, { status: 400 });

    if (body.action === 'step1_commit' || body.action === 'step1_analyze') {
      return Response.json(await runStep1({ service: base44.asServiceRole, user, saleId: body.sale_id, body }));
    }

    if (body.action === 'step3_prices') {
      return Response.json(await runStep3({ service: base44.asServiceRole, user, saleId: body.sale_id }));
    }

    const credits = async () => (await base44.functions.invoke('checkGoogleLensCredits', { check_only: true })).data;
    const spendCredit = async () => (await base44.functions.invoke('checkGoogleLensCredits', { sale_id: body.sale_id })).data;

    if (body.action === 'step2_commit' || body.action === 'step2_analyze') {
      return Response.json(await runStep2({
        service: base44.asServiceRole, user, saleId: body.sale_id, body,
        credits, spendCredit, lens: photo => lensPhoto(photo, crypto.randomUUID()),
      }));
    }

    const result = await runPhotoAnalysis({
      service: base44.asServiceRole,
      user,
      saleId: body.sale_id,
      body,
      credits,
      spendCredit,
      lens: photo => lensPhoto(photo, crypto.randomUUID()),
      shopping: (photo, basic) => shoppingPhoto(photo, basic),
    });

    return Response.json(result);
  } catch (error) {
    console.error('salePhotoAnalysis failed', {
      message: error?.message,
      status: error?.status,
      stack: error?.stack,
    });
    return Response.json(
      { error: error?.message || 'Photo analysis failed' },
      { status: error?.status || 500, headers: error?.status === 429 ? { 'Retry-After': '30' } : {} },
    );
  }
}