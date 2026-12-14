import React from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';
import { communityEventIcon, storeIcon } from '@/components/maps/mapPins';
import MapPinLegend from '@/components/maps/MapPinLegend';
import SearchRadiusOverlay from '@/components/maps/SearchRadiusOverlay';
import { zoomForRadius } from '@/utils/mapRadiusZoom';

export default function EmptySalesMap({ userLocation, searchRadius, communityEvents, dealerProfiles, onTryLocation }) {
  const center = userLocation ? [userLocation.lat, userLocation.lng] : [39.8283, -98.5795];
  const zoom = userLocation ? zoomForRadius(searchRadius) : 4;

  return (
    <div className="space-y-4">
      {/* The "nothing in range" message sits above the map rather than on top of it,
          so the whole search circle stays visible. */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 px-6 py-5 text-center">
        <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <p className="text-slate-600 text-lg mb-3">
          {userLocation ? `No sales found within ${searchRadius} miles.` : 'No estate sales available.'}
        </p>
        <Button onClick={onTryLocation} className="bg-cyan-600 hover:bg-cyan-700">
          Try Different Location
        </Button>
        <Link to="/ReferCompany" className="block mt-3 text-sm text-slate-500 hover:text-cyan-700 underline">
          Know a company in this area? Refer them →
        </Link>
      </div>

      <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200 bg-white">
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: '420px', width: '100%' }}
          className="z-0"
        >
          <SearchRadiusOverlay center={userLocation ? center : null} radiusMiles={searchRadius} />
          <TileLayer
            attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
          {/* City and road names on top of the imagery, so the area has context. */}
          <TileLayer
            attribution='Labels &copy; Esri'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          />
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