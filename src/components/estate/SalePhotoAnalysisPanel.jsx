import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Loader2, RotateCcw, AlertTriangle, Wallet, Info, Search, PackageCheck } from 'lucide-react';
import PhotoAnalysisCard from '@/components/estate/PhotoAnalysisCard';
import PhotoRunDialog from '@/components/estate/PhotoRunDialog';
import Step1TimeEstimate from '@/components/estate/Step1TimeEstimate';
import BatchCompleteDialog from '@/components/estate/BatchCompleteDialog';
import Step1CompleteDialog from '@/components/estate/Step1CompleteDialog';
import Step2SearchBar from '@/components/estate/Step2SearchBar';
import Step3PostPrices from '@/components/estate/Step3PostPrices';
import Step2SplitPhotos from '@/components/estate/Step2SplitPhotos';
import Step5PriceList from '@/components/estate/Step5PriceList';
import Step6MarketList from '@/components/estate/Step6MarketList';
import SelectMarketplaceItems from '@/components/estate/SelectMarketplaceItems';
import useStep2Selection from '@/hooks/useStep2Selection';
import useStepFlow from '@/hooks/useStepFlow';
import PrintQrTags from '@/components/estate/PrintQrTags';
import StepGate from '@/components/estate/StepGate';
import StepFlowToggle from '@/components/estate/StepFlowToggle';
import UseAllSuggestions from '@/components/estate/UseAllSuggestions';
import SplitSinglesCollapse from '@/components/estate/SplitSinglesCollapse';
import { childrenOf } from '@/lib/saleLists';
import GalleryToggle from '@/components/estate/GalleryToggle';
import { isSplitSingle } from '@/lib/galleryVisibility';
import usePhotoCardTools from '@/hooks/usePhotoCardTools';
import PhotoSearchBox, { matchesPhotoSearch } from '@/components/estate/PhotoSearchBox';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';
import { viewStateOf } from '@/lib/photoAnalysisState';
import { base44 } from '@/api/base44Client';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'ready', label: 'Ready' },
  { key: 'needs_review', label: 'Needs Review' },
  { key: 'failed', label: 'Failed' },
];

