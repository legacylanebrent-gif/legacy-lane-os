import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Handshake } from 'lucide-react';

/**
 * Answers the question most operators ask before applying: what if I am not,
 * and do not plan on becoming, a real estate agent? No license means no referral
 * bonus, but the introductions still go to work on the operator's behalf.
 */
export default function NotAnAgentCard() {
  return (
    <Card className="border-slate-200">
      <CardContent className="p-4 sm:p-5">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          <Handshake className="h-3 w-3" />
          No license? Referrals still work
        </p>
        <h2 className="mt-1.5 text-sm font-bold leading-snug text-slate-900 sm:text-base">
          What if I'm not and don't plan on becoming a real estate agent?
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          You can still send sellers to the agents serving their city. A referral bonus needs a verified
          license, but the introductions themselves don't — and they go to work for you.
        </p>

        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Once you start referring sellers,</span> the real
            estate agents in your area start making prospect calls and other lead attempts to fellow realtors
            on your behalf.
          </p>
          <p className="text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">
              When a listing is new — and again when it goes under contract —
            </span>{' '}
            those agents become your marketing department, generating mutual lead attempts on your behalf.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}