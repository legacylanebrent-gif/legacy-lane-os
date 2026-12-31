import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import Step1TimeEstimate from '@/components/estate/Step1TimeEstimate';

const COPY = {
  step2: {
    title: 'Searching the web for these items',
    body: 'The paid picture search is running on the photos you selected, and each item is then priced from the matching listings it finds.',
  },
  step1: {
    title: 'Analyzing your photos',
    body: 'Each photo gets a title and a short description from the photo itself. Single items also get an estimated price.',
  },
  single: {
    title: 'Working on this item',
    body: 'The photo is read, the web search runs, and the result is saved back to this item.',
  },
};

const CONFIRM = 'Are you sure you want to cancel? Up to 3 photos already in progress may still finish and use their credits. Everything after those will be cancelled. Finished photos are saved.';

export default function PhotoRunDialog({ open, mode, progress, analyzed, total, pending, onCancel }) {
  const copy = COPY[mode] || COPY.single;
  const hasBar = progress && progress.total > 0;

  return (
    <Dialog open={open} onOpenChange={next => { if (!next && window.confirm(CONFIRM)) onCancel(); }}>
      {/* Only the X closes it, so a stray tap outside never cancels a run. */}
      <DialogContent className="max-w-sm" onInteractOutside={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Loader2 className="w-4 h-4 flex-shrink-0 animate-spin text-cyan-600" />
            {copy.title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">{copy.body}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {mode === 'single' ? (
            <p className="text-[11px] text-slate-600">
              Only this one item is being worked on, so this takes a few seconds.
            </p>
          ) : hasBar ? (
            <>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-cyan-600 transition-all duration-300"
                  style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600">
                {progress.done} of {progress.total} finished
              </p>
            </>
          ) : (
            <p className="text-[11px] text-slate-600">
              {typeof total === 'number' && total > 0
                ? `${analyzed || 0} of ${total} analyzed so far`
                : 'This usually takes a few seconds per photo.'}
            </p>
          )}

          {mode === 'step1' && <Step1TimeEstimate pending={pending} showKeepOpen={false} />}

          <p className="text-[11px] text-slate-500">
            Keep this window open while it processes.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}