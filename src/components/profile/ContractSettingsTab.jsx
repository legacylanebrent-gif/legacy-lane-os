import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, Check, Upload, FileText, Eye, EyeOff, Save } from 'lucide-react';
import {
  CONTRACT_TEMPLATES, CONTRACT_MERGE_FIELDS, DEFAULT_CONTRACT_TEMPLATE_ID,
  readablePreview, standardContractLabel,
} from '@/components/agreements/contractTemplates';
import ContractLiabilityWaiver, { LIABILITY_WAIVER_VERSION } from '@/components/profile/ContractLiabilityWaiver';

// MY CONTRACT — the operator's standard estate sale contract. They either pick one
// of the three renditions EstateSalen offers or upload their own; that choice is
// the wording every sale's contract opens with. Nothing here is signed: each sale
// keeps its own contract version, which the operator can still edit before it is
// finalized.

export default function ContractSettingsTab({ user }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('template');
  const [templateId, setTemplateId] = useState(DEFAULT_CONTRACT_TEMPLATE_ID);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [fileUri, setFileUri] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [agreed, setAgreed] = useState(false);

  useEffect(() => { load(); }, [user?.id]);

  const load = async () => {
    if (!user?.id) return;
    try {
      const rows = await base44.entities.OperatorContractSettings.filter({ operator_id: user.id });
      const rec = rows[0] || null;
      setRecord(rec);
      if (rec) {
        setSource(rec.source || 'template');
        setTemplateId(rec.template_id || DEFAULT_CONTRACT_TEMPLATE_ID);
        setTitle(rec.contract_title || '');
        setBody(rec.contract_body || '');
        setFileUri(rec.file_uri || '');
        setFileName(rec.file_name || '');
        setAgreed(!!rec.liability_acknowledged);
      }
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  };

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('upload');
    setNotice('');
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      let text = '';
      if (/\.(txt|md|markdown)$/i.test(file.name)) {
        text = await file.text();
      } else {
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
        const res = await base44.integrations.Core.ExtractDataFromUploadedFile({
          file_url: signed_url,
          json_schema: {
            type: 'object',
            properties: {
              contract_text: { type: 'string', description: 'The complete contract wording, transcribed exactly as written in the document.' },
            },
            required: ['contract_text'],
          },
        });
        text = (res?.status === 'success' && res.output?.contract_text) || '';
      }
      setFileUri(file_uri);
      setFileName(file.name);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
      setBody(text);
      setSource('uploaded');
      setNotice(text
        ? 'Uploaded. Check the wording below, fix anything that was read wrong, then save.'
        : 'File saved, but no wording could be read from it. Paste your contract text below.');
    } catch (err) {
      console.error(err);
      setNotice('That file could not be read. Try a PDF or a text file.');
    } finally { setBusy(''); }
  };

  const save = async () => {
    if (source === 'uploaded' && !body.trim()) {
      setNotice('Add your contract wording before saving.');
      return;
    }
    if (!agreed) {
      setNotice('You have to agree to the liability waiver before saving your contract.');
      return;
    }
    setBusy('save');
    setNotice('');
    try {
      const payload = {
        operator_id: user.id,
        operator_name: user.company_name || user.full_name || '',
        company_id: user.company_id || '',
        source,
        template_id: source === 'template' ? templateId : '',
        contract_title: source === 'uploaded' ? (title || fileName || 'My contract') : '',
        contract_body: source === 'uploaded' ? body : '',
        file_uri: source === 'uploaded' ? fileUri : '',
        file_name: source === 'uploaded' ? fileName : '',
        updated_by_name: user.full_name || '',
        saved_at: new Date().toISOString(),
        liability_acknowledged: true,
        liability_acknowledged_at: new Date().toISOString(),
        liability_acknowledged_by_name: user.full_name || '',
        liability_waiver_version: LIABILITY_WAIVER_VERSION,
      };
      if (record) {
        await base44.entities.OperatorContractSettings.update(record.id, payload);
        setRecord({ ...record, ...payload });
      } else {
        const created = await base44.entities.OperatorContractSettings.create(payload);
        setRecord(created);
      }
      setNotice('Saved. This is now the standard contract every sale opens with.');
    } catch (e) {
      console.error(e);
      setNotice('Could not save your contract. Please try again.');
    } finally { setBusy(''); }
  };

  if (loading) {
    return <div className="flex items-center gap-2 text-sm text-slate-500 py-8"><Loader2 className="w-4 h-4 animate-spin" />Loading your contract…</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5" />Your Standard Contract
          </CardTitle>
          <p className="text-sm text-slate-600">
            Upload your own contract as a PDF or choose one of the three contract templates we provide.
            Whichever you pick is the wording every sale's contract opens with, already filled in with that
            sale's client, property, dates and commission. You can still edit a sale's contract before you
            finalize it.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <ContractLiabilityWaiver agreed={agreed} onChange={(v) => { setAgreed(v); if (v) setNotice(''); }} />

          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">In use now:</span>
            <Badge variant="secondary">{standardContractLabel(record)}</Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {CONTRACT_TEMPLATES.map((t) => {
              const selected = source === 'template' && templateId === t.id;
              return (
                <div
                  key={t.id}
                  className={`rounded-lg border p-3 flex flex-col gap-2 ${selected ? 'border-orange-500 ring-1 ring-orange-500 bg-orange-50/40' : 'border-slate-200'}`}
                >
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => { setSource('template'); setTemplateId(t.id); setNotice(''); }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm leading-tight">{t.name}</span>
                      {selected && <Check className="w-4 h-4 text-orange-600 flex-shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{t.blurb}</p>
                  </button>
                  <Button
                    type="button" size="sm" variant="ghost" className="h-7 self-start px-2 text-xs text-slate-600"
                    onClick={() => setPreview(preview === t.id ? null : t.id)}
                  >
                    {preview === t.id ? <><EyeOff className="w-3.5 h-3.5 mr-1" />Hide</> : <><Eye className="w-3.5 h-3.5 mr-1" />Read it</>}
                  </Button>
                  {preview === t.id && (
                    <pre className="max-h-56 overflow-y-auto rounded bg-slate-50 p-2 text-[10px] leading-relaxed whitespace-pre-wrap text-slate-700">
                      {readablePreview(t.template)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>

          <div className={`rounded-lg border p-3 space-y-3 ${source === 'uploaded' ? 'border-orange-500 ring-1 ring-orange-500 bg-orange-50/40' : 'border-slate-200'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-sm flex items-center gap-2">
                  Use my own contract
                  {source === 'uploaded' && <Check className="w-4 h-4 text-orange-600" />}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">Upload a PDF or text file, or paste your wording. The file is kept private to you.</p>
              </div>
              <div className="flex items-center gap-2">
                {source !== 'uploaded' && (
                  <Button type="button" size="sm" variant="outline" onClick={() => { setSource('uploaded'); setNotice(''); }}>
                    Use my own
                  </Button>
                )}
                <label className="inline-flex">
                  <input type="file" accept=".pdf,.txt,.md" className="hidden" onChange={onUpload} disabled={busy === 'upload'} />
                  <Button asChild size="sm" variant="outline">
                    <span className="cursor-pointer">
                      {busy === 'upload' ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1" />}
                      Upload file
                    </span>
                  </Button>
                </label>
              </div>
            </div>

            {source === 'uploaded' && (
              <>
                {fileName && <p className="text-xs text-slate-500">File: {fileName}</p>}
                <div>
                  <Label className="text-xs">Contract name</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="My estate sale agreement" />
                </div>
                <div>
                  <Label className="text-xs">Contract wording</Label>
                  <Textarea
                    rows={12}
                    className="font-mono text-[11px] leading-relaxed"
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    placeholder="Paste your contract wording here."
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Type any of these where a sale's own facts should appear and we fill them in:{' '}
                    {CONTRACT_MERGE_FIELDS.map(f => f.token).join(' ')}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={save} disabled={!!busy || !agreed} className="bg-orange-600 hover:bg-orange-700">
              {busy === 'save' ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
              Save my contract
            </Button>
            {notice && <span className="text-sm text-slate-600">{notice}</span>}
          </div>

          <p className="text-[11px] text-slate-500">
            EstateSalen only fills in facts it already holds and leaves anything missing as a blank line. EstateSalen
            accepts zero liability for the contract you choose or upload: have your attorney review it before it is
            signed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}