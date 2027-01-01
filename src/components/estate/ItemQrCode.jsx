import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/** The item's QR code, identical to the one on its printed label. */
export default function ItemQrCode({ itemId }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/ItemDetail?itemId=${itemId}`, { width: 240, margin: 1 }).then(setSrc);
  }, [itemId]);

  if (!src) return null;
  return (
    <div className="flex items-center gap-3 px-3 pb-3">
      <img src={src} alt="Item QR code" className="w-20 h-20 flex-shrink-0 rounded border border-slate-200" />
      <p className="text-xs text-slate-600">
        <span className="block font-semibold text-slate-800">Item QR code</span>
        Shoppers scan it to see details and add the item to their cart.
      </p>
    </div>
  );
}