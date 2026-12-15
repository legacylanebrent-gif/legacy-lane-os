import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Plus, ArrowLeft, Loader2, RefreshCw, ShieldAlert, FileText, FileSignature } from 'lucide-react';
import { asArray } from '@/components/saleops/saleDecisionModel';
import { analyzeAgreementReadiness } from '@/components/agreements/agreementModel';
import { nextProposalVersion } from '@/components/agreements/proposalModel';
import ContractBuilder from '@/components/agreements/ContractBuilder';
import ContractCard from '@/components/agreements/ContractCard';
import AgreementReadiness from '@/components/agreements/AgreementReadiness';
import AgreementBuilder from '@/components/agreements/AgreementBuilder';
import AgreementCard from '@/components/agreements/AgreementCard';
import ClientAssignCard from '@/components/agreements/ClientAssignCard';

// CONTRACT & AGREEMENT. The truth chain:
// CONSULTATION → PROJECTED ECONOMICS → STANDARD CONTRACT (snapshot) → SIGNATURE
// → ACCEPTED TERMS (on the deal) → AGREEMENT SNAPSHOT → ACTIVE SALE → LATER
// AUTHORIZED CHANGES (client decisions) → SETTLEMENT. A signed version is a
// historical snapshot, never live truth.
const list = (r) => (Array.isArray(r) ? r : (r?.items || []));

