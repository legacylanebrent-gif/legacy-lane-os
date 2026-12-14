import React, { useState } from 'react';
import { ChevronDown, Loader2, X } from 'lucide-react';
import { countyKey, cityKey, splitKey } from './travelAreaModel';

function Chip({ label, on, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        on
          ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
          : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
      }`}
    >
      {on && <span className="text-cyan-600">✓</span>}
      {label}
    </button>
  );
}

// One state inside the travel-area picker: its counties, and the cities inside
// any county the visitor opens so they can narrow past whole-county coverage.
export default function StateAreaCard({
  state,
  stateName,
  counties,
  selectedCounties,
  selectedCities,
  citiesByCounty,
  ensureCities,
  onChange,
  onRemoveState,
}) {
  const [openCounty, setOpenCounty] = useState(null);

  const toggleCounty = (county) => {
    const key = countyKey(county, state);
    const isOn = selectedCounties.includes(key);
    const countyCities = (citiesByCounty[key] || []).map((c) => cityKey(c, state));
    onChange({
      counties: isOn ? selectedCounties.filter((k) => k !== key) : [...selectedCounties, key],
      cities: isOn ? selectedCities : selectedCities.filter((k) => !countyCities.includes(k)),
    });
  };

  const toggleCity = (county, city) => {
    const key = cityKey(city, state);
    const isOn = selectedCities.includes(key);
    onChange({
      // Picking single cities narrows the county, so the whole county comes off.
      counties: selectedCounties.filter((k) => k !== countyKey(county, state)),
      cities: isOn ? selectedCities.filter((k) => k !== key) : [...selectedCities, key],
    });
  };

  const countyCityKeys = (county) =>
    (citiesByCounty[countyKey(county, state)] || []).map((c) => cityKey(c, state));

  // Grab every city in the open county in one tap, or take them all back off.
  const toggleAllCities = (county) => {
    const keys = countyCityKeys(county);
    const allOn = keys.length > 0 && keys.every((k) => selectedCities.includes(k));
    onChange({
      counties: selectedCounties.filter((k) => k !== countyKey(county, state)),
      cities: allOn
        ? selectedCities.filter((k) => !keys.includes(k))
        : [...new Set([...selectedCities, ...keys])],
    });
  };

  const openCities = (county) => {
    const next = openCounty === county ? null : county;
    setOpenCounty(next);
    if (next) ensureCities(state, county);
  };

  const cityList = openCounty ? citiesByCounty[countyKey(openCounty, state)] : null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {stateName} <span className="text-slate-400 font-normal">({state})</span>
        </p>
        <button
          type="button"
          onClick={onRemoveState}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
        >
          <X className="w-3 h-3" /> Remove
        </button>
      </div>

      {!counties ? (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Loader2 className="w-3 h-3 animate-spin" /> Loading counties…
        </p>
      ) : counties.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">
          No counties on file for {stateName} yet — the whole state stays included.
        </p>
      ) : (
        <>
          <p className="mt-1 text-[11px] text-slate-500">
            Tap a county for all of it, or open one to pick only certain cities.
          </p>
          {(() => {
            const activeCounties = counties.filter((c) => selectedCounties.includes(countyKey(c, state)));
            const otherCounties = counties.filter((c) => !selectedCounties.includes(countyKey(c, state)));
            const cityCountFor = (county) => {
              const key = countyKey(county, state);
              return (selectedCities || []).filter(
                (k) => splitKey(k).state === state && (citiesByCounty[key] || []).includes(splitKey(k).name)
              ).length;
            };
            const countyRow = (county) => {
              const on = selectedCounties.includes(countyKey(county, state));
              const cityCount = cityCountFor(county);
              return (
                <span key={county} className="inline-flex items-center gap-1">
                  <Chip label={county} on={on} onClick={() => toggleCounty(county)} />
                  <button
                    type="button"
                    onClick={() => openCities(county)}
                    className={`rounded-full border px-1.5 py-1 text-[10px] font-medium ${
                      openCounty === county
                        ? 'border-cyan-600 text-cyan-700 bg-cyan-50'
                        : 'border-slate-200 text-slate-500 hover:border-slate-400'
                    }`}
                    title={`Choose cities in ${county}`}
                  >
                    {cityCount > 0 ? (
                      `${cityCount} cities`
                    ) : (
                      <ChevronDown
                        className={`w-3 h-3 transition-transform ${openCounty === county ? 'rotate-180' : ''}`}
                      />
                    )}
                  </button>
                </span>
              );
            };
            return (
              <>
                {/* Whole counties you picked stay on their own lines at the top so
                    the city arrow is never squeezed out on a phone. */}
                {activeCounties.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {activeCounties.map((county) => (
                      <div key={county} className="flex items-center gap-1">
                        {countyRow(county)}
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {otherCounties.map(countyRow)}
                </div>
              </>
            );
          })()}

          {openCounty && (
            <div className="mt-2 rounded-md bg-slate-50 border border-slate-200 p-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Cities in {openCounty}
                </p>
                <div className="flex items-center gap-2">
                  {cityList && cityList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleAllCities(openCounty)}
                      className="rounded-full border border-cyan-600 px-2 py-0.5 text-[10px] font-semibold text-cyan-700 hover:bg-cyan-50"
                    >
                      {countyCityKeys(openCounty).every((k) => selectedCities.includes(k))
                        ? 'Clear all cities'
                        : 'Select all cities'}
                    </button>
                  )}
                  <button type="button" onClick={() => setOpenCounty(null)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {!cityList ? (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="w-3 h-3 animate-spin" /> Loading cities…
                </p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {cityList.map((city) => (
                    <Chip
                      key={city}
                      label={city}
                      on={selectedCities.includes(cityKey(city, state))}
                      onClick={() => toggleCity(openCounty, city)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}