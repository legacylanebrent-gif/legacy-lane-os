import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, ShieldCheck, Loader2, AlertTriangle } from 'lucide-react';

const RETURN_MESSAGES = {
  connected: { ok: true, text: 'HouszuOS confirmed the authorization. Canonical communications are linked to this account.' },
  denied: { ok: false, text: 'The authorization was declined in HouszuOS. Nothing was linked.' },
  expired: { ok: false, text: 'That authorization link expired before it was completed. Start again.' },
  replayed: { ok: false, text: 'That return link was already used. Start the authorization again.' },
  invalid_state: { ok: false, text: 'That return link did not match an authorization this account started.' },
  invalid_request: { ok: false, text: 'The return link was incomplete, so nothing was linked.' },
  failed: { ok: false, text: 'HouszuOS did not accept the authorization code. Nothing was linked.' },
};

export default function CommunicationsConnect() {
  const [state, setState] = useState({ loading: true, connected: false, status: 'consent_required' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const returnStatus = new URLSearchParams(window.location.search).get('status');

  useEffect(() => {
    if (returnStatus) setNotice(RETURN_MESSAGES[returnStatus] || { ok: false, text: 'The authorization did not complete.' });
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const res = await base44.functions.invoke('houszuCommsAuth', { action: 'status' });
      setState({ loading: false, ...(res.data || {}) });
    } catch (e) {
      setState({ loading: false, connected: false, status: 'error' });
      setError(e?.response?.data?.error || e.message);
    }
  };

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('houszuCommsAuth', { action: 'start' });
      const url = res.data?.authorize_url;
      if (!url) throw new Error('HouszuOS did not return an authorization address.');
      window.location.href = url;
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setError('');
    try {
      await base44.functions.invoke('houszuCommsAuth', { action: 'disconnect' });
      setNotice({ ok: true, text: 'This account is no longer linked to canonical communications.' });
      await loadStatus();
    } catch (e) {
      setError(e?.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-2">
        <MessageSquare className="w-6 h-6 text-sage-600" />
        <h1 className="text-2xl font-serif text-navy-900">Houszu Communications</h1>
      </div>
      <p className="text-sm text-slate-600 mb-6">
        Messages and notices for this account are delivered by the HouszuOS canonical communications service,
        so they stay in one place across the Houszu family of applications.
      </p>

      {notice && (
        <div className={`mb-5 flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${notice.ok ? 'border-sage-400 bg-sage-50 text-sage-700' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
          {notice.ok ? <ShieldCheck className="w-4 h-4 mt-0.5" /> : <AlertTriangle className="w-4 h-4 mt-0.5" />}
          <span>{notice.text}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-base font-serif">Authorization</CardTitle>
            {state.loading ? (
              <Badge variant="secondary">Checking…</Badge>
            ) : state.connected ? (
              <Badge className="bg-sage-600 text-white">Authorized</Badge>
            ) : (
              <Badge variant="secondary">Not authorized</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            You authorize EstateSalen once from your own HouszuOS account. EstateSalen never sees your HouszuOS
            password, and this page only stores the confirmation that the authorization exists.
          </p>

          {state.authorized_at && (
            <p className="text-xs text-slate-500">
              Authorized {new Date(state.authorized_at).toLocaleString()}
              {state.last_verified_at ? ` · last verified ${new Date(state.last_verified_at).toLocaleString()}` : ''}
            </p>
          )}

          {state.status === 'error' && state.last_error_code && (
            <p className="text-xs text-red-600">Last error: {state.last_error_code}</p>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {!state.connected && (
              <Button onClick={connect} disabled={busy || state.loading}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                {busy ? 'Opening HouszuOS…' : 'Authorize in HouszuOS'}
              </Button>
            )}
            {state.connected && (
              <Button variant="outline" onClick={disconnect} disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Disconnect this account
              </Button>
            )}
            <Button variant="ghost" onClick={loadStatus} disabled={busy || state.loading}>
              Refresh status
            </Button>
          </div>

          <p className="text-xs text-slate-500">
            Disconnecting clears the link here. To revoke EstateSalen's access entirely, remove the application
            from your HouszuOS account as well.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}