import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { US_STATES } from '@/components/data/USStates';
import { createPageUrl } from '@/utils';
import {
  Search, MapPin, Building2, ShoppingBag, Target,
  CalendarDays, BookOpen, Sparkles, Users
} from 'lucide-react';

const CATEGORIES = [
  { label: 'Estate Sales', hint: 'Sales near you', icon: MapPin, to: createPageUrl('EstateSaleFinder'), color: 'text-orange-600 bg-orange-50' },
  { label: 'Companies', hint: 'Find a company', icon: Building2, to: '/EstateSaleCompanyDirectory', color: 'text-cyan-600 bg-cyan-50' },
  { label: 'Marketplace', hint: 'Shop items', icon: ShoppingBag, to: createPageUrl('BrowseItems'), color: 'text-violet-600 bg-violet-50' },
  { label: 'ISO Items', hint: 'Wanted items', icon: Target, to: '/wanted', color: 'text-rose-600 bg-rose-50' },
  { label: 'Community Events', hint: 'Flea markets & shows', icon: CalendarDays, to: '/CommunityEvents', color: 'text-amber-600 bg-amber-50' },
  { label: 'Item Guides', hint: "What's it worth", icon: BookOpen, to: '/items', color: 'text-emerald-600 bg-emerald-50' },
  { label: 'Cool Finds', hint: 'Stories & finds', icon: Sparkles, to: '/CoolFindsBlog', color: 'text-pink-600 bg-pink-50' },
  { label: 'Real Estate Agents', hint: 'Find an agent', icon: Users, to: '/RealEstateAgentDirectory', color: 'text-blue-600 bg-blue-50' },
];

function chipClass(active) {
  return active
    ? 'flex-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white'
    : 'flex-1 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200 hover:border-slate-300';
}

export default function SearchPopup({ open, onOpenChange }) {
  const [mode, setMode] = useState('place');
  const [place, setPlace] = useState('');
  const [county, setCounty] = useState('');
  const [stateCode, setStateCode] = useState('');

  const handleSaleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();

    if (mode === 'county') {
      if (!county.trim() || !stateCode) return;
      params.set('state', stateCode);
      params.set('county', county.trim());
    } else {
      if (!place.trim()) return;
      params.set('search', place.trim());
    }

    onOpenChange(false);
    window.location.href = `${createPageUrl('EstateSaleFinder')}?${params.toString()}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-lg max-h-[88vh] overflow-y-auto p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl text-slate-900">What are you looking for?</DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            Search estate sales by address or county, or jump straight to a category.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSaleSearch} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="mb-2 flex gap-1.5">
            <button type="button" onClick={() => setMode('place')} className={chipClass(mode === 'place')}>
              Address / ZIP
            </button>
            <button type="button" onClick={() => setMode('county')} className={chipClass(mode === 'county')}>
              County
            </button>
          </div>

          {mode === 'place' ? (
            <input
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Address, city or ZIP"
              className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          ) : (
            <div className="flex gap-2">
              <input
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                placeholder="County name"
                className="h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="h-11 w-24 rounded-md border border-slate-300 bg-white px-2 text-base focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                <option value="">State</option>
                {US_STATES.map(s => (
                  <option key={s.code} value={s.code}>{s.code}</option>
                ))}
              </select>
            </div>
          )}

          <Button type="submit" className="mt-2 w-full bg-orange-500 text-white hover:bg-orange-600">
            <Search className="mr-2 h-4 w-4" /> Find estate sales
          </Button>
        </form>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Browse a category</p>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map(({ label, hint, icon: Icon, to, color }) => (
              <Link
                key={label}
                to={to}
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 transition-colors hover:border-orange-300 hover:bg-orange-50/40"
              >
                <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${color}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold leading-tight text-slate-900">{label}</span>
                  <span className="block truncate text-[11px] leading-tight text-slate-500">{hint}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}