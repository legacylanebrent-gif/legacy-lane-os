import React from 'react';

export default function StepFlowToggle({ ignore, onChange }) {
  return (
    <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
      <input
        type="checkbox"
        checked={ignore}
        onChange={e => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-cyan-600"
      />
      <span>
        <span className="block font-semibold">Ignore Suggested Step Flow</span>
        <span className="text-slate-500">Opens every step, even if earlier ones are not finished.</span>
      </span>
    </label>
  );
}