export default function SalePhotoAnalysisPanel({ saleId, saleName, analysis, photos = [], onRemovePhoto, onStoredPhotos }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const tools = usePhotoCardTools({ saleId, analysis, onStoredPhotos });
  const { counts, credits, running, mode, progress, error } = analysis.state;
  const step2Running = running && mode === 'step2';
  const flow = useStepFlow(saleId, photos, tools.subItems);

  // When a Step 1 batch ends with photos left over, offer the next one.
  const [batchDone, setBatchDone] = useState(false);
  const step1RanRef = useRef(false);
  useEffect(() => {
    if (running) { step1RanRef.current = mode === 'step1'; setBatchDone(false); return; }
    if (step1RanRef.current) { step1RanRef.current = false; setBatchDone(!error); }
  }, [running]);

  const step2 = useStep2Selection(photos, analysis.startStep2);
  const beginStep2 = () => { setFilter('all'); step2.begin(); };
  const step2Ref = useRef(null);
  const goToStep2 = () => {
    setBatchDone(false);
    // Waits for the dialog to release the page before scrolling.
    setTimeout(() => step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
  };

  const states = useMemo(() => {
    const map = {};
    photos.forEach(photo => { map[photo.pipeline?.id || photo.url] = viewStateOf(photo); });
    return map;
  }, [photos]);

  const stateOf = photo => states[photo.pipeline?.id || photo.url] || 'pending';
  const visible = photos.filter(photo => {
    if (!matchesPhotoSearch(photo, search)) return false;
    if (filter === 'all') return true;
    const state = stateOf(photo);
    if (filter === 'failed') return state === 'failed';
    return state === filter;
  });

  // Single items split from a group photo are listed under it, not on their own.
  const childMap = new Map(photos.map(photo => [photo, childrenOf(photo, photos, tools.subItems)]));
  const nested = new Set([...childMap.values()].flat());
  const groups = photos
    .filter(photo => !nested.has(photo))
    .map(photo => ({ photo, singles: childMap.get(photo).filter(child => visible.includes(child)) }))
    .filter(group => group.singles.length || visible.includes(group.photo));
  // A search, filter or Step 3 selection opens the groups so nothing stays hidden.
  const openAll = !!search || filter !== 'all' || step2.picking;

  // The brand each photo carries, read from the shared brands list. One read per
  // sale, refreshed when a run or the operator changes a brand.
  const [brandByPhoto, setBrandByPhoto] = useState({});
  const ranRef = useRef(false);

  const loadBrands = async () => {
    if (!saleId) return;
    try {
      const page = await base44.entities.Brand.filter({ sale_ids: saleId }, { limit: 300 });
      const map = {};
      for (const brand of page.items || []) {
        for (const ref of brand.photo_refs || []) {
          if (ref.sale_id !== saleId) continue;
          map[ref.photo_id] = { brand_id: brand.id, name: brand.name || '', source: ref.source || null };
        }
      }
      setBrandByPhoto(map);
    } catch (error) {
      console.error('Could not load brands:', error.message);
    }
  };

  useEffect(() => { loadBrands(); }, [saleId]);

  useEffect(() => {
    if (running) { ranRef.current = true; return; }
    if (ranRef.current) { ranRef.current = false; loadBrands(); }
  }, [running]);

  const saveFieldsAndBrands = (photo, fields) => {
    const done = analysis.saveFields(photo, fields);
    if (done && typeof done.then === 'function') done.then(() => loadBrands());
    return done;
  };

  // Photos already turned into inventory items, so a photo can never create two.
  const [promoted, setPromoted] = useState({});
  const [selected, setSelected] = useState(() => new Set());
  const [creating, setCreating] = useState(false);
  const [createResult, setCreateResult] = useState(null);

  const keyOf = photo => photo.pipeline?.id || photo.url;

  const loadPromoted = async () => {
    if (!saleId) return;
    try {
      const page = await base44.entities.Item.filter(
        { estate_sale_id: saleId },
        { limit: 2000, fields: ['id', 'item_number', 'specs', 'title', 'price', 'original_price'] },
      );
      const map = {};
      (page.items || []).forEach(item => {
        const source = item.specs?.photo_source;
        if (source?.photo_id) {
          const { id, item_number, title, price, original_price } = item;
          map[source.photo_id] = { id, item_number, title, price, original_price };
        }
      });
      setPromoted(map);
    } catch (error) {
      console.error('Could not load promoted photos:', error.message);
    }
  };

  useEffect(() => { loadPromoted(); }, [saleId]);

  const eligible = photos.filter(photo => !promoted[keyOf(photo)] && !photo.excluded_from_public);
  const selectedKeys = eligible.filter(photo => selected.has(keyOf(photo))).map(keyOf);
  const allSelected = eligible.length > 0 && selectedKeys.length === eligible.length;

  const toggleSelect = (photo, on) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (on) next.add(keyOf(photo));
      else next.delete(keyOf(photo));
      return next;
    });
  };

  const createItems = async () => {
    if (!saleId || selectedKeys.length === 0) return;
    setCreating(true);
    setCreateResult(null);
    try {
      const response = await base44.functions.invoke('createItemsFromPhotos', {
        sale_id: saleId,
        photo_ids: selectedKeys,
      });
      const data = response.data || {};
      const parts = [`${data.created_count || 0} item${data.created_count === 1 ? '' : 's'} added to inventory`];
      if (data.skipped_count) parts.push(`${data.skipped_count} skipped`);
      if (data.failed_count) parts.push(`${data.failed_count} failed`);
      const unpriced = (data.created || []).filter(item => item.needs_price).length;
      if (unpriced) parts.push(`${unpriced} need a price`);
      setCreateResult({
        tone: data.failed_count ? 'warn' : 'ok',
        message: parts.join(' · '),
        details: [...(data.skipped || []), ...(data.failed || [])].slice(0, 4),
      });
      setSelected(new Set());
      await loadPromoted();
    } catch (error) {
      const raw = error?.response?.data?.error;
      const message = typeof raw === 'string' ? raw : raw?.message || error.message;
      setCreateResult({ tone: 'error', message: message || 'Could not create the items.', details: [] });
    } finally {
      setCreating(false);
    }
  };

  const removePhoto = async photo => {
    if (!saleId) return;
    if (!window.confirm('Remove this photo and its item from the sale?')) return;
    try {
      await base44.functions.invoke('saveSaleImageChanges', {
        sale_id: saleId,
        remove: [{ photo_id: photo.pipeline?.id, image_revision: photo.pipeline?.revision }],
      });
      onRemovePhoto?.(photo);
    } catch (error) {
      window.alert(error.response?.data?.error || error.message || 'Could not remove this photo.');
    }
  };

  const total = counts?.all ?? photos.length;
  const analyzed = counts ? Math.max(0, total - (counts.pending || 0) - (counts.blocked || 0)) : null;
  const awaiting = counts?.awaiting_credits || 0;
  const blocked = counts?.blocked || 0;
  const filters = blocked > 0 ? [...FILTERS, { key: 'blocked', label: 'On hold' }] : FILTERS;
  const remaining = credits?.remaining;
  const creditText = typeof remaining === 'number'
    ? (remaining >= 999999 ? 'Unlimited searches available' : `${remaining} search${remaining === 1 ? '' : 'es'} remaining this month`)
    : null;

  const renderCard = photo => (
    <div key={keyOf(photo)}>
    <PhotoAnalysisCard
      photo={photo}
      index={photos.indexOf(photo)}
      state={stateOf(photo)}
      busy={running}
      selected={selected.has(keyOf(photo))}
      canSelect={!promoted[keyOf(photo)] && !photo.excluded_from_public}
      inventoryItem={promoted[keyOf(photo)] || null}
      brand={brandByPhoto[keyOf(photo)] || null}
      step2Pick={step2.picking && step2.canPick(photo)
        ? { checked: step2.isPicked(photo.pipeline.id), onChange: on => step2.toggle(photo.pipeline.id, on) }
        : null}
      onSelect={on => toggleSelect(photo, on)}
      onRetry={analysis.retry}
      onReanalyze={analysis.reanalyze}
      onResearch={analysis.research}
      onClassify={analysis.classify}
      onRelease={analysis.releaseHold}
      onSaveFields={saveFieldsAndBrands}
      onDelete={removePhoto}
      tools={tools}
    />
    {isSplitSingle(photo) && <GalleryToggle saleId={saleId} photo={photo} onStoredPhotos={onStoredPhotos} />}
    </div>
  );

  return (
    <div className={step2.picking ? 'space-y-3 pb-32' : 'space-y-3'}>
      <PhotoRunDialog
        open={running && mode !== 'save'}
        mode={mode}
        progress={progress}
        analyzed={analyzed}
        total={total}
        pending={counts?.pending}
        // A cancelled run must not offer the "batch complete" next step.
        onCancel={() => { step1RanRef.current = false; analysis.stop(); }}
      />

      <BatchCompleteDialog
        open={batchDone && !running && counts?.pending > 0}
        pending={counts?.pending}
        onNext={() => { setBatchDone(false); analysis.start(); }}
        onClose={() => setBatchDone(false)}
      />

      <Step1CompleteDialog
        open={batchDone && !running && counts?.pending === 0}
        onContinue={goToStep2}
        onClose={() => setBatchDone(false)}
      />

      <BatchCompleteDialog
        open={step2.batchDone && !running && step2.selectedIds.length > 0}
        pending={step2.selectedIds.length}
        action="search"
        onNext={step2.search}
        onClose={step2.closeBatchDialog}
      />

      {step2.picking && (
        <Step2SearchBar
          count={step2.selectedIds.length}
          creditText={creditText}
          busy={running}
          error={error}
          onSearch={step2.search}
          onCancel={step2.cancel}
        />
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Analyze Sale Photos</h2>
          <p className="text-xs text-slate-600 mt-1">
            <span className="font-semibold">Step 1</span> writes titles and descriptions, and estimates a price for single items.{' '}
            <strong className="font-bold text-slate-900">Basic titles and descriptions may not pick up the actual brand, fine details or exact matches.</strong>
          </p>
          <Step1TimeEstimate pending={counts?.pending} className="mt-1.5" />
          <p className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200">
            <span className="font-semibold">Step 2</span> splits multi-item photos into single items.{' '}
            <span className="font-semibold">Step 3</span> (optional) searches the web for comparable asking prices, using one
            search credit per photo, as does Re-analyze. You can edit anything afterward.
          </p>
        </div>

        <div data-step-status={running && mode !== 'step2' && flow.status[1] === 'red' ? 'yellow' : flow.status[1]}>
        <button
          data-step-button
          type="button"
          onClick={analysis.start}
          disabled={running || !saleId || photos.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border font-semibold text-sm transition hover:brightness-95 disabled:cursor-not-allowed"
        >
          {running && mode !== 'step2' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {step2Running ? 'Step 1 is idle — Step 3 is running below'
            : running ? 'Analyzing photos…'
            : counts?.pending > 0 && analyzed > 0 ? `Analyze next ${Math.min(counts.pending, ANALYSIS_BATCH_SIZE)} photos`
            : counts?.pending > ANALYSIS_BATCH_SIZE ? `Analyze first ${ANALYSIS_BATCH_SIZE} photos`
            : counts && counts.ready + counts.needs_review + counts.awaiting_credits === total && total > 0 ? 'Re-check all photos' : 'Analyze Sale Photos'}
        </button>
        </div>

        <StepFlowToggle ignore={flow.ignore} onChange={flow.setIgnore} />

        <StepGate lock={flow.locks[2]} status={flow.status[2]}>
          <Step2SplitPhotos ref={step2Ref} photos={photos} subItems={tools.subItems} disabled={running || !saleId} />
        </StepGate>

        <StepGate
          lock={step2Running ? null : flow.locks[3]}
          status={(step2Running || step2.picking) && flow.status[3] === 'red' ? 'yellow' : flow.status[3]}
        >
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
          <button
            data-step-button
            type="button"
            onClick={beginStep2}
            disabled={running || !saleId || !step2.available}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-cyan-600 bg-white text-cyan-800 font-semibold text-sm hover:bg-cyan-50 disabled:border-slate-200 disabled:bg-white disabled:text-slate-400 transition-colors"
          >
            {step2Running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {step2Running
              ? (progress ? `Searching the web — ${progress.done} of ${progress.total} done` : 'Starting the web search…')
              : step2.picking ? 'Reset to all single items' : `Step 3 — choose photos for deep web price search (${step2.suggestedCount})`}
          </button>
          {!step2.picking && !step2Running && (
            <p className="text-xs text-slate-600">
              Optional. Searches the web by picture for similar items and their asking prices. Choose the photos first, then
              tap Search. Uses one search credit per photo.
            </p>
          )}
          {step2.picking && !step2Running && (
            <p className="text-xs font-semibold text-slate-900" role="status">
              All single items not yet searched are selected. Scroll down through your photos and select or deselect the ones
              that need a deeper title, description and price, then tap Search at the bottom of the screen.
            </p>
          )}
          {step2Running && progress?.total > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-cyan-600 transition-all duration-300"
                style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
            </div>
          )}
        </div>
        </StepGate>

        <UseAllSuggestions
          photos={photos}
          disabled={running || !saleId}
          describe={tools.subItems.describe}
          onSave={saveFieldsAndBrands}
        />

        <StepGate lock={flow.locks[4]} status={flow.status[4]}>
          <Step3PostPrices photos={photos} disabled={running || !saleId} onPost={analysis.postPrices} />
        </StepGate>

        <StepGate lock={flow.locks[5]} status={flow.status[5]}>
          <Step5PriceList saleName={saleName} photos={photos} subItems={tools.subItems} promoted={promoted} onGenerated={flow.markListGenerated} />
        </StepGate>

        <PrintQrTags saleId={saleId} photos={photos} promoted={promoted} disabled={running || !saleId} onCreated={loadPromoted} />

        <StepGate lock={flow.locks[6]}>
          <Step6MarketList saleId={saleId} photos={photos} subItems={tools.subItems} disabled={running} onPosted={loadPromoted} />
        </StepGate>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          {creditText && <span className="inline-flex items-center gap-1"><Wallet className="w-3 h-3" />{creditText}</span>}
          {counts && <span className="inline-flex items-center gap-1"><Info className="w-3 h-3" />{analyzed} of {total} analyzed</span>}
          {!saleId && <span className="text-amber-700">Save the sale first to analyze photos.</span>}
        </div>

        {awaiting > 0 && !running && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-2.5 space-y-1.5">
            <p className="text-[11px] text-indigo-800">
              {awaiting} photo{awaiting === 1 ? '' : 's'} finished the description but could not run the paid search because no search
              credits were left. Their descriptions are safe.
            </p>
            <button type="button" onClick={analysis.retryFailed}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-indigo-300 bg-white text-[11px] font-semibold text-indigo-800">
              <RotateCcw className="w-3 h-3" /> Resume research
            </button>
          </div>
        )}

        {(counts?.failed || 0) > 0 && !running && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <p className="text-[11px] text-amber-800">
                {counts.failed} photo{counts.failed === 1 ? '' : 's'} did not finish. A search that was interrupted while it was running
                is never repeated automatically, because the provider may already have charged for it.
              </p>
              <button type="button" onClick={analysis.retryFailed}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-300 bg-white text-[11px] font-semibold text-amber-800">
                <RotateCcw className="w-3 h-3" /> Retry
              </button>
            </div>
          </div>
        )}

        {blocked > 0 && !running && (
          <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2">
            {blocked} photo{blocked === 1 ? ' is' : 's are'} on hold because {blocked === 1 ? 'it is' : 'they are'} marked
            skip / do not scan. {blocked === 1 ? 'It is' : 'They are'} not analyzed and never searched. Open the
            <span className="font-semibold"> On hold </span> filter below to take one off hold and analyze it.
          </p>
        )}

        {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {filters.map(({ key, label }) => {
          const count = key === 'all' ? total : (counts?.[key] || 0);
          const active = filter === key;
          return (
            <button key={key} type="button" onClick={() => setFilter(key)}
              className={`rounded-lg border px-2 py-2 text-left transition-colors ${active ? 'border-cyan-600 bg-cyan-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
              <span className="block text-[11px] font-medium text-slate-500">{label}</span>
              <span className={`block text-lg font-bold ${key === 'needs_review' && count ? 'text-amber-600' : 'text-slate-800'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <PhotoSearchBox value={search} onChange={setSearch} shown={visible.length} total={photos.length} />

      {visible.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-6">
          {photos.length === 0 ? 'Add photos to this sale first.' : search ? 'No photos match your search.' : 'No photos in this filter.'}
        </p>
      ) : (
        <div className="space-y-2">
          {groups.map(({ photo, singles }) => (
            <div key={keyOf(photo)}>
              {renderCard(photo)}
              {singles.length > 0 && (
                <SplitSinglesCollapse count={singles.length} forceOpen={openAll}>
                  {singles.map(renderCard)}
                </SplitSinglesCollapse>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
        <label className="flex items-center gap-2 text-[12px] font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={eligible.length === 0 || creating}
            onChange={e => setSelected(e.target.checked ? new Set(eligible.map(keyOf)) : new Set())}
            className="h-4 w-4 accent-cyan-600 disabled:opacity-40"
          />
          Select all photos
          <span className="ml-auto text-[11px] font-normal text-slate-500">{selectedKeys.length} selected</span>
        </label>

        <SelectMarketplaceItems
          photos={eligible}
          selectedCount={selectedKeys.length}
          disabled={creating}
          onSelect={matches => setSelected(new Set(matches.map(keyOf)))}
        />

        <button
          type="button"
          onClick={createItems}
          disabled={creating || selectedKeys.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 transition-colors"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
          {creating ? 'Adding to inventory…' : `Create inventory items${selectedKeys.length ? ` (${selectedKeys.length})` : ''}`}
        </button>

        <p className="text-[11px] text-slate-500">
          Each selected photo becomes one inventory item with its title, description and Listing Price. A photo with no
          Listing Price is still created and flagged “Needs price”. Photos marked retained/KEEP are left out, photos already
          in inventory are skipped, and every new item gets a marketplace listing that goes live when the sale publishes.
        </p>

        {createResult && (
          <div className={`rounded-lg border p-2 text-[11px] ${
            createResult.tone === 'error' ? 'border-red-200 bg-red-50 text-red-700'
              : createResult.tone === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-green-200 bg-green-50 text-green-800'
          }`}>
            <p className="font-semibold">{createResult.message}</p>
            {createResult.details.length > 0 && (
              <ul className="mt-1 space-y-0.5">
                {createResult.details.map((row, i) => (
                  <li key={`${row.photo_id}-${i}`}>{row.title || 'Photo'}: {row.reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}