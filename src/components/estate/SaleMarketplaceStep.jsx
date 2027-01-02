import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import Step6MarketList from '@/components/estate/Step6MarketList';
import StepGate from '@/components/estate/StepGate';
import StepFlowToggle from '@/components/estate/StepFlowToggle';
import PriceDisplayOption from '@/components/estate/PriceDisplayOption';
import usePhotoSubItems from '@/hooks/usePhotoSubItems';
import useStepFlow from '@/hooks/useStepFlow';

/** The sale editor's Marketplace step: the operator picks which items get listed. */
export default function SaleMarketplaceStep({ saleId, photos, disabled }) {
  const subItems = usePhotoSubItems(saleId);
  const flow = useStepFlow(saleId, photos, subItems);

  return (
    <Card>
      <CardContent className="pt-6 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Marketplace</h2>
          <p className="text-xs text-slate-600 mt-1">
            Only the items you add to this list go on the Marketplace when the sale is published.
          </p>
        </div>
        {saleId && <PriceDisplayOption saleId={saleId} />}
        {!saleId || !photos.length ? (
          <p className="text-slate-500 text-center py-8">{saleId ? 'No photos added yet' : 'Save the sale first.'}</p>
        ) : (
          <>
            <StepFlowToggle ignore={flow.ignore} onChange={flow.setIgnore} />
            <StepGate lock={flow.locks[6]}>
              <Step6MarketList saleId={saleId} photos={photos} subItems={subItems} disabled={disabled} />
            </StepGate>
          </>
        )}
      </CardContent>
    </Card>
  );
}