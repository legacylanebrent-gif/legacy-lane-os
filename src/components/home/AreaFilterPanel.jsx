import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, SlidersHorizontal, RotateCcw, ArrowRight } from 'lucide-react';
import { DIRECTIONS, activeAreaFilterCount, travelAreaSummary } from '@/utils/areaFilter';

function Chip({ label, count, off, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        off
          ? 'border-slate-600 bg-slate-700/60 text-slate-500 line-through'
          : 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
      }`}
    >
      {label}
      {typeof count === 'number' && <span className="text-[10px] opacity-70">({count})</span>}
    </button>
  );
}

// Collapsible area controls for the home search: which direction the visitor will
// travel, and which states / cities they want left out of the map and results.
export default function AreaFilterPanel({ filters, onChange, options, hasLocation, travelAreas }) {
  const [open, setOpen] = useState(false);
  const count = activeAreaFilterCount(filters);
  const states = options?.states || [];
  const cities = options?.cities || [];
  const travel = travelAreaSummary(travelAreas);
  const travelCount = travel.cities + travel.states;

  const toggleState = (value) => {
    const current = filters.excludedStates || [];
    onChange({
      ...filters,
      excludedStates: current.includes(value) ? current.filter((s) => s !== value) : [...current, value],
    });
  };

  const toggleCity = (value) => {
    const current = filters.excludedCities || [];
    onChange({
      ...filters,
      excludedCities: current.includes(value) ? current.filter((c) => c !== value) : [...current, value],
    });
  };

  return (
    <div className="text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-white/20 bg-white/10 backdrop-blur px-3 py-2 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-cyan-300" />
          Refine by area
          {count > 0 && (
            <span className="rounded-full bg-cyan-500 text-slate-900 text-[11px] font-bold px-1.5 py-0.5">
              {count}
            </span>
          )}
        </span>
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-2 rounded-lg border border-white/20 bg-slate-800/70 backdrop-blur px-3 py-3 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-400 mb-1.5">
              Which way will you travel?
            </p>
            {hasLocation ? (
              <div className="flex flex-wrap gap-1.5">
                {DIRECTIONS.map((dir) => (
                  <Chip
                    key={dir.value}
                    label={dir.label}
                    off={(filters.direction || 'any') !== dir.value}
                    onClick={() => onChange({ ...filters, direction: dir.value })}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Set your location above to choose a travel direction.
              </p>
            )}
          </div>

          {states.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-400 mb-1.5">
                States in range — tap to leave out
              </p>
              <div className="flex flex-wrap gap-1.5">
                {states.map((s) => (
                  <Chip
                    key={s.value}
                    label={s.value}
                    count={s.count}
                    off={(filters.excludedStates || []).includes(s.value)}
                    onClick={() => toggleState(s.value)}
                  />
                ))}
              </div>
            </div>
          )}

          {cities.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-400 mb-1.5">
                Cities in range — tap the ones you'll skip
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                {cities.map((c) => (
                  <Chip
                    key={c.value}
                    label={c.value}
                    count={c.count}
                    off={(filters.excludedCities || []).includes(c.value)}
                    onClick={() => toggleCity(c.value)}
                  />
                ))}
              </div>
            </div>
          )}

          {count > 0 && (
            <button
              type="button"
              onClick={() =>
                onChange({ direction: 'any', excludedStates: [], excludedCities: [] })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              <RotateCcw className="w-3 h-3" /> Clear area filters
            </button>
          )}

          <div className="border-t border-white/15 pt-2.5 space-y-1">
            {travelCount > 0 && (
              <p className="text-[11px] text-cyan-200">
                Your profile travel area is applied — {travel.cities} cit
                {travel.cities === 1 ? 'y' : 'ies'}
                {travel.states > 0
                  ? ` plus ${travel.states} whole state${travel.states === 1 ? '' : 's'}`
                  : ''}
                .
              </p>
            )}
            <Link
              to="/MyProfile?tab=travel_area"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 underline"
            >
              Set every city &amp; county you'll travel to in your profile
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}