import React, { useState } from 'react';
import { DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, Lock, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { buildProposalSnapshot } from './proposalModel';
import { standardContractText, standardContractLabel } from './contractTemplates';

// STANDARD CONTRACT BUILDER. Opens with the operator's standard estate sale
// contract already filled in from this sale's own records (client, property,
// dates, commission, deposit). The text is fully editable; typing keeps the
// operator's wording, and "Refill from records" re-merges on request.

export default function ContractBuilder({ sale, deal, preparedBy, nextVersion, contract, standard, onDone, onClose }) {
  // Editing an existing draft keeps its version number; a new contract gets the next one.
  const existing = contract?.snapshot || null;
  const version = contract?.version || nextVersion;
  const [saving, setSaving] = useState(null);
  const [deposit, setDeposit] = useState(existing?.deposit ?? '$0');
  const [commissionRate, setCommissionRate] = useState(existing?.compensation?.commission_rate ?? deal?.commission_rate ?? '');
  const [edited, setEdited] = useState(false);

  // Opens with the operator's own standard contract (chosen or uploaded in their
  // profile); with none saved it falls back to the built-in rendition.
  const build = (dep, rate) => standardContractText(standard, { sale, deal, preparedBy, deposit: dep, commissionRate: rate });

  const [body, setBody] = useState(() => existing?.contract_text
    || build(existing?.deposit ?? '$0', existing?.compensation?.commission_rate ?? deal?.commission_rate ?? ''));

  const refill = (dep, rate) => {
    setDeposit(dep);
    setCommissionRate(rate);
    setBody(build(dep, rate));
    setEdited(false);
  };

  const save = async (finalize) => {
    setSaving(finalize ? 'finalize' : 'draft');
    try {
      const snapshot = {
        ...buildProposalSnapshot({ sale, deal }),
        compensation: {
          commission_rate: commissionRate === '' ? null : Number(commissionRate),
          minimum_fee: deal?.minimum_fee ?? null,
        },
        deposit,
        contract_text: body,
      };
      const payload = {
        status: finalize ? 'FINALIZED' : 'DRAFT',
        snapshot,
        finalized_at: finalize ? new Date().toISOString() : null,
      };
      if (contract) {
        await base44.entities.SaleProposal.update(contract.id, payload);
      } else {
        await base44.entities.SaleProposal.create({
          operator_id: sale.operator_id,
          sale_id: sale.id,
          deal_id: deal?.id || '',
          company_id: sale.company_id || '',
          sale_team_ids: sale.sale_team || [],
          version,
          ...payload,
        });
      }
      onDone(finalize
        ? `Contract v${version} finalized — this version is now frozen for signature.`
        : `Contract v${version} saved as draft.`);
    } catch (e) {
      console.error(e);
      alert('Could not save the contract.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <DialogContent className="max-w-3xl max-h-[90dvh] flex flex-col gap-0 p-0">
      <DialogHeader className="flex-shrink-0 px-4 pt-4 pb-2 pr-10">
        <DialogTitle>Standard Estate Sale Contract — {contract ? `editing version ${version}` : `version ${version}`}</DialogTitle>
        <p className="text-xs text-slate-500">Filled in from this sale's records. Edit any wording before finalizing; blanks are facts still missing. Your wording, not legal advice.</p>
        {!contract && <p className="text-[11px] text-slate-500">Using: {standardContractLabel(standard)}</p>}
        <p className="text-[11px] text-amber-700">EstateSalen accepts zero liability for this contract. Have your attorney review it before it is signed.</p>
      </DialogHeader>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 px-4 pb-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Commission (%)</Label>
            <Input
              type="number" min="0" step="0.1" value={commissionRate}
              onChange={e => { const v = e.target.value; if (edited) { setCommissionRate(v); } else { refill(deposit, v); } }}
            />
          </div>
          <div>
            <Label className="text-xs">Deposit ($)</Label>
            <Input
              value={deposit}
              onChange={e => { const v = e.target.value; if (edited) { setDeposit(v); } else { refill(v, commissionRate); } }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <Label className="text-xs">Contract text</Label>
            {edited && (
              <Button size="sm" variant="ghost" className="h-6 text-[11px] text-slate-500" onClick={() => refill(deposit, commissionRate)}>
                <RefreshCw className="w-3 h-3 mr-1" />Refill from records
              </Button>
            )}
          </div>
          <Textarea
            rows={20}
            className="font-mono text-[11px] leading-relaxed"
            value={body}
            onChange={e => { setBody(e.target.value); setEdited(true); }}
          />
          <p className="text-[11px] text-slate-500 mt-1">Edits stay as you typed them. Refilling from records discards them.</p>
        </div>
      </div>

      <div className="flex-shrink-0 flex flex-wrap justify-end gap-2 border-t bg-background px-4 py-3">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant="outline" disabled={!!saving} onClick={() => save(false)}>
          {saving === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Draft
        </Button>
        <Button className="bg-orange-600 hover:bg-orange-700" disabled={!!saving} onClick={() => save(true)}>
          {saving === 'finalize' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Finalize v{version}
        </Button>
      </div>
    </DialogContent>
  );
}