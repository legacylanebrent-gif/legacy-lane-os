import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Stands in for an item's price until 24 hours before its sale. */
export default function ContactForPrice({ onClick }) {
  return (
    <div className="mb-4">
      <Button onClick={onClick} className="h-12 gap-2 bg-orange-600 hover:bg-orange-700">
        <MessageSquare className="w-5 h-5" /> Contact Seller
      </Button>
      <p className="text-sm text-slate-500 mt-2">Ask about the price. Prices appear here 24 hours before the sale.</p>
    </div>
  );
}