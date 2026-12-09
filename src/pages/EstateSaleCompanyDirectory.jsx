import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import UniversalHeader from '@/components/layout/UniversalHeader';
import ClaimCompanyModal from '@/components/operators/ClaimCompanyModal';
import ContactCompanyModal from '@/components/operators/ContactCompanyModal';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Search, MapPin, Building2, Phone, Globe, Star, ArrowLeft, Loader2, Navigation, MessageSquare, Mail, MessageCircle } from 'lucide-react';
import { US_STATES } from '@/components/data/USStates';
import SharedFooter from '@/components/layout/SharedFooter';
import { formatPhone } from '@/utils/formatPhone';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const STATE_CENTERS = {
  AL: [32.8, -86.8], AK: [64.2, -153.4], AZ: [34.3, -111.1], AR: [34.8, -92.2], CA: [36.8, -119.4],
  CO: [39.0, -105.5], CT: [41.6, -72.7], DE: [39.0, -75.5], DC: [38.9, -77.0], FL: [27.8, -81.6],
  GA: [32.9, -83.4], HI: [20.8, -156.3], ID: [44.1, -114.5], IL: [40.0, -89.2], IN: [39.8, -86.1],
  IA: [42.0, -93.2], KS: [38.5, -98.4], KY: [37.7, -84.8], LA: [31.2, -91.8], ME: [44.7, -69.4],
  MD: [39.0, -76.8], MA: [42.2, -71.5], MI: [44.3, -85.4], MN: [46.4, -93.1], MS: [32.7, -89.7],
  MO: [38.4, -92.3], MT: [46.9, -110.4], NE: [41.5, -99.9], NV: [38.5, -117.1], NH: [43.5, -71.6],
  NJ: [40.1, -74.5], NM: [34.4, -106.1], NY: [42.2, -74.9], NC: [35.6, -79.4], ND: [47.5, -100.5],
  OH: [40.4, -82.8], OK: [35.6, -96.9], OR: [44.1, -120.5], PA: [40.9, -77.8], RI: [41.7, -71.5],
  SC: [33.8, -80.9], SD: [44.4, -100.2], TN: [35.9, -86.3], TX: [31.1, -97.6], UT: [39.3, -111.1],
  VT: [44.0, -72.7], VA: [37.8, -79.5], WA: [47.4, -120.5], WV: [38.5, -80.6], WI: [44.3, -89.6],
  WY: [43.1, -107.6],
};

