import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** The code a shopper shows the cashier, who scans it to pull up this cart. */
export default function CartCheckoutCode({ userId, cart, onSave }) {
  const [src, setSrc] = useState('');

  // A changed cart must be saved again before the cashier scans it.
  useEffect(() => setSrc(''), [cart]);

  const show = async () => {
    if (await onSave()) setSrc(await QRCode.toDataURL(`cart:${userId}`, { width: 600, margin: 2 }));
  };

  if (!src) {
    return (
      <Button onClick={show} variant="outline" className="w-full gap-2 border-cyan-600 text-cyan-700">
        <QrCode className="w-4 h-4" /> Show Checkout QR Code
      </Button>
    );
  }
  return (
    <div className="text-center">
      <img src={src} alt="Your cart checkout QR code" className="w-full max-w-60 mx-auto rounded border border-slate-200" />
      <p className="text-sm text-slate-600">Show this to the cashier at checkout.</p>
    </div>
  );
}