export default function ProposalAgreement() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState(null);
  const [showContractBuilder, setShowContractBuilder] = useState(false);
  const [editingContract, setEditingContract] = useState(null);
  const [showAgreementBuilder, setShowAgreementBuilder] = useState(false);
  const [skipBusy, setSkipBusy] = useState(null);

  const load = useCallback(async () => {
    const saleId = new URLSearchParams(window.location.search).get('saleId');
    if (!saleId) { navigate('/MySales'); return; }
    try {
      const sales = list(await base44.entities.EstateSale.filter({ id: saleId }));
      if (!sales.length) { navigate('/MySales'); return; }
      const sale = sales[0];
      const [dealsRes, scopeRes, authRes, proposalsRes, agreementsRes, decisionsRes, templatesRes, itemCountRes, skipsRes, standardRes, me] = await Promise.all([
        base44.entities.SaleConversionPipeline.filter({ estate_sale_id: sale.id }),
        base44.entities.SaleScope.filter({ sale_id: sale.id, status: 'ACTIVE' }),
        base44.entities.SaleAuthority.filter({ sale_id: sale.id }),
        base44.entities.SaleProposal.filter({ sale_id: sale.id }),
        base44.entities.SaleAgreement.filter({ sale_id: sale.id }),
        base44.entities.SaleClientDecision.filter({ sale_id: sale.id, status: 'open' }),
        base44.entities.BusinessDocument.filter({ operator_id: sale.operator_id, category: 'AGREEMENT', scope: 'business' }),
        base44.entities.Item.count({ estate_sale_id: sale.id }),
        base44.entities.SaleReadinessSkip.filter({ sale_id: sale.id }),
        base44.entities.OperatorContractSettings.filter({ operator_id: sale.operator_id }),
        base44.auth.me().catch(() => null),
      ]);
      setData({
        sale,
        deal: list(dealsRes)[0] || null,
        scope: list(scopeRes)[0] || null,
        authorities: list(authRes),
        proposals: list(proposalsRes).sort((a, b) => (b.version || 0) - (a.version || 0)),
        agreements: list(agreementsRes).sort((a, b) => (b.version || 0) - (a.version || 0)),
        openDecisions: list(decisionsRes),
        templates: list(templatesRes),
        itemCount: typeof itemCountRes === 'number' ? itemCountRes : list(itemCountRes).length,
        skips: list(skipsRes),
        standard: list(standardRes)[0] || null,
        me,
      });
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="p-8 animate-pulse"><div className="h-8 bg-slate-200 rounded w-1/4 mb-4" /><div className="h-64 bg-slate-200 rounded" /></div>;
  if (!data) return <div className="p-8 text-slate-500">Sale not found.</div>;

  const { sale, deal, scope, authorities, proposals, agreements, openDecisions, templates, itemCount, skips, standard, me } = data;
  const acceptedProposal = proposals.find(p => p.status === 'ACCEPTED');
  const readiness = analyzeAgreementReadiness({ sale, deal, scope, authorities, openDecisions, items: itemCount, proposals, agreements, skips });

  // Skipping is a recorded decision, never completion: the item keeps showing what
  // the records contain and can be un-skipped at any time.
  const skipArea = async (area, reason) => {
    setSkipBusy(area.id);
    try {
      await base44.entities.SaleReadinessSkip.create({
        sale_id: sale.id,
        operator_id: sale.operator_id,
        sale_team_ids: sale.sale_team || [],
        area_id: area.id,
        area_label: area.label,
        reason,
        skipped_by: me?.id || '',
        skipped_by_name: me?.full_name || '',
        skipped_at: new Date().toISOString(),
      });
      notify(`${area.label} skipped — recorded as skipped, not complete.`);
    } catch (e) {
      console.error(e);
      alert('Could not skip this item.');
    } finally { setSkipBusy(null); }
  };

  const unskipArea = async (area) => {
    const sk = (skips || []).find(s => s.area_id === area.id);
    if (!sk) return;
    setSkipBusy(area.id);
    try {
      await base44.entities.SaleReadinessSkip.delete(sk.id);
      notify(`${area.label} skip removed — back to what the records show.`);
    } catch (e) {
      console.error(e);
      alert('Could not undo the skip.');
    } finally { setSkipBusy(null); }
  };

  // Readiness links point back at this same page, so a plain route change would do
  // nothing: run the action in place — open the builder, or scroll to the section.
  const readinessAction = (area) => {
    if (area.link?.startsWith('/ProposalAgreement')) {
      if (area.id === 'contract' && proposals.length === 0) { setShowContractBuilder(true); return; }
      const target = area.id === 'agreement' ? 'agreement-section' : 'contract-section';
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (area.link) navigate(area.link);
  };

  // AUTHORITY HOLD — operational warning, never a legal conclusion.
  const activeAuth = authorities.filter(a => a.is_active);
  const primaryAuth = activeAuth.find(a => a.is_primary) || activeAuth[0];
  const authorityHold = !activeAuth.length
    ? 'No authorized decision-maker is recorded for this sale — AUTHORITY NEEDS REVIEW.'
    : primaryAuth?.verification_status !== 'VERIFIED'
      ? `AUTHORITY NEEDS REVIEW — ${primaryAuth?.full_name || 'the recorded decision-maker'} is classified ${primaryAuth?.verification_status || 'UNRESOLVED'} by the operator.`
      : null;

  const notify = (msg) => { setNotice(msg); load(); };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <Button variant="ghost" onClick={() => navigate('/MySales')} className="text-slate-600 hover:text-slate-900 -ml-2">
            <ArrowLeft className="w-4 h-4 mr-2" />Back to Sales
          </Button>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">{sale.title}</h1>
          <p className="text-xs text-slate-500">Contracts — the standard estate sale contract and your signed agreement. A signed version is a historical snapshot.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setLoading(true); load(); }}><RefreshCw className="w-3.5 h-3.5 mr-1" />Refresh</Button>
      </div>

      {notice && <div className="text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md p-2">{notice}</div>}

      {authorityHold && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-300 rounded-md p-3">
          <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800">{authorityHold}</p>
        </div>
      )}

      <ClientAssignCard sale={sale} deal={deal} authorities={authorities} user={me} onAssigned={notify} />

      {/* ── STANDARD CONTRACT ── */}
      <section id="contract-section" className="space-y-3 scroll-mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold flex items-center justify-center flex-shrink-0">2</span><FileText className="w-4 h-4 text-orange-500" />Standard Contract <span className="text-xs font-normal text-slate-400">versioned, by date</span></h2>
          <Button size="sm" className="bg-orange-600 hover:bg-orange-700" onClick={() => setShowContractBuilder(true)}><Plus className="w-3.5 h-3.5 mr-1" />{proposals.length ? 'New Version' : 'Start Contract'}</Button>
        </div>
        {proposals.length === 0 && (
          <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3">
            No contract on file yet — UNKNOWN, not "none needed". Start the contract: it opens with your standard contract from your profile, with client, property, sale dates, commission and deposit filled in from your records, and you can edit any wording.
          </p>
        )}
        {proposals.map(p => <ContractCard key={p.id} contract={p} deal={deal} onChanged={notify} onEdit={setEditingContract} />)}
      </section>

      <AgreementReadiness readiness={readiness} onSkip={skipArea} onUnskip={unskipArea} busyAreaId={skipBusy} onAction={readinessAction} />

      {/* ── AGREEMENT ── */}
      <section id="agreement-section" className="space-y-3 scroll-mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold flex items-center justify-center flex-shrink-0">3</span><FileSignature className="w-4 h-4 text-orange-500" />Estate Sale Contract <span className="text-xs font-normal text-slate-400">versioned agreement snapshots</span></h2>
          <div className="flex items-center gap-2">
            {!acceptedProposal && <Badge variant="outline" className="text-xs">Requires a signed contract</Badge>}
            <Button size="sm" disabled={!acceptedProposal || !templates.length} onClick={() => setShowAgreementBuilder(true)} title={!acceptedProposal ? 'Sign the standard contract first' : (!templates.length ? 'Store an AGREEMENT template in Business Documents first' : '')}>
              <Plus className="w-3.5 h-3.5 mr-1" />Build Contract
            </Button>
          </div>
        </div>
        {templates.length > 0 && (
          <div className="text-xs bg-slate-50 border border-slate-200 rounded-md p-2 flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-medium flex-shrink-0">Contract templates:</span>
            {templates.map(t => <Badge key={t.id} variant="outline" className="text-[11px] font-normal">{t.title} · v{t.version || 1}</Badge>)}
            <span className="text-slate-400">Sample wording is a starting point — have your attorney review before use.</span>
          </div>
        )}
        {readiness.counts.review > 0 && acceptedProposal && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">
            {readiness.counts.review} readiness item(s) still need review — you can still build, but resolve these before presenting the agreement.
          </p>
        )}
        {agreements.length === 0 && (
          <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3">
            No agreement on file yet. Once the standard contract is signed, build the agreement from your own approved template — the surrounding legal text is yours; EstateSalen populates the facts.
          </p>
        )}
        {agreements.map(a => (
          <AgreementCard key={a.id} agreement={a} allAgreements={agreements} onChanged={notify} onNewVersion={() => setShowAgreementBuilder(true)} />
        ))}
      </section>

      <p className="text-[11px] text-slate-400">
        Later changes never rewrite a finalized contract or an executed agreement: they flow through client decisions or an intentional new version. Settlement reads the structured deal terms — never a PDF.
      </p>

      <Dialog open={showContractBuilder} onOpenChange={setShowContractBuilder}>
        {showContractBuilder && (
          <ContractBuilder
            sale={sale} deal={deal} preparedBy={me?.full_name || ''}
            nextVersion={nextProposalVersion(proposals)}
            standard={standard}
            onDone={(msg) => { setShowContractBuilder(false); notify(msg); }}
            onClose={() => setShowContractBuilder(false)}
          />
        )}
      </Dialog>

      <Dialog open={!!editingContract} onOpenChange={(v) => { if (!v) setEditingContract(null); }}>
        {editingContract && (
          <ContractBuilder
            sale={sale} deal={deal} preparedBy={me?.full_name || ''}
            contract={editingContract}
            nextVersion={editingContract.version}
            standard={standard}
            onDone={(msg) => { setEditingContract(null); notify(msg); }}
            onClose={() => setEditingContract(null)}
          />
        )}
      </Dialog>

      <Dialog open={showAgreementBuilder} onOpenChange={setShowAgreementBuilder}>
        {showAgreementBuilder && (
          <AgreementBuilder
            sale={sale} deal={deal} scope={scope} acceptedProposal={acceptedProposal} templates={templates}
            nextVersion={(agreements.reduce((m, a) => Math.max(m, a.version || 0), 0)) + 1}
            onDone={(msg) => { setShowAgreementBuilder(false); notify(msg); }}
            onClose={() => setShowAgreementBuilder(false)}
          />
        )}
      </Dialog>
    </div>
  );
}