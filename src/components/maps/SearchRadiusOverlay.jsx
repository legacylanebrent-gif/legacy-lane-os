import { useEffect } from 'react';
import { Circle, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';

const METERS_PER_MILE = 1609.34;

/**
 * The search territory, drawn as a circle around the visitor's point of origin.
 *
 * A radius is measured outward in every direction, so "25 miles" reaches 25 miles
 * out from the centre — a circle 50 miles across — and the map is fitted to that
 * circle, so what the visitor sees on screen is exactly the area being searched.
 */
export default function SearchRadiusOverlay({ center, radiusMiles, accent = '#0891b2', rememberZoom = false }) {
  const map = useMap();
  const lat = center ? center[0] : null;
  const lng = center ? center[1] : null;
  const miles = Number(radiusMiles) > 0 ? Number(radiusMiles) : 25;
  const radiusMeters = miles * METERS_PER_MILE;

  useEffect(() => {
    if (lat == null || lng == null) return;
    // The visitor's last zoom wins, unless they have since picked a different radius.
    const saved = rememberZoom ? JSON.parse(localStorage.getItem('homeMapZoom') || 'null') : null;
    if (saved?.miles === miles) {
      map.setView([lat, lng], saved.zoom);
    } else {
      const bounds = L.latLng(lat, lng).toBounds(radiusMeters * 2);
      map.fitBounds(bounds, { padding: [8, 8], animate: true });
    }
  }, [lat, lng, radiusMeters, map]);

  useEffect(() => {
    if (!rememberZoom || lat == null) return;
    const save = () => localStorage.setItem('homeMapZoom', JSON.stringify({ zoom: map.getZoom(), miles }));
    map.on('zoomend', save);
    return () => { map.off('zoomend', save); };
  }, [rememberZoom, lat, miles, map]);

  if (lat == null || lng == null) return null;

  return (
    <>
      <Circle
        center={[lat, lng]}
        radius={radiusMeters}
        pathOptions={{
          color: accent,
          weight: 2,
          opacity: 0.9,
          fillColor: accent,
          fillOpacity: 0.06,
          dashArray: '6 6',
        }}
      />
      <CircleMarker
        center={[lat, lng]}
        radius={5}
        pathOptions={{ color: '#ffffff', weight: 2, fillColor: accent, fillOpacity: 1 }}
      />
    </>
  );
}