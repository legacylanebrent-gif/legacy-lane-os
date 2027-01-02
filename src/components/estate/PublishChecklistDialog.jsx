import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { publishChecklist } from '@/lib/publishChecklist';

/** Shown before publishing: what is done and what is open. It never blocks publishing. */
export default function PublishChecklistDialog({ open, onClose, saleId, formData, published, onGoToStep, onPublish }) {
  const [listed, setListed] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (!saleId) { setListed(0); return; }
    setListed(null);
    base44.functions.invoke('saleMarketList', { sale_id: saleId, action: 'list' })
      .then(({ data }) => setListed(data.choices.filter(c => c.choice === 'list').length))
      .catch(error => { console.error('Could not check the Marketplace list:', error.message); setListed(0); });
  }, [open, saleId]);

  const rows = publishChecklist(formData, listed);
  const openCount = rows.filter(row => !row.done).length;

  return (
    <Dialog open={open} onOpenChange={value => !value && onClose()}>
      <DialogContent className="w-[92vw] max-w-md max-h-[90dvh] overflow-y-auto rounded-lg p-4">
        <DialogHeader>
          <DialogTitle>Before you {published ? 'update' : 'publish'}</DialogTitle>
          <DialogDescription>
            {rows.length - openCount} of {rows.length} steps done.
            {openCount > 0 && ' You can publish now, or finish the open steps first.'}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {rows.map(row => (
            <li key={row.tab} className="flex items-start gap-2 rounded-lg border border-slate-200 p-2.5">
              {row.done
                ? <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" aria-label="Done" />
                : <Circle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-500" aria-label="Open" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{row.label}</p>
                <p className="text-xs text-slate-600">{row.detail}</p>
              </div>
              {!row.done && (
                <button type="button" onClick={() => onGoToStep(row.tab)} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 underline whitespace-nowrap">
                  Go to step <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>Not yet</Button>
          <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={onPublish}>
            {published ? 'Update now' : 'Publish now'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}