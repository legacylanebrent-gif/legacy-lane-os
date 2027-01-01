import React, { useState } from 'react';
import { pictureSearched } from '@/lib/photoAnalysisState';
import { Loader2, RotateCcw, RefreshCw, Check, ImageOff, Tag, ChevronDown, Search } from 'lucide-react';
import PhotoOperatorEditor from '@/components/estate/PhotoOperatorEditor';
import PhotoSerpMatches from '@/components/estate/PhotoSerpMatches';
import PhotoFocusCropDialog from '@/components/estate/PhotoFocusCropDialog';
import PhotoCardDetails from '@/components/estate/PhotoCardDetails';
import PhotoCardMore from '@/components/estate/PhotoCardMore';
import PhotoCardPrice from '@/components/estate/PhotoCardPrice';
import PhotoExtras from '@/components/estate/PhotoExtras';

const TONE = {
  ready: 'bg-green-50 border-green-200 text-green-700',
  needs_review: 'bg-amber-50 border-amber-200 text-amber-800',
  awaiting_credits: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  failed: 'bg-red-50 border-red-200 text-red-700',
  inflight: 'bg-cyan-50 border-cyan-200 text-cyan-700',
  blocked: 'bg-slate-100 border-slate-200 text-slate-500',
  pending: 'bg-slate-50 border-slate-200 text-slate-600',
  weak: 'bg-red-50 border-red-200 text-red-700',
};

const LABEL = {
  ready: 'Ready',
  needs_review: 'Needs review',
  awaiting_credits: 'Awaiting credits',
  failed: 'Failed',
  inflight: 'Working',
  blocked: 'On hold',
  pending: 'Not analyzed',
  weak: 'Weak match',
};

const PRIMARY = 'w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-cyan-300 bg-cyan-50 text-xs font-semibold text-cyan-800 disabled:opacity-50';

