import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { jobOf, viewStateOf } from '@/lib/photoAnalysisState';
import LaptopPrintTip from '@/components/inventory/LaptopPrintTip';

const BATCH = 25;
const keyOf = photo => photo.pipeline?.id || photo.url;

/** Gets every priced single item ready for a QR tag, then opens the tag sheet. */
export default function PrintQrTags({ saleId, photos, promoted, disabled, onCreated }) {
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const singles = photos.filter(p => !p.excluded_from_public
    && viewStateOf(p) !== 'blocked' && jobOf(p)?.classification !== 'group');
  const missing = singles.filter(p => !promoted[keyOf(p)] && p.price > 0).map(keyOf);
  const unpriced = singles.filter(p => !promoted[keyOf(p)] && !(p.price > 0)).length;
  const ready = singles.filter(p => promoted[keyOf(p)]).length;

  const total = ready + missing.length;

  const openSheet = pick => navigate(`/ItemLabels?saleId=${saleId}${pick ? '&pick=1' : ''}`);

  // Makes missing codes and refreshes titles and prices, then opens the tag sheet.
  const printTags = async pick => {
    setError('');
    let failed = false;
    try {
      const ids = singles.filter(p => promoted[keyOf(p)] || p.price > 0).map(keyOf);
      for (let i = 0; i < ids.length; i += BATCH) {
        setProgress(`${i} of ${ids.length} done`);
        const { data } = await base44.functions.invoke('createItemsFromPhotos', {
          sale_id: saleId, photo_ids: ids.slice(i, i + BATCH), tag_only: true,
        });
        if (data.failed_count) {
          failed = true;
          setError('Some tags could not be prepared. Tap the button to try them again.');
        }
      }
    } catch (e) {
      failed = true;
      setError(e.response?.data?.error?.message || e.response?.data?.error || e.message);
    }
    await onCreated();
    setProgress('');
    if (!failed) openSheet(pick);
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
      {progress ? (
        <p className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-cyan-800" role="status">
          <Loader2 className="w-4 h-4 animate-spin" /> Preparing tags — {progress}
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          {[
            { pick: false, label: `Print all tags (${total})` },
            { pick: true, label: 'Select tags to print' },
          ].map(({ pick, label }) => (
            <button
              key={label}
              type="button"
              onClick={() => printTags(pick)}
              disabled={disabled || !total}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-cyan-600 bg-white text-cyan-800 font-semibold text-sm hover:bg-cyan-50 disabled:border-slate-200 disabled:text-slate-400"
            >
              <QrCode className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      )}
      <p className="text-xs text-slate-600">
        Tags scan to the item's current price. Codes are added to your inventory, not listed on the marketplace.
        {unpriced > 0 ? ` ${unpriced} item${unpriced === 1 ? ' needs' : 's need'} a price first.` : ''}
      </p>
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      {error && ready > 0 && (
        <button type="button" onClick={() => openSheet(false)} className="w-full text-sm font-semibold text-cyan-800 underline">
          Print the {ready} tags that are ready
        </button>
      )}
      <LaptopPrintTip />
    </div>
  );
}