import React from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function AcceptPricesDialog({ open, onClose }) {
  return (
    <AlertDialog open={open} onOpenChange={value => !value && onClose()}>
      <AlertDialogContent className="w-[92vw] max-w-sm rounded-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Accepting suggested prices</AlertDialogTitle>
          <AlertDialogDescription>
            To edit a price, click the Edit button and remember to save your changes.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>OK</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}