function stripHtml(str) {
  if (!str) return str;
  return str.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

function isJunkEmail(email) {
  if (!email) return false;
  const lower = email.toLowerCase();
  return lower.endsWith('@estatesales.net') || lower.endsWith('@estatesales.org');
}
function cleanEmailFn(record) {
  return isJunkEmail(record.email) ? { ...record, email: '' } : record;
}

// A company is a real EstateSalen subscriber only if it has an active subscription
// or has been claimed by a registered EstateSalen user. Scraped package_type /
// membership_tier fields come from EstateSales.net / EstateSales.org and do NOT
// represent an EstateSalen subscription.
function isEstateSalenSubscriber(op) {
  return op.subscription_status === 'active' || op.subscription_status === 'free_trial' || !!op.claimed_by_user_id;
}

function isPaidSubscriber(op) {
  return isEstateSalenSubscriber(op);
}

function isElite(op) {
  return isEstateSalenSubscriber(op);
}

function tierRank(op) {
  if (isEstateSalenSubscriber(op)) return 4;
  return 0;
}

export default function EstateSaleCompanyDirectory() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedState, setSelectedState] = useState(null);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stateCounts, setStateCounts] = useState({});
  const [contactingOperator, setContactingOperator] = useState(null);
  const [autoLocated, setAutoLocated] = useState(false);

  useEffect(() => {
    base44.auth.isAuthenticated().then(authed => {
      setIsAuthenticated(authed);
      if (authed) {
        base44.auth.me().then(u => {
          setCurrentUser(u);
          // Signed-in visitors land on their own area first; they can look elsewhere.
          const st = (u?.business_address_state || u?.state || u?.address_state || '').toUpperCase();
          if (st && st.length === 2) {
            setSelectedState(st);
            setAutoLocated(true);
            const county = u?.county || u?.business_address_county || '';
            if (county) setSearchQuery(county);
          }
        }).catch(() => {});
      }
    });
    loadAllCompanies();
  }, []);

  const loadAllCompanies = async () => {
    setLoading(true);
    try {
      // Pull from the MasterOperatorDirectory, which is already phone-deduplicated
      // across FutureEstateOperator, EstatesalesOrgOperator & FutureOperatorLead
      // by the buildMasterOperatorDirectory job. No client-side dedup needed here.
      const BATCH_SIZE = 500;
      const MAX_BATCHES = 30; // ~15k records cap
      const batches = await Promise.all(
        Array.from({ length: MAX_BATCHES }, (_, i) =>
          base44.entities.MasterOperatorDirectory.list('-created_date', BATCH_SIZE, i * BATCH_SIZE).catch(() => [])
        )
      );
      const all = batches.flat().filter(Boolean).map(cleanEmailFn);

      const counts = {};
      all.forEach(op => {
        const state = stripHtml(op.state);
        if (state && state.length === 2) counts[state] = (counts[state] || 0) + 1;
      });
      setStateCounts(counts);
      setOperators(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectState = (stateCode) => {
    setSelectedState(stateCode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToStates = () => {
    setSelectedState(null);
    setSearchQuery('');
  };

  const displayedOperators = useMemo(() => {
    if (!selectedState) return [];
    let list = operators.filter(op => stripHtml(op.state) === selectedState);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(op =>
        stripHtml(op.company_name)?.toLowerCase().includes(q) ||
        stripHtml(op.city)?.toLowerCase().includes(q) ||
        stripHtml(op.county)?.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      const tierDiff = tierRank(b) - tierRank(a);
      if (tierDiff !== 0) return tierDiff;
      return stripHtml(a.company_name || '').localeCompare(stripHtml(b.company_name || ''));
    });

    return list;
  }, [operators, selectedState, searchQuery]);

  const eliteOperators = useMemo(() => displayedOperators.filter(isElite), [displayedOperators]);
  const unpaidOperators = useMemo(() => displayedOperators.filter(op => !isPaidSubscriber(op)), [displayedOperators]);
  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return US_STATES.filter(s => stateCounts[s.code]);
    return US_STATES.filter(s =>
      stateCounts[s.code] && (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
    );
  }, [stateCounts, searchQuery]);
  const stateName = useMemo(() => US_STATES.find(s => s.code === selectedState)?.name || selectedState, [selectedState]);
  const stateCenter = useMemo(() => STATE_CENTERS[selectedState] || [39.8, -98.6], [selectedState]);
  const mapZoom = useMemo(() => selectedState === 'AK' || selectedState === 'CA' || selectedState === 'TX' ? 5 : 7, [selectedState]);
  const mapMarkers = useMemo(() => {
    // Businesses sharing a city geocode to identical coordinates, which stacks
    // their pins on top of each other so only the topmost is clickable. Spread
    // co-located pins with a small deterministic offset so every business gets
    // its own visible, clickable marker.
    const base = displayedOperators.filter(op => op.lat && op.lng).slice(0, 200);
    const coordCount = {};
    base.forEach(op => {
      const key = `${op.lat.toFixed(4)}|${op.lng.toFixed(4)}`;
      coordCount[key] = (coordCount[key] || 0) + 1;
    });
    const coordIndex = {};
    return base.map(op => {
      const key = `${op.lat.toFixed(4)}|${op.lng.toFixed(4)}`;
      const total = coordCount[key];
      if (total <= 1) return op;
      const idx = coordIndex[key] = (coordIndex[key] || 0) + 1;
      // Arrange duplicates in a small circle around the shared point.
      const angle = (idx / total) * 2 * Math.PI;
      const radius = 0.01; // ~0.01 degrees ≈ ~0.7 miles
      return { ...op, lat: op.lat + Math.sin(angle) * radius, lng: op.lng + Math.cos(angle) * radius };
    });
  }, [displayedOperators]);
  const totalCount = Object.values(stateCounts).reduce((s, c) => s + c, 0);

  const [claimingOperator, setClaimingOperator] = useState(null);

  const OperatorCard = ({ op, featured = false }) => (
    <Card className={`hover:shadow-lg transition-shadow ${featured ? 'border-2 border-yellow-400 bg-gradient-to-br from-yellow-50 to-orange-50' : 'border-slate-200'}`}>
      <CardContent className="p-4">
        {featured && (
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-400" />
            <span className="text-xs font-bold text-yellow-700 uppercase tracking-wide">Featured Company</span>
          </div>
        )}
        <h5 className="font-semibold text-slate-900 text-sm mb-1 leading-tight">{stripHtml(op.company_name)}</h5>
        <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {stripHtml(op.geocoded_city || op.city)}, {stripHtml(op.state)}
          {op.geocoded_zip || op.zip_code ? ` ${op.geocoded_zip || op.zip_code}` : ''}
        </p>
        {op.county && (
          <p className="text-xs text-slate-400 mb-2 flex items-center gap-1">
            <Navigation className="w-3 h-3" />
            {stripHtml(op.geocoded_county || op.county)} County
          </p>
        )}
        <div className="space-y-1">
          {op.phone && isEstateSalenSubscriber(op) && (
            <a href={`tel:${stripHtml(op.phone)}`} className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-cyan-600 transition-colors">
              <Phone className="w-3 h-3" /> {formatPhone(stripHtml(op.phone))}
            </a>
          )}
          {(op.website_url || op.website) && (
            <a href={stripHtml(op.website_url || op.website)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-cyan-600 hover:underline">
              <Globe className="w-3 h-3" /> Website
            </a>
          )}
        </div>
        {/* Direct text/email only for current EstateSalen subscribers */}
        {isEstateSalenSubscriber(op) && (op.phone || op.email) && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {op.phone && (
              <a href={`sms:${stripHtml(op.phone)}`} className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border border-cyan-200 text-cyan-700 hover:bg-cyan-50">
                <MessageSquare className="w-3 h-3" /> Text
              </a>
            )}
            {op.email && (
              <a href={`mailto:${stripHtml(op.email)}`} className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border border-cyan-200 text-cyan-700 hover:bg-cyan-50">
                <Mail className="w-3 h-3" /> Email
              </a>
            )}
          </div>
        )}
        <Button
          size="sm"
          variant="outline"
          className="mt-2 w-full text-xs h-7 gap-1"
          onClick={() => setContactingOperator(op)}
        >
          <MessageCircle className="w-3 h-3" /> Contact
        </Button>
        {isEstateSalenSubscriber(op) ? (
          <Badge className={`mt-2 text-xs ${featured ? 'bg-yellow-100 text-yellow-800 border-yellow-300' : 'bg-cyan-100 text-cyan-800 border-cyan-200'}`}>
            ✓ EstateSalen Member
          </Badge>
        ) : currentUser?.primary_account_type === 'estate_sale_operator' ? (
          <Button size="sm" className="mt-3 w-full text-xs bg-orange-500 hover:bg-orange-600 text-white h-7" onClick={() => setClaimingOperator(op)}>
            Claim My Business
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );

  if (selectedState) {

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-cyan-50">
        <UniversalHeader user={currentUser} isAuthenticated={isAuthenticated} />
        <ClaimCompanyModal operator={claimingOperator} open={!!claimingOperator} onClose={() => setClaimingOperator(null)} />
        <ContactCompanyModal
          operator={contactingOperator}
          open={!!contactingOperator}
          onClose={() => setContactingOperator(null)}
          currentUser={currentUser}
        />

        {/* Hero */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8 sm:py-12 px-4">
          <div className="max-w-7xl mx-auto">
            <button onClick={handleBackToStates} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-6 text-sm">
              <ArrowLeft className="w-4 h-4" /> Back to All States
            </button>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-12 h-12 bg-cyan-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">{selectedState}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl sm:text-4xl font-serif font-bold text-white leading-tight">{stateName} Estate Sale Companies</h1>
                  <p className="text-slate-400 text-sm mt-1">
                    {loading ? 'Loading...' : `${displayedOperators.length.toLocaleString()} companies in directory`}
                  </p>
                </div>
              </div>
              <Button className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white px-6 h-11 text-base whitespace-nowrap" asChild>
                <Link to="/OperatorPackages">
                  + Add My Business
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {autoLocated && (
          <div className="max-w-7xl mx-auto px-4 pt-4">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
              <p className="text-sm text-cyan-900 flex-1">
                Showing companies near you in {stateName}{searchQuery ? ` — ${searchQuery}` : ''}.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="border-cyan-300 text-cyan-800 hover:bg-cyan-100"
                onClick={() => { setAutoLocated(false); setSearchQuery(''); }}
              >
                Look elsewhere
              </Button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="w-10 h-10 animate-spin text-cyan-600" />
          </div>
        ) : (
          <>
            {/* State Map */}
            {mapMarkers.length > 0 && (
              <section className="py-8 px-4 bg-white">
                <div className="max-w-7xl mx-auto">
                  <h2 className="text-xl font-serif font-bold text-slate-900 mb-4">🗺️ {stateName} Company Map</h2>
                  <div className="rounded-2xl overflow-hidden shadow-xl border border-slate-200">
                    <MapContainer center={stateCenter} zoom={mapZoom} style={{ height: '380px', width: '100%' }} className="z-0">
                      <TileLayer
                        attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                      />
                      {mapMarkers.map(op => (
                        <Marker key={op.id} position={[op.lat, op.lng]}>
                          <Popup>
                            <div className="text-sm">
                              <p className="font-bold text-slate-900">{stripHtml(op.company_name)}</p>
                              <p className="text-slate-500">{stripHtml(op.geocoded_city || op.city)}, {stripHtml(op.state)} {stripHtml(op.geocoded_county || op.county || '')}</p>
                              {op.phone && isEstateSalenSubscriber(op) && <p className="text-cyan-700">{formatPhone(op.phone)}</p>}
                            </div>
                          </Popup>
                        </Marker>
                      ))}
                    </MapContainer>
                  </div>
                </div>
              </section>
            )}

            {/* Search Filter */}
            <section className="py-6 px-4 bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto">
                <div className="relative max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search by county, city, or business name..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-9 h-11 bg-white border shadow"
                  />
                </div>
                <p className="text-slate-500 text-xs mt-2">{displayedOperators.length} companies found</p>
              </div>
            </section>

            {/* Verified EstateSalen Members */}
            {eliteOperators.length > 0 && (
              <section className="py-10 px-4 bg-gradient-to-br from-yellow-50 to-orange-50 border-y border-yellow-200">
                <div className="max-w-7xl mx-auto">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6">
                    <Star className="w-6 h-6 text-yellow-500 fill-yellow-400" />
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">Verified EstateSalen Members</h2>
                    <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Active Subscribers</Badge>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {eliteOperators.map(op => <OperatorCard key={op.id} op={op} featured />)}
                  </div>
                </div>
              </section>
            )}

            {/* All Other Companies */}
            <section className="py-10 px-4">
              <div className="max-w-7xl mx-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">
                    All Companies in {stateName}
                  </h2>
                  <Badge variant="outline" className="text-sm">{unpaidOperators.length} unclaimed</Badge>
                </div>

                {unpaidOperators.length === 0 ? (
                  <div className="text-center py-20 text-slate-400">
                    <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No companies found{searchQuery ? ` for "${searchQuery}"` : ''}.</p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {unpaidOperators.map(op => <OperatorCard key={op.id} op={op} />)}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* Footer CTA */}
        <section className="py-12 px-4 bg-slate-800 text-center">
          <h3 className="text-2xl font-serif font-bold text-white mb-3">Is this your company?</h3>
          <p className="text-slate-400 mb-6">Claim your business listing and unlock powerful marketing tools</p>
          <Button className="bg-orange-500 hover:bg-orange-600 text-white px-8 h-11 text-base" asChild>
            <Link to="/OperatorPackages">Get Started</Link>
          </Button>
        </section>

        <SharedFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-cyan-50">
      <UniversalHeader user={currentUser} isAuthenticated={isAuthenticated} />

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-14 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4">
            <Building2 className="w-10 h-10 text-orange-400" />
            <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white leading-tight">Estate Sale Company Directory</h1>
          </div>
          <p className="text-slate-300 text-lg mb-8 max-w-2xl mx-auto">
            {loading ? 'Loading...' : `Browse ${totalCount.toLocaleString()}+ estate sale companies across all 50 states`}
          </p>
          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search by state name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-base bg-white/95 border-0 shadow-xl"
            />
          </div>
        </div>
      </section>

      {/* State Grid */}
      <section className="py-12 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-serif font-bold text-slate-900 mb-2 text-center">📍 Select a State</h2>
          <p className="text-slate-500 text-center mb-8 text-sm">Click any state to view all estate sale companies in that area</p>

          {loading ? (
            <div className="text-center py-20 text-slate-500 text-lg animate-pulse">Loading companies...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {filteredStates.sort((a, b) => a.name.localeCompare(b.name)).map(s => {
                const count = stateCounts[s.code] || 0;
                return (
                  <button
                    key={s.code}
                    onClick={() => handleSelectState(s.code)}
                    className="text-left rounded-xl border-2 border-slate-200 bg-white p-4 transition-all hover:border-cyan-400 hover:bg-cyan-50 hover:shadow-md group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-lg font-bold text-slate-800 group-hover:text-cyan-700">{s.code}</span>
                      <span className="text-xs text-slate-400 group-hover:text-cyan-500">→</span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-tight mb-2">{s.name}</p>
                    <span className="text-xl font-bold text-orange-600">{count.toLocaleString()}</span>
                    <p className="text-xs text-slate-400">companies</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-12 px-4 bg-slate-800 text-center">
        <h3 className="text-2xl font-serif font-bold text-white mb-3">Want to list your company?</h3>
        <p className="text-slate-400 mb-6">Join thousands of estate sale professionals on EstateSalen.com</p>
        <Button className="bg-orange-500 hover:bg-orange-600 text-white px-8 h-11 text-base" asChild>
          <Link to="/OperatorPackages">Get Started</Link>
        </Button>
      </section>

      <SharedFooter />
    </div>
  );
}