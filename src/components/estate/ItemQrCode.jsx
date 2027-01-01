import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import printItemTag from '@/lib/printItemTag';

/** The item's QR code, identical to the one on its printed label. */
export default function ItemQrCode({ item }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/ItemDetail?itemId=${item.id}`, { width: 240, margin: 1 }).then(setSrc);
  }, [item.id]);

  if (!src) return null;
  return (
    <div className="flex items-center gap-3 px-3 pb-3">
      <img src={src} alt="Item QR code" className="w-20 h-20 flex-shrink-0 rounded border border-slate-200" />
      <div className="text-xs text-slate-600 space-y-1.5">
        <p>
          <span className="block font-semibold text-slate-800">Item QR code</span>
          Shoppers scan it to see details and add the item to their cart.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => printItemTag({ qr: src, title: item.title, price: item.original_price ?? item.price })}
        >
          <Printer className="w-4 h-4" /> Print This
        </Button>
      </div>
    </div>
  );
}