import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

export default function Step1CompleteDialog({ open, onContinue, onClose }) {
  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      {/* Keeps focus from jumping back and undoing the scroll to Step 2. */}
      <DialogContent className="max-w-sm" onCloseAutoFocus={event => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            Step 1 complete
          </DialogTitle>
          <DialogDescription className="text-xs">
            Your titles, descriptions and prices are saved.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={onContinue} className="w-full bg-cyan-600 hover:bg-cyan-700 text-white">
          Save &amp; go to Step 2
        </Button>
      </DialogContent>
    </Dialog>
  );
}