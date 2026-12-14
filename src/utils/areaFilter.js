// Area filters decide which sales a visitor is actually willing to travel to.
// A sale record does not store a county, so the areas offered are the states and
// cities that appear in the current search results, plus a travel direction
// measured from the visitor's own location (only heading south, for example).

export const DEFAULT_AREA_FILTERS = { direction: 'any', excludedStates: [], excludedCities: [] };

export const DIRECTIONS = [
  { value: 'any', label: 'Anywhere' },
  { value: 'north', label: 'North' },
  { value: 'east', label: 'East' },
  { value: 'south', label: 'South' },
  { value: 'west', label: 'West' },
];

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

// Compass bearing from one point to another, 0 = north, 90 = east.
export function bearingDegrees(from, to) {
  const dLon = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

// One label per city used both for the chip list and for the exclusion check.
export function cityKey(address = {}) {
  const city = (address.city || '').trim();
  const state = (address.state || '').trim();
  if (!city) return '';
  return state ? `${city}, ${state}` : city;
}

const inDirection = (bearing, direction) => {
  if (direction === 'north') return bearing >= 315 || bearing < 45;
  if (direction === 'east') return bearing >= 45 && bearing < 135;
  if (direction === 'south') return bearing >= 135 && bearing < 225;
  if (direction === 'west') return bearing >= 225 && bearing < 315;
  return true;
};

export function applyAreaFilters(sales, filters = DEFAULT_AREA_FILTERS, userLocation) {
  const direction = filters?.direction || 'any';
  const excludedStates = new Set((filters?.excludedStates || []).map((s) => String(s).toUpperCase()));
  const excludedCities = new Set(filters?.excludedCities || []);

  return sales.filter((sale) => {
    const address = sale.property_address || {};
    if (address.state && excludedStates.has(String(address.state).toUpperCase())) return false;
    const key = cityKey(address);
    if (key && excludedCities.has(key)) return false;
    if (direction === 'any') return true;
    // Sales without coordinates still show — they may be the ZIP matches we can't place.
    if (!userLocation || !sale.location?.lat || !sale.location?.lng) return true;
    return inDirection(bearingDegrees(userLocation, sale.location), direction);
  });
}

// States and cities present in the results, so the visitor can switch off the
// ones they won't drive to. Counts are sales, highest first.
export function areaOptionsFrom(sales = []) {
  const states = new Map();
  const cities = new Map();

  sales.forEach((sale) => {
    const address = sale.property_address || {};
    const state = (address.state || '').trim();
    if (state) {
      const label = state.toUpperCase();
      states.set(label, (states.get(label) || 0) + 1);
    }
    const key = cityKey(address);
    if (key) cities.set(key, (cities.get(key) || 0) + 1);
  });

  const toList = (map) =>
    [...map.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  return { states: toList(states), cities: toList(cities) };
}

export function activeAreaFilterCount(filters = DEFAULT_AREA_FILTERS) {
  const direction = filters?.direction && filters.direction !== 'any' ? 1 : 0;
  return direction + (filters?.excludedStates?.length || 0) + (filters?.excludedCities?.length || 0);
}

// ── Travel area saved on the visitor's profile ──────────────────────────────
// Sources write "Freehold Borough" where a sale says "Freehold", so both sides
// are compared on the plain place name with the municipal suffix removed.
const CITY_SUFFIXES = ['charter township', 'township', 'borough', 'village', 'municipality', 'plantation', 'city', 'town', 'cdp'];

export function normalizeCity(name = '') {
  let value = String(name).toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
  let trimmed = true;
  while (trimmed) {
    trimmed = false;
    for (const suffix of CITY_SUFFIXES) {
      if (value.endsWith(` ${suffix}`)) {
        value = value.slice(0, -(suffix.length + 1)).trim();
        trimmed = true;
      }
    }
  }
  return value;
}

// The key a sale is matched against the profile's travel-area allow list.
export function saleAreaKey(address = {}) {
  const city = normalizeCity(address.city);
  if (!city) return '';
  return `${city}|${String(address.state || '').toUpperCase()}`;
}

export function applyTravelAreas(sales, travelAreas) {
  const allowedStates = new Set((travelAreas?.allowed_states || []).map((s) => String(s).toUpperCase()));
  const allowedCities = new Set(travelAreas?.allowed_city_keys || []);
  if (allowedStates.size === 0 && allowedCities.size === 0) return sales;

  return sales.filter((sale) => {
    const address = sale.property_address || {};
    const state = String(address.state || '').toUpperCase();
    if (state && allowedStates.has(state)) return true;
    const key = saleAreaKey(address);
    // A sale with no city recorded is kept rather than hidden on a guess.
    if (!key) return true;
    return allowedCities.has(key);
  });
}

export function travelAreaSummary(travelAreas) {
  return {
    states: (travelAreas?.allowed_states || []).length,
    cities: (travelAreas?.allowed_city_keys || []).length,
  };
}