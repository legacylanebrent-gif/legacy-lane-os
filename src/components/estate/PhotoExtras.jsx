import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import PhotoDimensions from '@/components/estate/PhotoDimensions';

/** Extra views of one single item, with its measured size. */
export default function PhotoExtras({ photo, gallery: api, disabled }) {
  const input = useRef(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const gallery = api.of(photo);
  const extras = gallery?.photos || [];
  const locked = disabled || working;

  const run = async action => {
    setWorking(true);
    setMessage('');
    try {
      const data = await action();
      setMessage(data.notice || '');
    } catch (error) {
      setMessage(error.response?.data?.error || error.message || 'Could not save.');
    } finally {
      setWorking(false);
    }
  };

  const pick = event => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length) run(() => api.add(photo, files));
  };

  return (
    <div className="space-y-2 px-3 pb-3">
      {extras.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {extras.map((extra, i) => (
            <div key={extra.id} className="relative">
              <a href={extra.url} target="_blank" rel="noopener noreferrer">
                <img src={extra.thumbnail_url} alt={`Extra view ${i + 1}`} className="h-16 w-16 rounded-md object-cover" loading="lazy" />
              </a>
              <button type="button" disabled={locked} aria-label={`Remove extra view ${i + 1}`} onClick={() => window.confirm('Remove this extra photo?') && run(() => api.remove(photo, extra.id))} className="absolute -right-1.5 -top-1.5 rounded-full border border-slate-300 bg-white p-0.5 text-slate-600">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {gallery && <PhotoDimensions gallery={gallery} disabled={locked} onSave={values => run(() => api.saveDimensions(photo, values))} />}
      <button type="button" disabled={locked} onClick={() => input.current.click()} className="inline-flex items-center gap-1.5 rounded border border-teal-500 bg-white px-2.5 py-1.5 text-xs font-medium text-teal-700 disabled:opacity-50">
        {working ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
        {working ? 'Saving…' : "Add Add'l Photos"}
      </button>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
      {message && <p className="text-xs text-amber-700" role="alert">{message}</p>}
    </div>
  );
}