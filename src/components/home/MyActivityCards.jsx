import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  UserCircle, Target, Heart, Building2, Star, ChevronRight, Lock,
  BellRing, Gift, Sparkles,
} from 'lucide-react';

// The same destinations as the "My Activity" section of the account menu,
// surfaced as cards under the map so shoppers can jump straight back in.
const ACTIVITY_CARDS = [
  {
    label: 'My Profile',
    to: createPageUrl('MyProfile'),
    icon: UserCircle,
    iconClass: 'bg-cyan-100 text-cyan-700',
  },
  {
    label: 'ISO Wanted Items',
    to: createPageUrl('MyProfile') + '?tab=buyer_prefs',
    icon: Target,
    iconClass: 'bg-orange-100 text-orange-700',
    highlight: true,
  },
  {
    label: 'Favorite Sales',
    to: createPageUrl('Favorites'),
    icon: Heart,
    iconClass: 'bg-rose-100 text-rose-700',
  },
  {
    label: 'Favorite Companies',
    to: createPageUrl('FavoriteCompanies'),
    icon: Building2,
    iconClass: 'bg-violet-100 text-violet-700',
  },
  {
    label: 'My Rewards',
    to: createPageUrl('MyRewards'),
    icon: Star,
    iconClass: 'bg-amber-100 text-amber-700',
  },
];

// Why a shopper would want a free account — shown to signed-out visitors.
const FREE_ACCOUNT_REASONS = [
  {
    icon: Target,
    title: 'Get alerted when your wanted items show up',
    text: 'Set ISO searches once and we tell you which sales have what you collect.',
  },
  {
    icon: Heart,
    title: 'Save sales and plan your route',
    text: 'Keep your favorite sales in one list and map the stops for sale day.',
  },
  {
    icon: BellRing,
    title: 'Follow the companies you trust',
    text: 'Favorite your favorite estate sale companies and hear about their next sale first.',
  },
  {
    icon: Gift,
    title: 'Earn rewards for shopping',
    text: 'Check in at sales, invite friends and earn points toward monthly prizes.',
  },
];

const goToLogin = () => base44.auth.redirectToLogin(window.location.href);

export default function MyActivityCards({ isAuthenticated = false }) {
  const [reasonsOpen, setReasonsOpen] = useState(false);

  return (
    <section className="py-6 sm:py-10 px-2 sm:px-4 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-2 sm:px-0">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4 sm:mb-6">
          <div>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">My Activity</h3>
            <p className="text-sm text-slate-600 mt-0.5">
              {isAuthenticated
                ? 'Jump back into your saves, searches and rewards'
                : 'Create a free account to save sales, track your searches and earn rewards'}
            </p>
          </div>
          {!isAuthenticated && (
            <Button onClick={goToLogin} size="sm" className="bg-cyan-600 hover:bg-cyan-700 text-white">
              Sign in
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ACTIVITY_CARDS.map((card) => {
            const Icon = card.icon;
            const inner = (
              <>
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${card.iconClass}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold text-slate-900 leading-tight group-hover:text-cyan-700">
                    {card.label}
                  </span>
                  {isAuthenticated ? (
                    <ChevronRight className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-cyan-700" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                  )}
                </span>
              </>
            );

            const baseClass = `group flex flex-col justify-between gap-3 rounded-xl border p-3 sm:p-4 bg-white transition-all hover:shadow-md hover:-translate-y-0.5 ${
              card.highlight ? 'border-orange-300' : 'border-slate-200'
            }`;

            return isAuthenticated ? (
              <Link key={card.label} to={card.to} className={baseClass}>
                {inner}
              </Link>
            ) : (
              <button
                key={card.label}
                type="button"
                onClick={() => setReasonsOpen(true)}
                className={`${baseClass} text-left`}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>

      <Dialog open={reasonsOpen} onOpenChange={setReasonsOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <div className="bg-gradient-to-br from-cyan-600 to-cyan-800 px-6 py-5 text-white">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-100 mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Free account
            </div>
            <h4 className="text-xl font-serif font-bold">Make EstateSalen yours</h4>
            <p className="text-sm text-cyan-100 mt-1">No cost, no card — just a better way to shop estate sales.</p>
          </div>

          <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
            {FREE_ACCOUNT_REASONS.map((reason) => {
              const Icon = reason.icon;
              return (
                <div key={reason.title} className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-cyan-50 text-cyan-700 flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 leading-tight">{reason.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{reason.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-6 pb-6 pt-1 flex flex-col sm:flex-row gap-2">
            <Button onClick={goToLogin} className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white">
              Sign in or create a free account
            </Button>
            <Button variant="outline" onClick={() => setReasonsOpen(false)} className="flex-1">
              Maybe later
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}