import React from 'react';
import { Search, RefreshCw, Check, ExternalLink, Trash2, Ban, Eraser, Brain, Loader2 } from 'lucide-react';
import PhotoMultiItemPrices from '@/components/estate/PhotoMultiItemPrices';

const BUTTON = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium disabled:opacity-50';

/** The less frequent actions for one photo. */
export default function PhotoCardMore({ photo, state, classification, hasSuggestion, busy, onCrop, onClassify, onResearch, onDelete, tools }) {
  const multi = tools.multiOf(photo);
  const working = state === 'inflight';
  const active = !working && state !== 'blocked';
  const lensUrl = photo?.url ? `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(photo.url)}` : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {busy && !working && (
        <p className="w-full text-xs text-slate-500">
          Analysis is running on another photo, so these buttons stay locked until it finishes.
        </p>
      )}
      {active && state !== 'pending' && (
        <button type="button" disabled={busy} onClick={onCrop} className={`${BUTTON} border-slate-300 bg-white text-slate-700`}>
          <RefreshCw className="w-3.5 h-3.5" /> Re-analyze
        </button>
      )}
      {active && classification === 'group' && (
        <button type="button" disabled={busy} onClick={() => onClassify(photo, 'single')} className={`${BUTTON} border-cyan-300 bg-cyan-50 text-cyan-800`}>
          <Search className="w-3.5 h-3.5" /> Single item — search
        </button>
      )}
      {active && classification === 'single' && (
        <button type="button" disabled={busy} onClick={() => onClassify(photo, 'group')} className={`${BUTTON} border-slate-300 bg-white text-slate-600`}>
          <Check className="w-3.5 h-3.5" /> Group — no search
        </button>
      )}
      {state === 'ready' && !hasSuggestion && classification === 'single' && (
        <button type="button" disabled={busy} onClick={() => onResearch(photo)} className={`${BUTTON} border-indigo-300 bg-indigo-50 text-indigo-800`}>
          <Search className="w-3.5 h-3.5" /> Search again
        </button>
      )}
      {!working && lensUrl && (
        <span className="inline-flex items-center gap-1">
          <a href={lensUrl} target="_blank" rel="noopener noreferrer" className={`${BUTTON} border-cyan-600 bg-cyan-50 text-cyan-800`}>
            <ExternalLink className="w-3.5 h-3.5" /> Google Lens
          </a>
          <span className="text-[11px] text-slate-500">(Chrome browser only)</span>
        </span>
      )}
      {active && (
        <button type="button" disabled={busy || multi?.loading} onClick={() => tools.priceItems(photo)} className={`${BUTTON} border-teal-500 bg-white text-teal-700`}>
          {multi?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />} AI Pricing Multi-Items
        </button>
      )}
      {active && (
        <button type="button" disabled={busy} onClick={() => tools.skip(photo)} className={`${BUTTON} border-slate-300 bg-white text-slate-600`}>
          <Ban className="w-3.5 h-3.5" /> Skip
        </button>
      )}
      {!working && (
        <button type="button" disabled={busy} onClick={() => tools.clear(photo)} className={`${BUTTON} border-slate-300 bg-white text-slate-600`}>
          <Eraser className="w-3.5 h-3.5" /> Clear
        </button>
      )}
      <div className="w-full empty:hidden">
        <PhotoMultiItemPrices entry={multi} price={photo?.price} busy={busy} onUse={value => tools.usePrice(photo, value)} />
      </div>
      {!working && (
        <button type="button" disabled={busy} onClick={() => onDelete(photo)} className={`${BUTTON} border-red-300 bg-white text-red-700`}>
          <Trash2 className="w-3.5 h-3.5" /> Delete
        </button>
      )}
    </div>
  );
}