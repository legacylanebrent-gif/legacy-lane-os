import { base44 } from '@/api/base44Client';
import { normalizeCity } from '@/utils/areaFilter';

// A visitor's travel area is saved on their profile as three lists plus the
// flattened result the search uses:
//   states            - states they added ("NJ")
//   counties          - whole counties they added ("Monmouth|NJ")
//   cities            - single cities they added ("Freehold|NJ")
//   allowed_states    - states with nothing narrowed inside them (whole state)
//   allowed_city_keys - every city the counties and cities above cover
export const EMPTY_TRAVEL_AREAS = { states: [], counties: [], cities: [] };

export const countyKey = (county, state) => `${county}|${state}`;
export const cityKey = (city, state) => `${city}|${state}`;
export const splitKey = (key = '') => {
  const [name, state] = key.split('|');
  return { name: name || '', state: state || '' };
};

export async function fetchCounties(state) {
  const page = await base44.entities.HousioMicroTerritory.filter({ state }, { limit: 500 });
  const rows = page.items || page;
  return [...new Set(rows.map((r) => r.county).filter(Boolean))].sort();
}

export async function fetchCities(state, county) {
  const page = await base44.entities.HousioMicroTerritory.filter({ state, county }, { limit: 200 });
  const rows = page.items || page;
  const names = new Set();
  rows.forEach((row) => {
    (row.cities_geo_json || []).forEach((c) => c.city && names.add(c.city));
    (row.cities_json || []).forEach((c) => typeof c === 'string' && names.add(c));
  });
  return [...names].sort();
}

// Turn the picker selection into the shape the home search reads.
export function buildTravelAreas(selection, citiesByCounty = {}) {
  const allowed = new Set();

  (selection.counties || []).forEach((key) => {
    const { state } = splitKey(key);
    (citiesByCounty[key] || []).forEach((city) => allowed.add(`${normalizeCity(city)}|${state}`));
  });

  (selection.cities || []).forEach((key) => {
    const { name, state } = splitKey(key);
    allowed.add(`${normalizeCity(name)}|${state}`);
  });

  const narrowed = new Set([...(selection.counties || []), ...(selection.cities || [])].map((k) => splitKey(k).state));
  const allowed_states = (selection.states || []).filter((state) => !narrowed.has(state));

  return {
    states: selection.states || [],
    counties: selection.counties || [],
    cities: selection.cities || [],
    allowed_states,
    allowed_city_keys: [...allowed],
  };
}