export default function PhotoAnalysisCard({ photo, index, state, busy, selected, canSelect = true, inventoryItem, brand, step2Pick, onSelect, onRetry, onReanalyze, onResearch, onClassify, onRelease, onSaveFields, onDelete, tools }) {
  const [open, setOpen] = useState(null);
  const [cropping, setCropping] = useState(false);
  const job = photo?.pipeline?.jobs?.analysis;
  const research = job?.research;
  // Web search result when there is one, otherwise the built-in AI estimate.
  const pricing = research?.suggested_price != null ? research : job?.basic;
  const compsAvg = research?.evidence?.avg_asking || photo?.ai_deep_search_price || 0;
  const listings = (research?.evidence?.matches || []).filter(m => m && (m.title || m.price)).length;
  const held = state === 'blocked';
  const working = state === 'inflight';
  // One status only: a weak search match is the most useful thing to say about a finished photo.
  const status = research?.match_strength === 'weak' && (state === 'ready' || state === 'needs_review')
    ? 'weak' : (LABEL[state] ? state : 'pending');

  // Adopt one saved search result's title and asking price, with a matching description.
  const useMatch = async match => {
    const fields = {};
    const title = String(match?.title || '').trim();
    const price = Number(match?.price);
    if (price > 0) fields.price = price;
    if (title) {
      fields.name = title;
      try {
        const found = await tools.subItems.describe(photo, title, !(price > 0));
        fields.description = found.description;
        if (found.price > 0) fields.price = found.price;
      } catch {
        return false;
      }
    }
    if (!Object.keys(fields).length) return false;
    return onSaveFields(photo, fields);
  };

  const singlesCreated = tools.subItems.rowsOf(photo).filter(row => row.single_photo_id).length;

  const tabs = [
    { key: 'details', label: 'Details' },
    listings > 0 && { key: 'listings', label: `Search Results (${listings})` },
    !working && { key: 'edit', label: 'Edit' },
    { key: 'more', label: 'More' },
  ].filter(Boolean);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {step2Pick && (
        <label className={`flex items-center gap-2 px-3 py-2.5 text-xs font-semibold border-b ${step2Pick.checked ? 'bg-cyan-50 border-cyan-200 text-cyan-800' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
          <input
            type="checkbox"
            checked={step2Pick.checked}
            disabled={busy}
            onChange={e => step2Pick.onChange(e.target.checked)}
            className="h-5 w-5 accent-cyan-600"
          />
          {pictureSearched(job)
            ? (step2Pick.checked ? 'Selected to search again (uses another credit)' : 'Already deep searched — tap only to search again')
            : (step2Pick.checked ? 'Selected for Step 3 search' : 'Tap to include in Step 3 search')}
        </label>
      )}
      <div className="flex gap-3 p-3">
        <div className="w-24 h-24 flex-shrink-0 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center">
          {photo?.url
            ? <img src={photo.url} alt={`Photo ${index + 1}`} className="w-full h-full object-cover" loading="lazy" />
            : <ImageOff className="w-5 h-5 text-slate-300" />}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-start gap-2">
            {!step2Pick && (
              <input
                type="checkbox"
                checked={!!selected}
                disabled={!canSelect}
                onChange={e => onSelect?.(e.target.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-cyan-600 disabled:opacity-40"
                aria-label={`Select photo ${index + 1} for inventory`}
              />
            )}
            <p className="text-sm font-semibold text-slate-800 leading-snug break-words">
              {photo?.name || <span className="text-slate-400 font-normal">Photo {index + 1} — no title yet</span>}
            </p>
          </div>

          <PhotoCardPrice price={photo?.price} pricing={pricing} compsAvg={compsAvg} />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold">
            <span className={`border rounded-full px-2 py-0.5 ${TONE[status]}`}>
              {working && <Loader2 className="w-3 h-3 inline animate-spin mr-1" />}
              {LABEL[status]}
            </span>
            {job?.classification && (
              <span className="border border-slate-200 rounded-full px-2 py-0.5 text-slate-600">
                {job.classification === 'single' ? 'Single item' : 'Multiple items'}
              </span>
            )}
            {singlesCreated > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-teal-700">
                <Check className="w-3 h-3" /> {singlesCreated} single item{singlesCreated === 1 ? '' : 's'} created
              </span>
            )}
            {pictureSearched(job) && (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-violet-700">
                <Search className="w-3 h-3" /> Deep searched
              </span>
            )}
            {inventoryItem && (
              <span className="inline-flex items-center gap-1 text-green-700">
                <Check className="w-3 h-3" /> In inventory{inventoryItem.item_number ? ` · #${inventoryItem.item_number}` : ''}
              </span>
            )}
            {brand?.name && (
              <span className="inline-flex items-center gap-1 text-cyan-800">
                <Tag className="w-3 h-3" /> {brand.name}
              </span>
            )}
          </div>
        </div>
      </div>

      {job?.classification === 'single' && !working && (
        <PhotoExtras photo={photo} gallery={tools.gallery} disabled={busy} />
      )}

      {(held || state === 'failed' || state === 'awaiting_credits' || state === 'pending') && (
        <div className="px-3 pb-3">
          {held ? (
            <button type="button" disabled={busy} onClick={() => onRelease(photo)} className={PRIMARY}>
              <RefreshCw className="w-3.5 h-3.5" /> Take off hold &amp; analyze
            </button>
          ) : state === 'pending' ? (
            <button type="button" disabled={busy} onClick={() => setCropping(true)} className={PRIMARY}>
              <RefreshCw className="w-3.5 h-3.5" /> Analyze
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => onRetry(photo)} className={PRIMARY}>
              <RotateCcw className="w-3.5 h-3.5" /> Resume
            </button>
          )}
        </div>
      )}

      <div className="flex border-t border-slate-100">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-expanded={open === key}
            onClick={() => setOpen(current => (current === key ? null : key))}
            className={`flex-1 inline-flex items-center justify-center gap-1 py-2.5 text-xs font-semibold ${open === key ? 'bg-cyan-50 text-cyan-800' : 'text-slate-600'}`}
          >
            {label}
            <ChevronDown className={`w-3 h-3 ${open === key ? 'rotate-180' : ''}`} />
          </button>
        ))}
      </div>

      {open && (
        <div className="border-t border-slate-100 p-3">
          {open === 'details' && <PhotoCardDetails photo={photo} job={job} pricing={pricing} />}
          {open === 'listings' && <PhotoSerpMatches research={research} photo={photo} busy={busy} onUse={working ? null : useMatch} />}
          {open === 'edit' && !working && (
            <PhotoOperatorEditor
              photo={photo}
              brand={brand}
              busy={busy}
              onSave={fields => onSaveFields(photo, fields)}
              onClose={() => setOpen(null)}
            />
          )}
          {open === 'more' && (
            <PhotoCardMore
              tools={tools}
              photo={photo}
              state={state}
              classification={job?.classification}
              hasSuggestion={!!pricing?.suggested_price}
              busy={busy}
              onCrop={() => setCropping(true)}
              onClassify={onClassify}
              onResearch={onResearch}
              onDelete={onDelete}
            />
          )}
        </div>
      )}

      <PhotoFocusCropDialog
        open={cropping}
        photo={photo}
        busy={busy}
        onClose={() => setCropping(false)}
        suggest={job?.classification === 'single' ? () => tools.subItems.suggestCrop(photo) : undefined}
        onConfirm={focus => { setCropping(false); onReanalyze(photo, focus); }}
      />
    </div>
  );
}