import React, { useState } from 'react';
import QRCode from 'qrcode';
import { Printer, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { drawLabel, isPhone, labelFile, openPrintWindow, shareLabelFiles, writeLabelPages } from '@/lib/printItemTag';

const PER_SHARE = 20;

/**
 * Prints the selected items on 2" x 3-1/8" labels. Phones first build the label
 * images, then save them in groups: sharing only works straight after a tap.
 */
export default function PrintLabelsButton({ items, zones, includePrice }) {
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [sent, setSent] = useState(0);

  const build = async item => {
    const qr = await QRCode.toDataURL(`${window.location.origin}/ItemDetail?itemId=${item.id}`, { width: 680, margin: 1 });
    const zone = (zones || []).find(z => z.zone_id === item.zone_id)?.name;
    const number = item.item_number != null ? `#${String(item.item_number).padStart(4, '0')}` : '';
    return drawLabel({
      qr,
      title: item.title || 'Item',
      price: includePrice ? item.original_price ?? item.price : null,
      note: [number, zone, item.location_detail].filter(Boolean).join(' · ') || 'Scan for current price',
    });
  };

  const prepare = async () => {
    const w = isPhone() ? null : openPrintWindow();
    if (!isPhone() && !w) return;
    setBusy(true);
    const canvases = [];
    for (const item of items) canvases.push(await build(item));
    if (w) writeLabelPages(w, canvases);
    else setFiles(await Promise.all(canvases.map((c, i) => labelFile(c, `item-label-${i + 1}`))));
    setSent(0);
    setBusy(false);
  };

  const saveNext = async () => {
    await shareLabelFiles(files.slice(sent, sent + PER_SHARE));
    setSent(sent + PER_SHARE);
  };

  const waiting = files.length > sent;
  return (
    <Button onClick={waiting ? saveNext : prepare} disabled={busy || !items.length} className="bg-orange-600 hover:bg-orange-700">
      {busy ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Printer className="w-4 h-4 mr-1" />}
      {busy ? 'Preparing...' : waiting
        ? `Save label images ${sent + 1}–${Math.min(sent + PER_SHARE, files.length)} of ${files.length}`
        : `Print ${items.length} label(s)`}
    </Button>
  );
}