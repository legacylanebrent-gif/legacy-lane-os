import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { UserCircle, Target, Heart, Building2, Star, ChevronRight } from 'lucide-react';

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

export default function MyActivityCards() {
  return (
    <section className="py-6 sm:py-10 px-2 sm:px-4 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-2 sm:px-0">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-6">
          <div>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">My Activity</h3>
            <p className="text-sm text-slate-600 mt-0.5">Jump back into your saves, searches and rewards</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ACTIVITY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className={`group flex flex-col justify-between gap-3 rounded-xl border p-3 sm:p-4 bg-white transition-all hover:shadow-md hover:-translate-y-0.5 ${
                  card.highlight ? 'border-orange-300' : 'border-slate-200'
                }`}
              >
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${card.iconClass}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold text-slate-900 leading-tight group-hover:text-cyan-700">
                    {card.label}
                  </span>
                  <ChevronRight className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-cyan-700" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}