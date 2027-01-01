import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const PACKS = [
  { id: 'basic_500', searches: 500, price: 5 },
  { id: 'basic_1500', searches: 1500, price: 12 },
  { id: 'basic_5000', searches: 5000, price: 35 },
  { id: 'basic_15000', searches: 15000, price: 89 },
];

/** Basic Search balance (AI photo actions) with its own extra packs. */
export default function BasicSearchCredits({ compact, refreshTrigger }) {
  const [balance, setBalance] = useState(null);
  const [open, setOpen] = useState(false);
  const [buying, setBuying] = useState(null);
  const [error, setError] = useState('');

  const load = () => base44.functions.invoke('checkGoogleLensCredits', { basic_balance: true }).then(r => setBalance(r.data));

  useEffect(() => { load(); }, [refreshTrigger, open]);

  const buy = async pack => {
    setBuying(pack.id);
    setError('');
    try {
      await base44.functions.invoke('purchaseGoogleLensCredits', { credit_package_id: pack.id });
      setOpen(false);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBuying(null);
    }
  };

  if (!balance) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'justify-between rounded-xl border-2 border-slate-200 bg-white p-4'}`}>
      <span className={`text-xs ${balance.remaining > 0 ? 'text-slate-500' : 'font-semibold text-red-700'}`}>
        Basic: {balance.remaining} left ({balance.used} of {balance.limit} used this month)
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="text-xs h-7">Add Basic</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Extra Basic Searches</DialogTitle>
            <DialogDescription>AI photo analysis, splitting, descriptions and price lookups.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {PACKS.map(pack => (
              <button key={pack.id} type="button" disabled={!!buying} onClick={() => buy(pack)}
                className="flex justify-between rounded-lg border-2 border-slate-200 p-3 text-left disabled:opacity-50">
                <span className="font-semibold text-slate-900">{pack.searches.toLocaleString()} searches</span>
                <span className="font-bold text-slate-900">{buying === pack.id ? 'Adding…' : `$${pack.price}`}</span>
              </button>
            ))}
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}