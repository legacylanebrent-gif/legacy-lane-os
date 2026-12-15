import React from 'react';
import { cn } from '@/lib/utils';

const VIEWS = [
  { key: 'month', label: 'Month' },
  { key: 'week', label: 'Week' },
  { key: 'day', label: 'Day' },
];

export default function CalendarViewToggle({ view, onChange }) {
  return (
    <div className="flex items-center gap-1 bg-white rounded-xl p-1 shadow-sm">
      {VIEWS.map(v => (
        <button
          key={v.key}
          type="button"
          onClick={() => onChange(v.key)}
          className={cn(
            'flex-1 text-xs font-medium py-1.5 rounded-lg transition-colors',
            view === v.key ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-orange-50'
          )}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}