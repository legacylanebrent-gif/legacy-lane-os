import { TileLayer } from 'react-leaflet';

/**
 * OpenStreetMap street basemap. Free, no API key, and the licence needs only one
 * short credit line — the single attribution below — instead of a long imagery credit.
 * City, town and road names are part of the tiles, so no separate labels layer is needed.
 */
export default function StreetTiles() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
    />
  );
}