import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Video, Loader2, AlertTriangle, CheckCircle2, RefreshCw, Unplug, Plug, ExternalLink } from 'lucide-react';
import HeyGenCapabilityList from '@/components/integrations/HeyGenCapabilityList';

const STATUS_STYLES = {
  not_connected: { label: 'Not connected', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  authorization_pending: { label: 'Authorization pending', className: 'bg-amber-100 text-amber-800 border-amber-300' },
  connected: { label: 'Connected', className: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  reauthorization_required: { label: 'Reauthorization required', className: 'bg-amber-100 text-amber-800 border-amber-300' },
  disconnected: { label: 'Disconnected', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  provider_unavailable: { label: 'Provider unavailable', className: 'bg-red-100 text-red-800 border-red-300' },
  connection_error: { label: 'Connection error', className: 'bg-red-100 text-red-800 border-red-300' },
};

// The provider reports account balances in its own shape. Read only what it actually
// sent; never estimate a balance.
function readCredits(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const keys = ['remaining_credits', 'credits_remaining', 'remaining_quota', 'credit_balance', 'credits', 'balance'];
  for (const key of keys) {
    const value = snapshot[key];
    if (typeof value === 'number') return value;
    if (value && typeof value === 'object') {
      const nested = value.remaining ?? value.amount ?? value.value;
      if (typeof nested === 'number') return nested;
    }
  }
  return null;
}

function readPlan(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const plan = snapshot.subscription || snapshot.plan || snapshot.billing;
  if (typeof plan === 'string') return plan;
  if (plan && typeof plan === 'object') return plan.plan_name || plan.name || plan.tier || null;
  return null;
}

export default function HeyGenIntegrationCard() {
  const [state, setState] = useState(null);
  const [gate, setGate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get('heygen');
    if (outcome === 'connected') setNotice({ tone: 'ok', text: 'HeyGen connected and verified.' });
    else if (outcome === 'denied') setNotice({ tone: 'warn', text: 'Authorization was cancelled at HeyGen.' });
    else if (outcome === 'error') setNotice({ tone: 'error', text: `Authorization did not complete (${params.get('reason') || 'unknown'}).` });
    load();
  }, []);

  const load = async () => {
    try {
      const response = await base44.functions.invoke('heygenIntegration', { action: 'status' });
      setState(response.data);
      setGate(response.data.gate || null);
    } catch (err) {
      setError({ code: 'status_failed', message: err?.response?.data?.error?.message || err.message });
    } finally {
      setLoading(false);
    }
  };

  const describeError = (err) => {
    const data = err?.response?.data;
    if (data?.gate) setGate(data.gate);
    return {
      code: data?.error?.code || 'request_failed',
      message: data?.error?.message || err.message,
    };
  };

  const connect = async () => {
    setBusy('connect');
    setError(null);
    try {
      const response = await base44.functions.invoke('heygenOAuthStart', {});
      if (response.data?.authorizeUrl) {
        window.location.href = response.data.authorizeUrl;
        return;
      }
      setError({ code: 'no_authorize_url', message: 'HeyGen did not return an authorization URL.' });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  };

  const run = async (action, label, payload = {}) => {
    setBusy(action);
    setError(null);
    try {
      const response = await base44.functions.invoke('heygenIntegration', { action, ...payload });
      if (response.data?.connection) {
        setState((prev) => ({ ...prev, connection: response.data.connection }));
      }
      if (action === 'test') {
        setNotice({ tone: 'ok', text: `Verified with HeyGen. ${response.data.toolCount} provider tools available.` });
      } else if (action === 'discover') {
        setNotice({ tone: 'ok', text: `Capability discovery recorded ${response.data.toolNames.length} provider tools.` });
      } else if (action === 'disconnect') {
        setNotice({
          tone: 'warn',
          text: response.data.revoked
            ? 'Disconnected. HeyGen access was revoked and stored credentials deleted.'
            : 'Disconnected. Stored credentials were deleted.',
        });
      }
      await load();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  };

  const disconnect = () => {
    if (!window.confirm('Disconnect HeyGen? The stored credentials are deleted and this company would need to authorize again.')) {
      return;
    }
    run('disconnect', 'Disconnect');
  };

  const connection = state?.connection;
  const status = STATUS_STYLES[connection?.status || 'not_connected'] || STATUS_STYLES.not_connected;
  const credits = readCredits(connection?.account_snapshot);
  const plan = readPlan(connection?.account_snapshot);
  const blocked = gate?.blocked === true;
  const canManage = state?.canManage === true;
  const isConnected = connection?.status === 'connected';

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Video className="w-5 h-5 text-purple-700" />
            </div>
            <div>
              <CardTitle className="text-base">HeyGen</CardTitle>
              <p className="text-sm text-slate-600 mt-0.5">
                Connect this company's own HeyGen account. Video work uses that account's own subscription credits.
              </p>
            </div>
          </div>
          <Badge variant="outline" className={`${status.className} whitespace-nowrap`}>
            {loading ? 'Checking…' : status.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {notice && (
          <div
            className={`rounded-md border px-3 py-2 text-sm ${
              notice.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : notice.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <span className="font-medium">{error.code}</span> — {error.message}
          </div>
        )}

        {gate?.summary && (
          <div
            className={`rounded-md border px-3 py-3 text-sm space-y-1.5 ${
              blocked
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4" />
              {blocked ? 'Connecting is turned off for this app' : 'Before you connect'}
            </div>
            <p>{gate.summary}</p>
            <p className={blocked ? 'text-amber-800' : 'text-slate-600'}>{gate.requirement}</p>
            {gate.evidence && (
              <a
                href={gate.evidence}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium underline"
              >
                HeyGen documentation <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {!canManage && (
          <p className="text-sm text-slate-600">
            This connection is managed by the company owner. You can see its status but cannot change it.
          </p>
        )}

        {state && !state.config.encryptionReady && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Credential encryption is not configured yet, so a connection cannot be stored.
          </div>
        )}

        {connection && (
          <div className="grid gap-2 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-slate-500">Account</span>
              <div className="text-slate-900">{connection.account_email || connection.account_label || '—'}</div>
            </div>
            <div>
              <span className="text-slate-500">Remaining credits</span>
              <div className="text-slate-900">
                {credits === null ? 'Not reported by HeyGen' : `${credits.toLocaleString()} credits`}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Subscription</span>
              <div className="text-slate-900">{plan || 'Not reported by HeyGen'}</div>
            </div>
            <div>
              <span className="text-slate-500">Last verified</span>
              <div className="text-slate-900">
                {connection.last_verified_at ? new Date(connection.last_verified_at).toLocaleString() : 'Never'}
              </div>
            </div>
            {connection.last_error_message && (
              <div className="sm:col-span-2 rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-700">
                <span className="text-slate-500">Last provider message: </span>
                {connection.last_error_message}
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold text-slate-900">Capabilities</h4>
            {connection?.capabilities?.tool_count > 0 && (
              <span className="text-xs text-slate-500">
                {connection.capabilities.tool_count} provider tools discovered
              </span>
            )}
          </div>
          <HeyGenCapabilityList capabilities={connection?.capability_summary} />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {canManage && !isConnected && (
            <Button size="sm" onClick={connect} disabled={blocked || busy === 'connect' || loading}>
              {busy === 'connect' ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Plug className="w-4 h-4 mr-1.5" />}
              Connect HeyGen
            </Button>
          )}
          {canManage && connection && (
            <Button size="sm" variant="outline" onClick={connect} disabled={blocked || busy === 'connect'}>
              {busy === 'connect' ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
              Reconnect
            </Button>
          )}
          {canManage && isConnected && (
            <>
              <Button size="sm" variant="outline" onClick={() => run('test')} disabled={busy === 'test'}>
                {busy === 'test' ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-1.5" />}
                Test connection
              </Button>
              <Button size="sm" variant="outline" onClick={() => run('discover')} disabled={busy === 'discover'}>
                {busy === 'discover' ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
                Discover capabilities
              </Button>
              <Button size="sm" variant="outline" onClick={disconnect} disabled={busy === 'disconnect'}>
                {busy === 'disconnect' ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Unplug className="w-4 h-4 mr-1.5" />}
                Disconnect
              </Button>
            </>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Generation is not enabled in this phase. Nothing here starts a video or spends the company's credits.
        </p>
      </CardContent>
    </Card>
  );
}