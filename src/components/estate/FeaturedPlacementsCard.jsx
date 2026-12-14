import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pin } from 'lucide-react';

// A featured placement is a paid product, never a free switch. This card only starts
// the purchase; the placement is switched on by the verified-payment webhook and it
// ends with the sale weekend. Nothing here writes the placement flags itself.
const PLACEMENTS = [
  { placement: 'local', label: 'Local', price: '$19', badge: 'bg-emerald-100 text-emerald-700', border: 'border-amber-400 hover:bg-amber-50' },
  { placement: 'national', label: 'National', price: '$49', badge: 'bg-purple-100 text-purple-700', border: 'border-amber-600 hover:bg-amber-50' },
];

export default function FeaturedPlacementsCard({ saleId, saleStatus, nationalFeatured, localFeatured, onFeaturedChange }) {
  const [buying, setBuying] = useState(null);
  const awaiting = useRef(false);

  const isFinished = ['completed', 'archived'].includes(saleStatus);
  const active = { local: !!localFeatured, national: !!nationalFeatured };

  // The payment page opens in its own tab, so the flags are re-read as soon as the
  // operator comes back to this editor.
  useEffect(() => {
    const refreshAfterCheckout = async () => {
      if (!awaiting.current || !saleId) return;
      awaiting.current = false;
      const rows = await base44.entities.EstateSale.filter({ id: saleId });
      if (rows[0]) {
        onFeaturedChange?.({
          national_featured: !!rows[0].national_featured,
          local_featured: !!rows[0].local_featured,
        });
      }
    };
    window.addEventListener('focus', refreshAfterCheckout);
    return () => window.removeEventListener('focus', refreshAfterCheckout);
  }, [saleId, onFeaturedChange]);

  const buy = async (placement) => {
    setBuying(placement);
    // Opening the tab inside the click keeps the browser from blocking it.
    const payWindow = window.open('', '_blank');
    try {
      const res = await base44.functions.invoke('create-checkout', {
        product: 'featured_placement',
        sale_id: saleId,
        placement,
      });
      if (res.data?.redirectUrl) {
        awaiting.current = true;
        if (payWindow) {
          payWindow.opener = null;
          payWindow.location.href = res.data.redirectUrl;
        } else {
          window.location.href = res.data.redirectUrl;
        }
        return;
      }
      throw new Error(res.data?.error || 'Checkout did not return a payment page.');
    } catch (e) {
      if (payWindow && !payWindow.closed) payWindow.close();
      alert(e?.response?.data?.error || e?.message || 'Could not start the placement checkout.');
    } finally {
      setBuying(null);
    }
  };

  return (
    <div className="space-y-3 pt-4 border-t border-slate-200">
      <div>
        <h3 className="font-medium text-slate-900">Featured placements</h3>
        <p className="text-sm text-slate-600">
          National and local featured placement are separate paid products and are not included with a sale listing.
          A placement turns on only after its payment is confirmed, and it lasts for that sale weekend.
        </p>
      </div>

      {(nationalFeatured || localFeatured) && (
        <div className="flex flex-wrap gap-2">
          {nationalFeatured && <Badge className="bg-purple-100 text-purple-700">National featured ★</Badge>}
          {localFeatured && <Badge className="bg-emerald-100 text-emerald-700">Local featured ★</Badge>}
        </div>
      )}

      {!saleId ? (
        <p className="text-sm text-slate-500">Save the sale first, then you can add a featured placement.</p>
      ) : isFinished ? (
        <p className="text-sm text-slate-500">A finished sale can no longer be featured.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {PLACEMENTS.map(({ placement, label, price, badge, border }) =>
            active[placement] ? (
              <Button key={placement} variant="outline" size="sm" disabled className={`${badge} border`}>
                <Pin className="w-3 h-3 mr-1 flex-shrink-0" />{label} Featured ★
              </Button>
            ) : (
              <Button
                key={placement}
                variant="outline"
                size="sm"
                className={border}
                onClick={() => buy(placement)}
                disabled={buying !== null}
              >
                <Pin className="w-3 h-3 mr-1 flex-shrink-0" />
                {buying === placement ? 'Opening…' : `Feature ${label} · ${price}`}
              </Button>
            ),
          )}
        </div>
      )}
    </div>
  );
}