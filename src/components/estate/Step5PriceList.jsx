import React, { useState } from 'react';
import { ListOrdered, Printer } from 'lucide-react';
import { priceListRows, keyOfPhoto } from '@/lib/saleLists';
import { printPriceList } from '@/lib/printPriceList';

/** A marked-down item's price wins; otherwise the price on the photo is current. */
const currentPrice = (photo, item) => (item?.original_price > item?.price ? item.price : photo.price);

export default function Step5PriceList({ saleName, photos, subItems, promoted, onGenerated }) {
  const [generated, setGenerated] = useState(false);
  const rows = generated
    ? priceListRows(photos, subItems).map(row => ({ ...row, price: currentPrice(row.photo, promoted[keyOfPhoto(row.photo)]) }))
    : [];

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
      <button
        data-step-button
        type="button"
        onClick={() => { setGenerated(true); onGenerated?.(); }}
        disabled={!photos.length || !subItems.loaded}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-cyan-600 bg-white text-cyan-800 font-semibold text-sm hover:bg-cyan-50 disabled:border-slate-200 disabled:text-slate-400"
      >
        <ListOrdered className="w-4 h-4" /> Step 5 — generate pricing list
      </button>
      {generated && (
        <>
          <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
            {rows.map(({ photo, number, indent, price }) => (
              <div key={keyOfPhoto(photo)} className={`flex items-center gap-2 p-1.5 text-xs ${indent ? 'pl-7' : ''}`}>
                <span className="w-8 flex-shrink-0 text-slate-500">{number}</span>
                <span className="min-w-0 flex-1 break-words text-slate-800">{photo.name || 'Untitled item'}</span>
                <span className="font-semibold text-slate-900">{price > 0 ? `$${price}` : '—'}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => printPriceList(rows, saleName)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-700"
          >
            <Printer className="w-4 h-4" /> Print pricing list ({rows.length})
          </button>
        </>
      )}
    </div>
  );
}