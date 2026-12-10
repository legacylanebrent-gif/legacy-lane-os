import React from 'react';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react';

// The AI-built launch roadmap. The operator chooses a 30, 45 or 90 day runway;
// the plan is written as stages with day ranges, so the card can always answer
// "what matters on MY day number" without re-asking the model every visit.

const LENGTHS = [
  { days: 30, label: '30 days', hint: 'Fast start' },
  { days: 45, label: '45 days', hint: 'Steady pace' },
  { days: 90, label: '90 days', hint: 'Full runway' },
];

export default function LaunchPlanCard({ plan, day, generating, onGenerate }) {
  const planDays = plan?.plan_days || 0;
  const stages = plan?.stages || [];
  const clampedDay = planDays ? Math.min(planDays, Math.max(1, day || 1)) : Math.max(1, day || 1);
  const current = stages.find(s => clampedDay >= s.day_start && clampedDay <= s.day_end) || stages[0] || null;
  const pct = planDays ? Math.min(100, Math.round((clampedDay / planDays) * 100)) : 0;
  const finished = !!planDays && clampedDay >= planDays;

  return (
    <div className="bg-white border border-cyan-200 rounded-xl overflow-hidden">
      <div className="bg-gradient-to-r from-cyan-50 to-white p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-cyan-700 font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" /> Your launch plan
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {plan ? plan.headline : 'Choose your runway'}
            </p>
          </div>
          {plan && (
            <Button variant="ghost" size="sm" className="text-[11px] text-slate-500 gap-1 shrink-0" disabled={generating} onClick={() => onGenerate(planDays)}>
              <RefreshCw className={`w-3 h-3 ${generating ? 'animate-spin' : ''}`} /> Rebuild
            </Button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {LENGTHS.map(l => {
            const active = planDays === l.days;
            return (
              <button
                key={l.days}
                type="button"
                disabled={generating}
                onClick={() => onGenerate(l.days)}
                className={`rounded-lg border px-2 py-1.5 text-center transition-colors disabled:opacity-60 ${active ? 'border-cyan-500 bg-cyan-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-300'}`}
              >
                <span className="block text-xs font-semibold">{l.label}</span>
                <span className={`block text-[10px] ${active ? 'text-cyan-100' : 'text-slate-400'}`}>{l.hint}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-500">
          The plan is written for the day you are on, and you can change the runway any time — your day number keeps counting.
        </p>
      </div>

      <div className="p-4 pt-0 space-y-3">
        {generating && (
          <p className="text-xs text-cyan-700 flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Writing your plan…</p>
        )}

        {!plan && !generating && (
          <p className="text-xs text-slate-600">
            Pick 30, 45 or 90 days above and we will build your roadmap: what to do this week, what comes next, and what you will have at the end.
          </p>
        )}

        {plan && (
          <>
            {plan.encouragement && <p className="text-xs text-slate-700 italic">{plan.encouragement}</p>}

            <div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                <span className="font-semibold text-cyan-700">Day {clampedDay} of {planDays}</span>
                <span>{pct}% of the way through</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-cyan-600 rounded-full" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {current && (
              <div className="rounded-xl border-2 border-cyan-200 bg-cyan-50/60 p-3 space-y-1.5">
                <p className="text-[10px] uppercase tracking-widest text-cyan-700 font-semibold">
                  {finished ? 'Wrapping up' : 'This week'} · {current.name}
                </p>
                <p className="text-xs text-slate-800">{current.focus}</p>
                <ul className="space-y-1">
                  {(current.tasks || []).map((t, i) => (
                    <li key={i} className="text-[11px] text-slate-700 flex gap-1.5">
                      <ArrowRight className="w-3 h-3 text-cyan-600 shrink-0 mt-0.5" />{t}
                    </li>
                  ))}
                </ul>
                {current.win && <p className="text-[11px] font-medium text-cyan-800">By the end: {current.win}</p>}
              </div>
            )}

            <div className="space-y-1">
              {stages.map((s) => {
                const done = clampedDay > s.day_end;
                const isNow = clampedDay >= s.day_start && clampedDay <= s.day_end;
                return (
                  <div key={`${s.name}-${s.day_start}`} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${isNow ? 'bg-cyan-50 border border-cyan-200' : ''}`}>
                    {done
                      ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      : <span className={`w-3.5 h-3.5 rounded-full border shrink-0 ${isNow ? 'border-cyan-500 bg-cyan-500' : 'border-slate-300'}`} />}
                    <span className={`text-[11px] flex-1 ${isNow ? 'font-semibold text-cyan-900' : done ? 'text-slate-500' : 'text-slate-600'}`}>{s.name}</span>
                    <span className="text-[10px] text-slate-400">Day {s.day_start}–{s.day_end}</span>
                  </div>
                );
              })}
            </div>

            {finished && (
              <p className="text-[11px] text-slate-600">
                That is the full {planDays}-day runway. Choose a new length above to map out your next stretch.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}