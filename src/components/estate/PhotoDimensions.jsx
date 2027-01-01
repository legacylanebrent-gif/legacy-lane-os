import React, { useEffect, useState } from 'react';

const KEYS = ['width', 'depth', 'height'];
const valuesOf = gallery => ({
  width: gallery?.width || '', depth: gallery?.depth || '', height: gallery?.height || '', unit: gallery?.unit || 'in',
});

/** The dimensions field: filled from the tape measure, editable by the operator. */
export default function PhotoDimensions({ gallery, disabled, onSave }) {
  const [form, setForm] = useState(() => valuesOf(gallery));
  const saved = valuesOf(gallery);
  const changed = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => setForm(valuesOf(gallery)), [gallery]);

  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }));

  return (
    <div className="flex flex-wrap items-end gap-2 text-[11px] text-slate-500">
      {KEYS.map(key => (
        <label key={key} className="capitalize">
          {key}
          <input value={form[key]} onChange={set(key)} inputMode="decimal" className="block w-16 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800" />
        </label>
      ))}
      <select value={form.unit} onChange={set('unit')} aria-label="Unit" className="rounded border border-slate-300 bg-white px-1 py-1 text-xs text-slate-800">
        <option value="in">in</option>
        <option value="cm">cm</option>
      </select>
      {changed && (
        <button type="button" disabled={disabled} onClick={() => onSave(form)} className="rounded bg-cyan-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
          Save size
        </button>
      )}
    </div>
  );
}