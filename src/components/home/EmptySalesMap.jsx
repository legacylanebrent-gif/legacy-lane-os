import React from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';
import { communityEventIcon, storeIcon } from '@/components/maps/mapPins';
import MapPinLegend from '@/components/maps/MapPinLegend';
import SearchRadiusOverlay from '@/components/maps/SearchRadiusOverlay';
import StreetTiles from '@/components/maps/StreetTiles';
import { zoomForRadius } from '@/utils/mapRadiusZoom';

export default function EmptySalesMap({ userLocation, searchRadius, communityEvents, dealerProfiles, onTryLocation, filtersActive = false, onClearFilters }) {
  const center = userLocation ? [userLocation.lat, userLocation.lng] : [39.8283, -98.5795];
  const zoom = userLocation ? zoomForRadius(searchRadius) : 4;

  return (
    <div className="space-y-4">
      {/* The "nothing in range" message sits above the map rather than on top of it,
          so the whole search circle stays visible. */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 px-6 py-5 text-center">
        <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <p className="text-slate-600 text-lg mb-3">
          {userLocation
            ? filtersActive
              ? `No sales within ${searchRadius} miles match your area filters.`
              : `No sales found within ${searchRadius} miles.`
            : 'No estate sales available.'}
        </p>
        <div className="flex flex-col items-center gap-2">
          {filtersActive && onClearFilters && (
            <Button onClick={onClearFilters} variant="outline" className="w-full sm:w-auto">
              Clear area filters
            </Button>
          )}
          <Button onClick={onTryLocation} className="bg-cyan-600 hover:bg-cyan-700 w-full sm:w-auto">
            Try Different Location
          </Button>
        </div>
        <Link to="/ReferCompany" className="block mt-3 text-sm text-slate-500 hover:text-cyan-700 underline">
          Know a company in this area? Refer them →
        </Link>
      </div>

      <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200 bg-white">
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: '420px', width: '100%' }}
          className="z-0 home-sales-map"
          zoomSnap={0.25}
        >
          <SearchRadiusOverlay center={userLocation ? center : null} radiusMiles={searchRadius} rememberZoom />
          <StreetTiles />
          {communityEvents.map(evt =>
            evt.location?.lat && evt.location?.lng && (
              <Marker key={`evt-${evt.id}`} position={[evt.location.lat, evt.location.lng]} icon={communityEventIcon}>
                <Popup>
                  <div className="text-sm">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-violet-600 mb-0.5">
                      {evt.event_type === 'antique_show' ? 'Antique Show' : 'Flea Market'}
                    </span>
                    <p className="font-semibold text-slate-900">{evt.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{evt.property_address?.city}, {evt.property_address?.state}</p>
                  </div>
                </Popup>
              </Marker>
            )
          )}
          {dealerProfiles.map(profile =>
            profile.lat && profile.lng && (
              <Marker key={`dealer-${profile.id}`} position={[profile.lat, profile.lng]} icon={storeIcon}>
                <Popup>
                  <div className="text-sm">
                    <p className="font-semibold text-red-700">{profile.business_name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{profile.city}, {profile.state}</p>
                  </div>
                </Popup>
              </Marker>
            )
          )}
        </MapContainer>
        <MapPinLegend />
      </div>
    </div>
  );
}