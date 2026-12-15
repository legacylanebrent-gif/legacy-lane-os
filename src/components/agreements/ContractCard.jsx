import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, FileDown, Eye, CheckCircle2, XCircle, Lock, Pencil } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { PROPOSAL_STATUS } from './proposalModel';
import { downloadContractPdf } from './contractPdf';

// One STANDARD CONTRACT version. Each finalized version keeps the exact wording
// that was signed on that date. Signing writes the accepted commission/minimum
// to the canonical deal — the structured truth settlement reads.

const money = (n) => (n == null || n === '' ? null : `$${Number(n).toLocaleString()}`);

export default function ContractCard({ contract, deal, onChanged, onEdit }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(null);
  const [signing, setSigning] = useState(false);
  const [signedBy, setSignedBy] = useState('');
  const [signSource, setSignSource] = useState('signed contract');
  const s = contract.snapshot || {};
  const cfg = PROPOSAL_STATUS[contract.status] || PROPOSAL_STATUS.DRAFT;

  const sign = async () => {
    if (!signedBy.trim()) { alert('Record who signed the contract.'); return; }
    setBusy('sign');
    try {
      const now = new Date().toISOString();
      await base44.entities.SaleProposal.update(contract.id, {
        status: 'ACCEPTED', accepted_at: now, accepted_by: signedBy.trim(), acceptance_source: signSource,
      });
      // A newer signature supersedes the previously signed version.
      const res = await base44.entities.SaleProposal.filter({ sale_id: contract.sale_id });
      for (const p of (Array.isArray(res) ? res : res.items || [])) {
        if (p.id !== contract.id && p.status === 'ACCEPTED') {
          await base44.entities.SaleProposal.update(p.id, { status: 'SUPERSEDED', superseded_by: contract.id, superseded_at: now });
        }
      }
      if (deal) {
        await base44.entities.SaleConversionPipeline.update(deal.id, {
          commercial_terms_accepted_at: now,
          commercial_terms_accepted_by: signedBy.trim(),
          commercial_terms_acceptance_source: signSource,
          accepted_proposal_id: contract.id,
          accepted_terms_snapshot: {
            commission_rate: s.compensation?.commission_rate ?? deal.commission_rate ?? null,
            minimum_fee: s.compensation?.minimum_fee ?? deal.minimum_fee ?? null,
            estimated_value_low: s.estimated_range?.low ?? null,
            estimated_value_high: s.estimated_range?.high ?? null,
            accepted_at: now,
          },
        });
      }
      onChanged(`Contract v${contract.version} signed — commission and minimum recorded on the deal.`);
    } catch (e) {
      console.error(e);
      alert('Could not record the signature.');
    } finally {
      setBusy(null);
      setSigning(false);
    }
  };

  const decline = async () => {
    setBusy('decline');
    try {
      await base44.entities.SaleProposal.update(contract.id, { status: 'DECLINED', declined_at: new Date().toISOString() });
      onChanged(`Contract v${contract.version} marked declined (history preserved).`);
    } catch (e) { alert('Could not record the decline.'); } finally { setBusy(null); }
  };

  const Row = ({ k, v }) => <div className="flex justify-between gap-3 text-sm py-0.5"><span className="text-slate-500 min-w-0">{k}</span><span className="text-slate-800 text-right min-w-0 break-words">{v || '—'}</span></div>;

  return (
    <Card className="border-slate-200">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">Contract v{contract.version}</span>
            <Badge variant="outline" className={cfg.tone}>{cfg.label}</Badge>
            {contract.finalized_at && <span className="text-xs text-slate-400">finalized {new Date(contract.finalized_at).toLocaleDateString()}</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {contract.status === 'DRAFT' && onEdit && (
              <Button size="sm" variant="outline" onClick={() => onEdit(contract)}><Pencil className="w-3.5 h-3.5 mr-1" />Edit</Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setShow(x => !x)}><Eye className="w-3.5 h-3.5 mr-1" />{show ? 'Hide' : 'Preview'}</Button>
            <Button size="sm" variant="outline" onClick={() => downloadContractPdf(contract)}><FileDown className="w-3.5 h-3.5 mr-1" />PDF</Button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-x-6">
          <Row k="Client" v={s.client?.name} />
          <Row k="Sale dates" v={(s.sale_dates || []).map(d => d?.date).filter(Boolean).join(', ')} />
          <Row k="Commission" v={s.compensation?.commission_rate != null ? `${s.compensation.commission_rate}%` : null} />
          <Row k="Minimum fee" v={money(s.compensation?.minimum_fee)} />
          <Row k="Deposit" v={s.deposit} />
          <Row k="Property" v={[s.property?.street, s.property?.city, s.property?.state].filter(Boolean).join(', ')} />
        </div>

        {contract.status === 'ACCEPTED' && contract.accepted_at && (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md p-2">
            Signed {new Date(contract.accepted_at).toLocaleDateString()}{contract.accepted_by ? ` by ${contract.accepted_by}` : ''}{contract.acceptance_source ? ` (${contract.acceptance_source})` : ''}. Commission and minimum are recorded on the deal — the structured truth settlement reads.
          </p>
        )}

        {show && (
          <div className="max-h-80 overflow-y-auto bg-slate-50 border border-slate-200 rounded-md p-3">
            <pre className="text-[11px] leading-relaxed whitespace-pre-wrap font-sans text-slate-800">{s.contract_text || 'No contract text on this version.'}</pre>
          </div>
        )}

        {contract.status === 'FINALIZED' && (
          signing ? (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="grid sm:grid-cols-2 gap-2">
                <div><Input placeholder="Signed by (name)" value={signedBy} onChange={e => setSignedBy(e.target.value)} /></div>
                <Select value={signSource} onValueChange={setSignSource}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="signed contract">Signed contract</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="in_person">In person</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="ghost" onClick={() => setSigning(false)}>Cancel</Button>
                <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={busy === 'sign'} onClick={sign}>
                  {busy === 'sign' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />} Record Signature
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => setSigning(true)}><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Client Signed</Button>
              <Button size="sm" variant="outline" disabled={busy === 'decline'} onClick={decline}><XCircle className="w-3.5 h-3.5 mr-1" />Declined</Button>
              <span className="text-[11px] text-slate-400 self-center">Signing records the commission and minimum on the deal.</span>
            </div>
          )
        )}

        {contract.status === 'DRAFT' && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5 border-t border-slate-100 pt-3"><Lock className="w-3.5 h-3.5" />Draft — edit it in the builder, then finalize to freeze this version.</p>
        )}
      </CardContent>
    </Card>
  );
}