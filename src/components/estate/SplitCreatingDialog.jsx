import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';

/** Locks the screen while single items are being created. */
export default function SplitCreatingDialog({ progress, onStop }) {
  const creating = !!progress;

  // Ask the browser to warn before the page is closed or reloaded.
  useEffect(() => {
    if (!creating) return undefined;
    const warn = event => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [creating]);

  return (
    <AlertDialog open={creating}>
      <AlertDialogContent className="w-[90vw] max-w-sm" onEscapeKeyDown={event => event.preventDefault()}>
        <AlertDialogHeader className="items-center text-center sm:text-center">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-600" />
          <AlertDialogTitle>Creating your single items</AlertDialogTitle>
          <AlertDialogDescription>
            Please do not close or refresh this window until this finishes.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {progress && (
          <div className="space-y-2 text-center" role="status">
            <Progress value={(progress.done / progress.total) * 100} />
            <p className="text-sm text-slate-700">{progress.done} of {progress.total} photos done</p>
            <button type="button" onClick={onStop} className="text-xs font-semibold text-red-700 underline">
              Stop after this photo
            </button>
          </div>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}