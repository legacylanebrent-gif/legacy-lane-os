import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { US_STATES } from '@/components/data/USStates';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, MapPin, Save, RotateCcw } from 'lucide-react';
import StateAreaCard from './StateAreaCard';
import {
  EMPTY_TRAVEL_AREAS,
  countyKey,
  fetchCities,
  fetchCounties,
  buildTravelAreas,
  splitKey,
} from './travelAreaModel';

const stateNameFor = (code) => US_STATES.find((s) => s.code === code)?.name || code;

// Detailed travel-area picker: every state, every county on file, and the cities
// inside each county — not just the places that happen to have a sale today.
export default function TravelAreaTab() {
  const { toast } = useToast();
  const [selection, setSelection] = useState(EMPTY_TRAVEL_AREAS);
  const [countiesByState, setCountiesByState] = useState({});
  const [citiesByCounty, setCitiesByCounty] = useState({});
  const [stateSearch, setStateSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        const saved = me?.travel_areas || {};
        setSelection({
          states: saved.states || [],
          counties: saved.counties || [],
          cities: saved.cities || [],
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Counties for every state the visitor has added.
  useEffect(() => {
    selection.states.forEach((state) => {
      if (countiesByState[state] !== undefined) return;
      setCountiesByState((prev) => ({ ...prev, [state]: null }));
      fetchCounties(state)
        .then((list) => setCountiesByState((prev) => ({ ...prev, [state]: list })))
        .catch(() => setCountiesByState((prev) => ({ ...prev, [state]: [] })));
    });
  }, [selection.states]);

  const ensureCities = async (state, county) => {
    const key = countyKey(county, state);
    if (citiesByCounty[key] !== undefined) return citiesByCounty[key];
    setCitiesByCounty((prev) => ({ ...prev, [key]: null }));
    const list = await fetchCities(state, county);
    setCitiesByCounty((prev) => ({ ...prev, [key]: list }));
    return list;
  };

  const toggleState = (code) => {
    const has = selection.states.includes(code);
    setSelection({
      states: has ? selection.states.filter((s) => s !== code) : [...selection.states, code],
      counties: has ? selection.counties.filter((k) => splitKey(k).state !== code) : selection.counties,
      cities: has ? selection.cities.filter((k) => splitKey(k).state !== code) : selection.cities,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Whole counties are stored as their full city list, because a sale does
      // not carry a county of its own.
      const citiesForCounties = {};
      for (const key of selection.counties) {
        const { name, state } = splitKey(key);
        const cached = citiesByCounty[key];
        citiesForCounties[key] = Array.isArray(cached) ? cached : await fetchCities(state, name);
      }
      const payload = buildTravelAreas(selection, citiesForCounties);
      await base44.auth.updateMe({ travel_areas: payload });
      toast({
        title: 'Travel area saved',
        description: `${payload.allowed_city_keys.length} cities and ${payload.allowed_states.length} whole states will show in your searches.`,
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredStates = US_STATES.filter(
    (s) =>
      !stateSearch ||
      s.name.toLowerCase().includes(stateSearch.toLowerCase()) ||
      s.code.toLowerCase() === stateSearch.toLowerCase()
  );

  const countyCount = selection.counties.length;
  const cityCount = selection.cities.length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="w-4 h-4 text-cyan-600" /> Where will you travel?
          </CardTitle>
          <p className="text-sm text-slate-600">
            Pick whole states, whole counties, or drill into a county for individual cities. When this
            list is filled in, the home search and map show only sales inside it.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="inline-flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading your travel area…
            </p>
          ) : (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                  Add a state
                </p>
                <Input
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder="Search states (New Jersey, NJ…)"
                  className="mb-2"
                />
                {/* No inner scroll box: on a phone the page itself scrolls, so
                    every state, county and city stays reachable. */}
                <div className="flex flex-wrap gap-1.5">
                  {filteredStates.map((s) => {
                    const on = selection.states.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleState(s.code)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          on
                            ? 'border-cyan-600 bg-cyan-100 text-cyan-900'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {on && <span className="mr-1 text-cyan-600">✓</span>}
                        {s.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selection.states.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Your states — narrow each one
                  </p>
                  {selection.states.map((state) => (
                    <StateAreaCard
                      key={state}
                      state={state}
                      stateName={stateNameFor(state)}
                      counties={countiesByState[state]}
                      selectedCounties={selection.counties}
                      selectedCities={selection.cities}
                      citiesByCounty={citiesByCounty}
                      ensureCities={ensureCities}
                      onChange={(patch) =>
                        setSelection((prev) => ({
                          ...prev,
                          ...(typeof patch === 'function' ? patch(prev) : patch),
                        }))
                      }
                      onRemoveState={() => toggleState(state)}
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-600">
                  {selection.states.length === 0
                    ? 'Nothing chosen yet — your searches show every sale in range.'
                    : `${selection.states.length} state${selection.states.length === 1 ? '' : 's'}, ${countyCount} whole count${countyCount === 1 ? 'y' : 'ies'}, ${cityCount} single cit${cityCount === 1 ? 'y' : 'ies'}.`}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setSelection(EMPTY_TRAVEL_AREAS)}
                    disabled={saving || selection.states.length === 0}
                  >
                    <RotateCcw className="w-4 h-4 mr-1" /> Clear
                  </Button>
                  <Button onClick={handleSave} disabled={saving} className="bg-cyan-600 hover:bg-cyan-700">
                    {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
                    Save Travel Area
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}