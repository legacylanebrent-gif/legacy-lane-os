import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';
import { ANALYSIS_BATCH_SIZE } from '@/lib/analysisBatch';

export default function BatchCompleteDialog({ open, pending, action = 'analyze', onNext, onClose }) {
  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            Batch complete
          </DialogTitle>
          <DialogDescription className="text-xs">
            {pending} photo{pending === 1 ? '' : 's'} still to {action}.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={onNext} className="w-full bg-cyan-600 hover:bg-cyan-700 text-white">
          {action === 'search' ? 'Search' : 'Analyze'} next {Math.min(pending || 0, ANALYSIS_BATCH_SIZE)} photos
        </Button>
        <Button variant="outline" onClick={onClose} className="w-full">Not now</Button>
      </DialogContent>
    </Dialog>
  );
}