import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Copy, Check, Eye, EyeOff, ShieldOff, ShieldCheck, Trash2 } from 'lucide-react';
import moment from 'moment';

export default function SharedApiKeyRow({ record, busy, onRevoke, onActivate, onDelete }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyKey = async () => {
    await navigator.clipboard.writeText(record.key_value || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isActive = record.status === 'active';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-slate-900">{record.name}</span>
        <Badge variant={isActive ? 'default' : 'secondary'}>{isActive ? 'Active' : 'Revoked'}</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <code className="rounded bg-slate-100 px-2 py-1 text-xs font-mono text-slate-700 break-all">
          {revealed ? record.key_value : `${record.key_prefix || 'esk_'}••••••••••••`}
        </code>
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          className="text-slate-500 hover:text-slate-800"
          title={revealed ? 'Hide key' : 'Show key'}
        >
          {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={copyKey}
          className="text-slate-500 hover:text-slate-800"
          title="Copy key"
        >
          {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Added {record.created_date ? moment(record.created_date).format('MMM D, YYYY') : '—'}
        {record.created_by_name ? ` by ${record.created_by_name}` : ''}
        {' · '}
        {record.last_used_at ? `Last used ${moment(record.last_used_at).fromNow()}` : 'Never used'}
        {record.revoked_at ? ` · Revoked ${moment(record.revoked_at).format('MMM D, YYYY')}` : ''}
      </p>

      {record.notes && <p className="text-xs text-slate-600">{record.notes}</p>}

      <div className="flex flex-wrap gap-2">
        {isActive ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onRevoke(record)}>
            <ShieldOff className="mr-1 h-3.5 w-3.5" /> Revoke
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onActivate(record)}>
            <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Turn back on
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="text-red-600 hover:text-red-700"
          disabled={busy}
          onClick={() => onDelete(record)}
        >
          <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
        </Button>
      </div>
    </div>
  );
}