import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Building2, Users, ArrowRight, ExternalLink } from 'lucide-react';

const SYNERGY_POINTS = [
  {
    title: 'One client, both sides of the transition',
    body: 'When a family sells a home, two things have to happen at the same time: the property gets listed, and everything inside it gets sold, donated or cleared. Houszu covers the property side for the agent. EstateSalen covers the contents side for the estate sale company. Neither platform has to guess what the other is doing.',
  },
  {
    title: 'Referrals that flow both directions',
    body: 'An agent who meets a family that needs an estate sale can route that client to a vetted estate sale company. An estate sale company that learns the house is going on the market can route the family to an agent. Both directions are tracked as referral deals, so the handoff does not disappear into a text message.',
  },
  {
    title: 'Probate and inherited property move faster',
    body: 'Probate, inherited property and senior downsizing all need an agent, a cleanout and a sale. EstateSalen already organizes those transitions by state and county. Houszu organizes the agent, the listing and the territory. Running both means the same client is not re-explained to every professional in the chain.',
  },
  {
    title: 'Cleanouts and buyouts without a dead end',
    body: 'A property that needs to be emptied before closing is a listing problem for the agent and a job for the estate sale company. EstateSalen handles the cleanout and buyout side, so an agent can hand off a house that is not ready to show without losing the relationship.',
  },
  {
    title: 'One account, one profile, both toolkits',
    body: 'The combined Agent + Estate Sale Company Owner role keeps your license details, service area, referrals, commissions and sale tools under a single login and a single subscription instead of two separate systems that never talk to each other.',
  },
];

/** Scrollable explanation of how EstateSalen and Houszu work together. */
export default function HouszuSynergyDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85dvh] p-0 gap-0 overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0 p-5 sm:p-6 pb-4 border-b bg-gradient-to-r from-orange-50 to-cyan-50">
          <DialogTitle className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-600 flex-shrink-0" />
            EstateSalen + Houszu
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            Two platforms, one estate transition. Here is how they fit together.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 space-y-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-orange-200 bg-orange-50/60">
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="w-4 h-4 text-orange-600" />
                <p className="font-semibold text-sm text-slate-900">EstateSalen</p>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                The contents side: estate sales, inventory, pricing, buyouts, cleanouts, donations, resellers and the buyers who shop them.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-cyan-200 bg-cyan-50/60">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-cyan-700" />
                <p className="font-semibold text-sm text-slate-900">Houszu</p>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                The property side: the real estate agent workspace for listings, territories, clients and the transaction that puts the house in new hands.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {SYNERGY_POINTS.map(point => (
              <div key={point.title} className="flex gap-3">
                <div className="w-1.5 rounded-full bg-gradient-to-b from-orange-500 to-cyan-500 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-sm text-slate-900">{point.title}</p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-0.5">{point.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-gradient-to-r from-orange-500 to-cyan-600 text-white border-0 text-[10px]">Combined role</Badge>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Agents who also run, or want to work closely with, an estate sale company can hold both roles at once. Houszu is where the agent work lives today; EstateSalen is where the contents work lives.
            </p>
            <Button asChild size="sm" className="mt-3 bg-cyan-700 hover:bg-cyan-800 text-white gap-2">
              <a href="https://houszu.com/" target="_blank" rel="noopener noreferrer">
                Visit Houszu <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </Button>
          </div>

          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <span>EstateSalen</span>
            <ArrowRight className="w-3 h-3" />
            <span>Shared client, shared transition</span>
            <ArrowRight className="w-3 h-3" />
            <span>Houszu</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}