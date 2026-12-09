import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, CheckCircle2, Pause, Play, BellOff, Target } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { loadIsoDashboard, isoFeedback, isoSetStatus, isoFulfill, isoRematch } from './isoApi';
import IsoCustomerMatchRow from './IsoCustomerMatchRow';

/**
 * What the matching engine found for this buyer's searches, grouped by search.
 * Reads and writes only through the ISO engine, so the same rules (ownership,
 * matching, feedback) apply here as everywhere else.
 */
export default function IsoMatchesPanel({ reloadToken = 0, onChanged }) {
  const { toast } = useToast();
  const [data, setData] = useState({ isos: [], matches: [], prefs: null });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = async () => {
    try {
      const res = await loadIsoDashboard();
      setData({ isos: res.isos || [], matches: res.matches || [], prefs: res.prefs || null });
    } catch (err) {
      toast({ title: 'Could not load your matches', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [reloadToken]);

  const grouped = data.isos
    .map(iso => ({ iso, matches: data.matches.filter(m => m.wanted_item_id === iso.id) }))
    .filter(g => g.matches.length > 0);

  const live = data.isos.filter(i => ['active', 'paused'].includes(i.status)).length;
  const unseen = data.matches.filter(m => !m.seen && m.status !== 'dismissed').length;

  const handleFeedback = async (match, feedback) => {
    await isoFeedback({ matchId: match.id, feedback });
    load();
  };

  const run = async (iso, status) => {
    setBusy(iso.id);
    try {
      if (status === 'rematch') await isoRematch(iso.id);
      else await isoSetStatus({ isoId: iso.id, status });
      await load();
      onChanged?.();
    } finally {
      setBusy('');
    }
  };

  const handleFound = async (iso, matches) => {
    const strongest = matches.find(m => m.availability !== 'unavailable');
    await isoFulfill({ isoId: iso.id, itemKey: strongest?.item_key || '' });
    toast({ title: 'Marked as found', description: `“${iso.title}” is now closed.` });
    await load();
    onChanged?.();
  };

  return (
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-cyan-700" /> Matches for you
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span><b className="text-slate-900">{live}</b> live</span>
            <span><b className="text-slate-900">{data.matches.length}</b> matches</span>
            <span><b className="text-emerald-700">{unseen}</b> new</span>
          </div>
        </div>

        {data.prefs && data.prefs.email_enabled === false && (
          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 flex items-start gap-2">
            <BellOff className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
            <p className="text-[11px] text-amber-900">
              Match emails are turned off in your notification settings. Your matches still appear here.
            </p>
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1.5" /> Checking your matches…
          </div>
        ) : grouped.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Nothing matched yet. We keep checking published estate sales, marketplace listings and operator inventory as they go live.
          </p>
        ) : (
          grouped.map(({ iso, matches }) => (
            <div key={iso.id} className="mt-3 border-t border-slate-100 pt-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 break-words">{iso.title}</span>
                    <Badge variant="outline" className="text-[10px] capitalize">{iso.status}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {matches.length} match{matches.length === 1 ? '' : 'es'}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-1 flex-shrink-0">
                  {['active', 'paused'].includes(iso.status) && (
                    <Button size="sm" variant="ghost" onClick={() => handleFound(iso, matches)} className="h-7 text-xs gap-1 text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> Found it
                    </Button>
                  )}
                  {iso.status === 'active' && (
                    <Button size="sm" variant="ghost" onClick={() => run(iso, 'paused')} className="h-7 text-xs gap-1 text-slate-600">
                      <Pause className="w-3 h-3" /> Pause
                    </Button>
                  )}
                  {iso.status === 'paused' && (
                    <Button size="sm" variant="ghost" onClick={() => run(iso, 'active')} className="h-7 text-xs gap-1 text-slate-600">
                      <Play className="w-3 h-3" /> Resume
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy === iso.id}
                    onClick={() => run(iso, 'rematch')}
                    className="h-7 text-xs gap-1 text-cyan-700"
                  >
                    <RefreshCw className={`w-3 h-3 ${busy === iso.id ? 'animate-spin' : ''}`} /> Check again
                  </Button>
                </div>
              </div>
              <ul className="divide-y divide-slate-100 mt-1">
                {matches.map(m => (
                  <IsoCustomerMatchRow key={m.id} match={m} onFeedback={handleFeedback} />
                ))}
              </ul>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}