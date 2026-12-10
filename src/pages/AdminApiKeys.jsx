import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { KeyRound, Plus, Copy, Check, Loader2, ShieldAlert } from 'lucide-react';
import SharedApiKeyRow from '@/components/admin/SharedApiKeyRow';

const INTAKE_URL = 'https://estatesalen.base44.app/functions/houszuLeadIntake';

export default function AdminApiKeys() {
  const [isAdmin, setIsAdmin] = useState(null);
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [newKey, setNewKey] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const me = await base44.auth.me();
      if (me?.role !== 'admin') {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      const res = await base44.functions.invoke('sharedApiKeys', { action: 'list' });
      setKeys(res.data?.keys || []);
    } catch (err) {
      setError(err.message || 'Could not load keys.');
    } finally {
      setLoading(false);
    }
  };

  const call = async (payload) => {
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('sharedApiKeys', payload);
      await load();
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'That did not work.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Give the key a name so you can recognise it later.');
      return;
    }
    const data = await call({ action: 'create', name: name.trim(), notes: notes.trim(), purpose: 'houszu_lead_intake' });
    if (data?.key) {
      setNewKey(data.key);
      setName('');
      setNotes('');
    }
  };

  const copyNewKey = async () => {
    await navigator.clipboard.writeText(newKey.key_value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-amber-500" />
        <p className="text-slate-700">This page is for platform admins.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-start gap-3">
        <KeyRound className="mt-1 h-6 w-6 text-orange-600" />
        <div>
          <h1 className="font-serif text-2xl text-slate-900">API Keys</h1>
          <p className="text-sm text-slate-600">
            Keys that let another system post into EstateSalen. Adding a key never replaces an existing
            one — every active key, and the secret already configured, keep working side by side.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {newKey && (
        <Card className="border-green-300 bg-green-50">
          <CardContent className="space-y-3 pt-5">
            <p className="text-sm font-medium text-green-900">
              New key created: {newKey.name}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-white px-3 py-2 text-xs font-mono text-slate-800 border border-green-200">
                {newKey.key_value}
              </code>
              <Button size="sm" variant="outline" onClick={copyNewKey}>
                {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <p className="text-xs text-green-800">
              Send this to the system that will call the endpoint. You can reveal it again on this page later.
            </p>
            <Button size="sm" variant="ghost" onClick={() => setNewKey(null)}>Done</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          <p className="text-sm font-medium text-slate-900">Add a key</p>
          <div className="space-y-3">
            <div>
              <Label htmlFor="key-name">Name</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Houszu lead intake — Dec 2026"
              />
            </div>
            <div>
              <Label htmlFor="key-notes">Note (optional)</Label>
              <Input
                id="key-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Who holds this key or why it was issued"
              />
            </div>
            <Button onClick={handleCreate} disabled={busy}>
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />}
              Create key
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-900">Keys in use ({keys.length})</p>
        {keys.length === 0 ? (
          <p className="text-sm text-slate-500">
            No keys created here yet. The endpoint still accepts the secret already configured for it.
          </p>
        ) : (
          keys.map((record) => (
            <SharedApiKeyRow
              key={record.id}
              record={record}
              busy={busy}
              onRevoke={(r) => call({ action: 'revoke', id: r.id })}
              onActivate={(r) => call({ action: 'activate', id: r.id })}
              onDelete={(r) => {
                if (window.confirm(`Delete the key "${r.name}"? Any system still using it will be refused.`)) {
                  call({ action: 'delete', id: r.id });
                }
              }}
            />
          ))
        )}
      </div>

      <Card className="bg-slate-50">
        <CardContent className="space-y-2 pt-5 text-sm text-slate-600">
          <p className="font-medium text-slate-900">Where these keys are used</p>
          <p className="break-all font-mono text-xs text-slate-700">POST {INTAKE_URL}</p>
          <p>
            The caller sends the key in an <code className="font-mono text-xs">x-api-key</code> header. Any active
            key on this page works, and the secret already configured for this endpoint keeps working too.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}