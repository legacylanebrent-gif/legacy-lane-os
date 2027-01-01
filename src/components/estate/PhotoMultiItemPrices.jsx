import React from 'react';
import { Check } from 'lucide-react';

/** Prices for the separate items in one photo. Tapping one saves it as the photo's price. */
export default function PhotoMultiItemPrices({ entry, price, busy, onUse }) {
  if (entry?.error) return <p className="text-xs text-red-600" role="alert">{entry.error}</p>;
  if (!entry?.result) return null;

  const { items = [], lot_price: lotPrice } = entry.result;
  const choices = [
    ...items.map(item => ({ label: item.label, value: item.estate_sale_price })),
    ...(lotPrice ? [{ label: 'Whole lot', value: lotPrice }] : []),
  ];

  return (
    <div className="flex flex-wrap gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2">
      {choices.map((choice, i) => (
        <button
          key={i}
          type="button"
          disabled={busy}
          onClick={() => onUse(choice.value)}
          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs disabled:opacity-50 ${price === choice.value ? 'border-green-500 bg-green-200 text-green-900' : 'border-teal-400 bg-white text-teal-800'}`}
        >
          {price === choice.value && <Check className="w-3 h-3" />}
          <span>{choice.label}</span>
          <span className="font-bold">${choice.value}</span>
        </button>
      ))}
    </div>
  );
}