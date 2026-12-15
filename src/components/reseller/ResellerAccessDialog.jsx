import React from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Store, LayoutDashboard, Award, Package, Calendar, Users, Gavel, Tag, Sparkles, ArrowRight,
} from 'lucide-react';

const WHAT_YOU_GET = [
  {
    icon: Gavel,
    title: 'Buyout and cherry-pick opportunities',
    body: 'When an estate sale company needs the house emptied, they post a buyout event — a full buyout of everything or a cherry-pick of selected items. Reseller access lets you see those events, the bid deadline, the minimum bid and the pickup window, and lets you submit a bid before it closes.',
  },
  {
    icon: Tag,
    title: 'Inventory interests and matching',
    body: 'You record what you actually buy — categories, brands and price ranges. EstateSalen uses that to match you to the sales, buyouts and leftover merchandise that fit your business instead of sending you everything.',
  },
  {
    icon: Package,
    title: 'Pack-Up events',
    body: 'After a sale closes, what remains is often offered as a pack-up job: you take the lot, clear the space and keep or resell the merchandise. Reseller access lets you browse pack-up events, register for the ones you want and keep the details in one place.',
  },
  {
    icon: Award,
    title: 'Leads routed to you',
    body: 'Families, agents and companies who need a reseller, a buyer or a cleanout can be routed to you as a lead. Leads show what the job is, where it is and how to respond, so you are not chasing word-of-mouth referrals.',
  },
  {
    icon: Users,
    title: 'A public reseller profile',
    body: 'Your reseller profile lists what you buy and where you operate, so estate sale companies and families can find you. You control what is shown and can be listed in the reseller network directory.',
  },
  {
    icon: Sparkles,
    title: 'Your own reseller panel',
    body: 'Everything above lives in the reseller panel: your dashboard, your leads, the inventory you have bought, and the pack-up events you are registered for — separate from your estate sale company tools.',
  },
];

const PANEL_LINKS = [
  { to: '/ResellerDashboard', label: 'Reseller Dashboard', icon: LayoutDashboard, note: 'Your buyout, pack-up and lead activity in one place' },
  { to: '/MyResellerLeads', label: 'My Leads', icon: Award, note: 'Jobs and buyers routed to you' },
  { to: '/Inventory', label: 'My Inventory', icon: Package, note: 'What you bought, what you paid, what is left' },
  { to: '/ResellerPackupEvents', label: 'Pack-Up Events', icon: Calendar, note: 'Leftover merchandise you can take' },
  { to: '/ResellerNetwork', label: 'Reseller Network', icon: Users, note: 'The public reseller directory' },
];

/** Explains what Reseller access includes and links into the reseller panel. */
export default function ResellerAccessDialog({ open, onOpenChange, tier }) {
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85dvh] p-0 gap-0 overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0 p-5 sm:p-6 pb-4 border-b bg-gradient-to-r from-purple-50 to-cyan-50">
          <DialogTitle className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-purple-600 flex-shrink-0" />
            What Reseller Access Includes
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            {tier ? `Included with your ${tier} plan.` : 'Included with your plan.'} Reseller access lets you buy merchandise from
            estate sale companies, take the leftovers, and be found by the people who need a reseller.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 space-y-5">
          <div className="space-y-4">
            {WHAT_YOU_GET.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-purple-700" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-slate-900">{title}</p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-0.5">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <p className="font-semibold text-sm text-slate-900 mb-2">Open the reseller panel</p>
            <div className="space-y-2">
              {PANEL_LINKS.map(({ to, label, icon: Icon, note }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={close}
                  className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:bg-purple-50 hover:border-purple-200 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{label}</p>
                    <p className="text-xs text-slate-500">{note}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            Reseller access is about buying and clearing merchandise. It does not give you an estate sale company account,
            and it does not change what the companies you buy from can see.
          </p>

          <Button variant="outline" size="sm" onClick={close} className="w-full sm:w-auto">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}