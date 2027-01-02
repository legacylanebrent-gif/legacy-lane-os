import React from 'react';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

export default function PublishGalleryDialog({ open, count, busy, onChoose, onClose }) {
  return (
    <AlertDialog open={open} onOpenChange={value => !value && !busy && onClose()}>
      <AlertDialogContent className="w-[92vw] max-w-md rounded-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Include single items in the public gallery?</AlertDialogTitle>
          <AlertDialogDescription>
            This sale has {count} single item photo{count === 1 ? '' : 's'} created from multi-item photos.
            They stay private unless you include them. Any you removed individually stay hidden.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="outline" disabled={busy} onClick={() => onChoose(true)}>Include them</Button>
          <Button disabled={busy} onClick={() => onChoose(false)}>Leave them out</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}