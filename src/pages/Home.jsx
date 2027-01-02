import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { awardPoints } from '@/lib/rewardPoints';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { resolveCurrentLocation } from '@/lib/browserLocation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import NotificationsDropdown from '@/components/notifications/NotificationsDropdown';
import ConsumerHeader from '@/components/layout/ConsumerHeader';
import UniversalHeader from '@/components/layout/UniversalHeader';
import SaleRequestModal from '@/components/leads/SaleRequestModal';
import QRCodeScanner from '@/components/checkin/QRCodeScanner';
import RecordPurchaseModal from '@/components/purchase/RecordPurchaseModal';
import LocalVendorSection from '@/components/home/LocalVendorSection';
import MyActivityCards from '@/components/home/MyActivityCards';
import MarketplaceFeatureSection from '@/components/home/MarketplaceFeatureSection';
import RecentBlogPosts from '@/components/home/RecentBlogPosts';
import CoolFindsCommunitySection from '@/components/home/CoolFindsCommunitySection';
import SharedFooter from '@/components/layout/SharedFooter';
import { t } from '@/components/terminology';
import { 
  Search, MapPin, Calendar, Heart, User, LogIn, LogOut, MessageSquare, LayoutDashboard,
  TrendingUp, Home as HomeIcon, DollarSign, Navigation, Bookmark, ShoppingBag, Building2, QrCode, Receipt, ChevronDown, Bell, Settings, Package, Store, Gem
} from 'lucide-react';
import { isSaleAddressVisible } from '@/utils/saleAddressUtils';
import { shouldShowSaleOnFrontend } from '@/components/estate/getSaleDisplayStatus';
import { format } from 'date-fns';

const formatTime12h = (time) => {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const hour = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
};
import { useSEO } from '@/hooks/useSEO';
import { MapContainer, Marker, Popup, AttributionControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

import { communityEventIcon, storeIcon as dealerIcon } from '@/components/maps/mapPins';
import SaleMapPin from '@/components/maps/SaleMapPin';
import MapPinLegend from '@/components/maps/MapPinLegend';
import EmptySalesMap from '@/components/home/EmptySalesMap';
import SearchRadiusOverlay from '@/components/maps/SearchRadiusOverlay';
import StreetTiles from '@/components/maps/StreetTiles';
import { zoomForRadius } from '@/utils/mapRadiusZoom';
import AreaFilterPanel from '@/components/home/AreaFilterPanel';
import {
  DEFAULT_AREA_FILTERS,
  applyAreaFilters,
  applyTravelAreas,
  areaOptionsFrom,
  activeAreaFilterCount,
} from '@/utils/areaFilter';

  const getSaleGridCols = (count) => {
    if (count > 20) return 'grid-cols-3 md:grid-cols-3 lg:grid-cols-3';
    if (count > 5) return 'grid-cols-2 md:grid-cols-2 lg:grid-cols-3';
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
  };

export default function Home() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [nationalFeatured, setNationalFeatured] = useState([]);
  const [localFeatured, setLocalFeatured] = useState([]);
  const [regularSales, setRegularSales] = useState([]);
  const [guestSaleIds, setGuestSaleIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [zipCode, setZipCode] = useState(() => {
    // Load from localStorage on initial render
    return localStorage.getItem('userZipCode') || '';
  });
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [routeSales, setRouteSales] = useState([]);
  const [savedSales, setSavedSales] = useState([]);
  const [operators, setOperators] = useState({});
  const [totalItems, setTotalItems] = useState(0);
  const [totalEstimatedValue, setTotalEstimatedValue] = useState(0);
  const [showSaleRequestModal, setShowSaleRequestModal] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [debugMessage, setDebugMessage] = useState('');
  const [showLocationChangeDialog, setShowLocationChangeDialog] = useState(false);
  const [newLocation, setNewLocation] = useState(null);
  const [userZipCode, setUserZipCode] = useState('');
  const [locating, setLocating] = useState(false);
  const [searchRadius, setSearchRadius] = useState(() => {
    return parseInt(localStorage.getItem('searchRadius') || '25');
  });
  // Opening zoom for the map; the search-territory circle then fits the map to the
  // exact radius the visitor picked.
  const mapZoom = zoomForRadius(searchRadius);
  // Areas the visitor is willing to travel to (direction + states/cities to skip).
  const [areaFilters, setAreaFilters] = useState(() => {
    try {
      return { ...DEFAULT_AREA_FILTERS, ...JSON.parse(localStorage.getItem('areaFilters') || '{}') };
    } catch {
      return DEFAULT_AREA_FILTERS;
    }
  });
  const [areaOptions, setAreaOptions] = useState({ states: [], cities: [] });
  const updateAreaFilters = (next) => {
    setAreaFilters(next);
    localStorage.setItem('areaFilters', JSON.stringify(next));
  };
  const [showDealers, setShowDealers] = useState(true);
  const [dealerProfiles, setDealerProfiles] = useState([]);
  const [communityEvents, setCommunityEvents] = useState([]);
  const [buyoutSales, setBuyoutSales] = useState([]);

  useSEO({
    title: 'EstateSalen.com — Find Estate Sales Near You',
    description: 'Discover amazing estate sales near you. Find, save, and attend estate sales across all 50 states on EstateSalen.com.',
  });

  useEffect(() => {
    checkAuthAndRedirect();
    // Only restore a previously saved location on arrival — the browser's
    // permission prompt is triggered by the "Use My Location" tap instead.
    getUserLocation();
  }, []);

  const checkAuthAndRedirect = async () => {
    try {
      const authenticated = await base44.auth.isAuthenticated();
      setIsAuthenticated(authenticated);
      
      if (authenticated) {
        try {
          const user = await base44.auth.me();
          setCurrentUser(user);
          
          // Load location from user profile first
          if (user.location?.lat && user.location?.lng) {
            setUserLocation(user.location);
          }
        } catch (error) {
          console.error('Error loading user:', error);
        }
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
    } finally {
      setCheckingAuth(false);
      try {
        await loadData();
      } catch (error) {
        console.error('Error loading data:', error);
        setLoading(false);
      }
      loadRoute();
    }
  };

  const loadRoute = () => {
    const route = JSON.parse(localStorage.getItem('estateRoute') || '[]');
    setRouteSales(route);
    const saved = JSON.parse(localStorage.getItem('savedSales') || '[]');
    setSavedSales(saved);
  };

  useEffect(() => {
    organizeSales();
  }, [searchQuery, sales, userLocation, searchRadius, areaFilters, currentUser]);

  // Restore a location the visitor already gave us. We deliberately do NOT ask
  // the browser for its location on page load: mobile browsers suppress that
  // prompt without a tap and can pop up a "could not detect location" error.
  // The hero prompt asks them to tap "Use My Location" instead.
  const getUserLocation = () => {
    const storedLocation = currentUser?.location
      || (localStorage.getItem('userLocation') ? JSON.parse(localStorage.getItem('userLocation')) : null);
    const storedZip = localStorage.getItem('userZipCode');
    if (storedLocation?.lat && storedLocation?.lng) {
      setUserLocation(storedLocation);
    }
    if (storedZip) setUserZipCode(storedZip);
  };

  const handleUpdateLocation = async () => {
    if (newLocation) {
      localStorage.setItem('userLocation', JSON.stringify(newLocation));
      setUserLocation(newLocation);
      
      // Save to user profile if authenticated
      if (currentUser && isAuthenticated) {
        try {
          await base44.auth.updateMe({ location: newLocation });
        } catch (error) {
          console.log('Could not update user location');
        }
      }
      
      setShowLocationChangeDialog(false);
      setNewLocation(null);
    }
  };
  
  const handleKeepOldLocation = () => {
    setShowLocationChangeDialog(false);
    setNewLocation(null);
  };

  // Guest (DIY) sales are individual sellers' sales — the map labels them as sponsored.
  useEffect(() => {
    const ids = (sales || []).map(s => s.id).filter(Boolean).slice(0, 500);
    if (!ids.length) { setGuestSaleIds(new Set()); return; }
    let active = true;
    base44.functions.invoke('guestSaleFlags', { sale_ids: ids })
      .then(res => { if (active) setGuestSaleIds(new Set(res.data?.guest_sale_ids || [])); })
      .catch(error => console.log('Could not load guest sale flags:', error));
    return () => { active = false; };
  }, [sales]);

  const loadData = async () => {
    try {
      console.log('Loading estate sales data...');
      // Load estate sales (public access)
      // Load ALL active & upcoming sales directly from server (no limit — filter by status only)
      const [activeData, upcomingData] = await Promise.all([
        base44.entities.EstateSale.filter({status: 'active'}, '-created_date'),
        base44.entities.EstateSale.filter({status: 'upcoming'}, '-created_date'),
      ]);
      const salesData = [...(activeData || []), ...(upcomingData || [])];
      console.log('Raw sales data:', salesData);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const activeSales = (salesData || []).filter(s => shouldShowSaleOnFrontend(s));
      console.log('Active sales after filter:', activeSales.length);
      
      setSales(activeSales);

      // Calculate real-time stats
      const itemsCount = activeSales.reduce((sum, sale) => sum + (sale.total_items || 0), 0);
      const estimatedValue = activeSales.reduce((sum, sale) => sum + (sale.estimated_value || 0), 0);
      setTotalItems(itemsCount);
      setTotalEstimatedValue(estimatedValue);
      
      // Load Estate Sale Company Owner company names (skip if not authenticated)
      try {
        const authenticated = await base44.auth.isAuthenticated();
        if (authenticated) {
          const users = await base44.entities.User.list();
          const operatorMap = {};
          (users || []).forEach(user => {
            operatorMap[user.id] = user.company_name || user.full_name;
          });
          setOperators(operatorMap);
        }
      } catch (error) {
        console.log('Could not load operators:', error);
      }

      // Load geocoded dealer profiles
      try {
        const profiles = await base44.entities.ResellerProfile.filter({ geocode_status: 'geocoded', is_active: true }, '-created_date', 200);
        setDealerProfiles(profiles || []);
      } catch (error) {
        console.log('Could not load dealer profiles:', error);
      }

      // Load published community events (flea markets, antique shows) for the map
      try {
        const today = new Date().toISOString().split('T')[0];
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const eventData = await base44.entities.CommunityEvent.filter({ status: 'published' }, 'start_date', 200);
        const visibleEvents = (eventData || []).filter(e => {
          if (!e.start_date) return false;
          const eventEnd = e.end_date || e.start_date;
          return e.start_date >= thirtyDaysAgo && eventEnd >= today && e.location?.lat && e.location?.lng;
        });
        setCommunityEvents(visibleEvents);
      } catch (error) {
        console.log('Could not load community events:', error);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      // Set empty data to avoid blank page
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 3959; // Radius of Earth in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const geocodeZipCode = async (zip) => {
    try {
      const zipClean = zip.trim();
      
      if (!/^\d{5}$/.test(zipClean)) {
        setDebugMessage('❌ Enter 5-digit ZIP');
        setTimeout(() => setDebugMessage(''), 3000);
        return;
      }
      
      setDebugMessage(`🔍 Finding ${zipClean}...`);
      
      const response = await fetch(`https://api.zippopotam.us/us/${zipClean}`);
      
      if (!response.ok) {
        setDebugMessage('❌ ZIP not found');
        setTimeout(() => setDebugMessage(''), 3000);
        return;
      }
      
      const data = await response.json();
      
      if (data.places && data.places[0]) {
        const place = data.places[0];
        const userLoc = {
          lat: parseFloat(place.latitude),
          lng: parseFloat(place.longitude)
        };
        
        setUserLocation(userLoc);
        setUserZipCode(zipClean);
        localStorage.setItem('userZipCode', zipClean);
        localStorage.setItem('userLocation', JSON.stringify(userLoc));
        
        if (currentUser && isAuthenticated) {
          try {
            await base44.auth.updateMe({ location: userLoc });
          } catch (error) {
            console.log('Could not save to profile');
          }
        }
        
        setDebugMessage(`✅ Showing sales near ${zipClean}`);
        setTimeout(() => setDebugMessage(''), 3000);
      } else {
        setDebugMessage('❌ ZIP not found');
        setTimeout(() => setDebugMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error geocoding zip:', error);
      setDebugMessage('❌ Try again');
      setTimeout(() => setDebugMessage(''), 3000);
    }
  };

  const getGoogleMapsKey = async () => {
    try {
      const response = await base44.functions.invoke('getConfig', {});
      return response.data.GOOGLE_MAPS_API_KEY;
    } catch (error) {
      return '';
    }
  };

  const handleZipSearch = () => {
    if (zipCode.trim()) {
      geocodeZipCode(zipCode.trim());
    }
  };

  const handleUseMyLocation = async () => {
    if (userLocation) {
      // Already have location, re-organize
      organizeSales();
      return;
    }
    if (locating) return;
    setLocating(true);
    try {
      const resolved = await resolveCurrentLocation();
      if (!resolved) {
        alert('Unable to get your location. Please try entering a ZIP code.');
        return;
      }

      const userLoc = { lat: resolved.lat, lng: resolved.lng };
      setUserLocation(userLoc);

      // Save to localStorage and profile
      localStorage.setItem('userLocation', JSON.stringify(userLoc));
      if (currentUser && isAuthenticated) {
        try {
          await base44.auth.updateMe({ location: userLoc });
        } catch (error) {
          console.log('Could not save location to profile');
        }
      }

      // Use the ZIP that came with the fix, otherwise look it up from the coordinates
      if (resolved.zip) {
        setUserZipCode(resolved.zip);
        localStorage.setItem('userZipCode', resolved.zip);
        return;
      }

      try {
        const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${userLoc.lat},${userLoc.lng}&key=${await getGoogleMapsKey()}`);
        const data = await response.json();
        if (data.results && data.results[0]) {
          const addressComponents = data.results[0].address_components;
          const zipComponent = addressComponents.find(c => c.types.includes('postal_code'));
          if (zipComponent) {
            const zip = zipComponent.long_name.match(/^\d{5}/);
            if (zip) {
              const zipCodeValue = zip[0];
              setUserZipCode(zipCodeValue);
              localStorage.setItem('userZipCode', zipCodeValue);
            }
          }
        }
      } catch (error) {
        console.log('Could not get zip code from location');
      }
    } finally {
      setLocating(false);
    }
  };

  const handleAddToRoute = (e, saleId) => {
    e.preventDefault();
    e.stopPropagation();
    const route = JSON.parse(localStorage.getItem('estateRoute') || '[]');
    if (route.includes(saleId)) {
      const updated = route.filter(id => id !== saleId);
      localStorage.setItem('estateRoute', JSON.stringify(updated));
      setRouteSales(updated);
    } else {
      route.push(saleId);
      localStorage.setItem('estateRoute', JSON.stringify(route));
      setRouteSales(route);
    }
  };

  const handleGetDirections = (e, sale) => {
    e.preventDefault();
    e.stopPropagation();
    if (sale.property_address) {
      const address = `${sale.property_address.street}, ${sale.property_address.city}, ${sale.property_address.state} ${sale.property_address.zip}`;
      window.open(`https://maps.google.com/maps?daddr=${encodeURIComponent(address)}`, '_blank');
    }
  };

  const handleAddToCalendar = async (e, sale) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) { base44.auth.redirectToLogin(window.location.href); return; }
    try {
      const userData = await base44.auth.me();
      const addr = sale.property_address ? `${sale.property_address.street || ''}, ${sale.property_address.city || ''}, ${sale.property_address.state || ''} ${sale.property_address.zip || ''}`.trim() : '';
      const existing = await base44.entities.UserCalendarEntry.filter({ user_id: userData.id, sale_id: sale.id });
      if (existing.length === 0) {
        const entry = await base44.entities.UserCalendarEntry.create({
          user_id: userData.id, sale_id: sale.id, sale_title: sale.title || '',
          sale_operator_name: sale.operator_name || '', sale_address: addr,
          sale_dates: sale.sale_dates || [], added_date: new Date().toISOString(),
        });
        // Only award points on first add — not on re-clicking the same sale
        try {
          const res = await base44.functions.invoke('completeRewardAction', { action_id: 'add_calendar', reference_id: entry?.id, notes: `Added ${sale.title} to calendar` });
          if (res.data?.success && res.data?.message) { setDebugMessage(res.data.message); setTimeout(() => setDebugMessage(''), 4000); }
        } catch (e) { /* silent */ }
      }
    } catch (e) { /* silent */ }
    window.location.href = createPageUrl('MyCalendar') + '?added=' + sale.id;
  };

  const handleSaveSale = async (e, saleId) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }

    const saved = JSON.parse(localStorage.getItem('savedSales') || '[]');
    const sale = sales.find(s => s.id === saleId);
    
    if (saved.includes(saleId)) {
      const updated = saved.filter(id => id !== saleId);
      localStorage.setItem('savedSales', JSON.stringify(updated));
      setSavedSales(updated);
      setDebugMessage('❌ Removed from favorites');
      setTimeout(() => setDebugMessage(''), 3000);
      
      // Remove connection
      if (currentUser && sale?.operator_id) {
        try {
          const connections = await base44.entities.Connection.filter({
            connected_user_id: currentUser.id,
            account_owner_id: sale.operator_id,
            source: saleId
          });
          if (connections.length > 0) {
            await base44.entities.Connection.delete(connections[0].id);
            setDebugMessage('❌ Connection removed');
            setTimeout(() => setDebugMessage(''), 3000);
          }
        } catch (error) {
          setDebugMessage('⚠️ Error removing connection');
          setTimeout(() => setDebugMessage(''), 3000);
        }
      }
    } else {
      saved.push(saleId);
      localStorage.setItem('savedSales', JSON.stringify(saved));
      setSavedSales(saved);
      setDebugMessage('✅ Added to favorites (localStorage)');
      
      // Update save count
      if (sale) {
        try {
          await base44.entities.EstateSale.update(saleId, {
            saves: (sale.saves || 0) + 1
          });
          setDebugMessage('✅ Save count updated');
        } catch (error) {
          setDebugMessage('⚠️ Could not update save count');
        }
      }
      
      // Create connection
      if (currentUser && sale?.operator_id) {
        try {
          const connectionData = {
            account_owner_id: sale.operator_id,
            account_owner_type: 'estate_sale_operator',
            connected_user_id: currentUser.id,
            connected_user_name: currentUser.display_name,
            connected_user_email: currentUser.email,
            connected_user_phone: currentUser.phone || '',
            connection_type: 'favorite',
            source: saleId
          };
          setDebugMessage(`🔄 Creating connection... User: ${currentUser.id}, operator: ${sale.operator_id}`);
          const favorite = await base44.entities.Connection.create(connectionData);
          awardPoints('save_sale', { referenceId: favorite?.id, notes: `Saved ${sale.title || 'a sale'}` });
          setDebugMessage('✅ Connection created successfully!');
          setTimeout(() => setDebugMessage(''), 5000);
        } catch (connError) {
          setDebugMessage(`❌ Connection error: ${connError.message}`);
          setTimeout(() => setDebugMessage(''), 5000);
        }
      } else {
        setDebugMessage(`⚠️ Missing: User=${!!currentUser}, Estate Sale Company Owner=${sale?.operator_id}`);
        setTimeout(() => setDebugMessage(''), 5000);
      }
    }
  };

  const organizeSales = () => {
    let allSales = [...sales];

    // Add distance to all sales if location is available
    if (userLocation) {
      allSales = allSales.map(sale => {
        if (sale.location && sale.location.lat && sale.location.lng) {
          const distance = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            sale.location.lat,
            sale.location.lng
          );
          return { ...sale, distance };
        }
        return { ...sale, distance: null };
      });
    }

    // Apply search filter if present
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      allSales = allSales.filter(sale =>
        sale.title?.toLowerCase().includes(query) ||
        sale.property_address?.city?.toLowerCase().includes(query) ||
        sale.property_address?.state?.toLowerCase().includes(query) ||
        sale.property_address?.zip?.includes(query) ||
        sale.categories?.some(cat => cat.toLowerCase().includes(query))
      );
    }

    // The travel area saved on the visitor's profile (Profile → Travel Area) is
    // applied first, so sales outside it never reach the map or the results.
    allSales = applyTravelAreas(allSales, currentUser?.travel_areas);

    // Area filters: direction from home plus states/cities the visitor skips.
    // The chip lists come from the sales in range, so hiding a place never
    // removes it from the list the visitor uses to turn it back on.
    setAreaOptions(
      areaOptionsFrom(
        userLocation ? allSales.filter(s => s.distance === null || s.distance < searchRadius) : allSales
      )
    );
    allSales = applyAreaFilters(allSales, areaFilters, userLocation);

    // Filter by distance if location available
    const filterByDistance = (salesList) => {
      if (userLocation) {
        const withDistance = salesList
          .filter(s => s.distance !== null && s.distance < searchRadius)
          .sort((a, b) => a.distance - b.distance);
        
        // Also include sales without location data if they match the zip code
        const withoutLocation = salesList
          .filter(s => s.distance === null && userZipCode && s.property_address?.zip?.includes(userZipCode));
        
        return [...withDistance, ...withoutLocation];
      }
      return salesList;
    };

    // Only show active/upcoming sales on frontend (hide draft and completed by date)
    const visibleSales = allSales.filter(s => shouldShowSaleOnFrontend(s));
    
    // A locally featured sale is active only while its sale dates haven't all passed
    const now = new Date();
    const isLocalFeaturedActive = (s) => {
      if (!s.local_featured) return false;
      // If the sale has dates, expire local featured once the last sale end time has passed
      if (s.sale_dates && s.sale_dates.length > 0) {
        const allPast = s.sale_dates.every(saleDate => {
          const [year, month, day] = saleDate.date.split('-');
          const saleEnd = new Date(
            parseInt(year), parseInt(month) - 1, parseInt(day),
            parseInt(saleDate.end_time?.split(':')[0] ?? 23),
            parseInt(saleDate.end_time?.split(':')[1] ?? 59)
          );
          return now > saleEnd;
        });
        if (allPast) return false;
      }
      return true;
    };

    // Separate into categories — local featured shows even without user location
    const national = filterByDistance(visibleSales.filter(s => s.national_featured));
    const local = userLocation
      ? filterByDistance(visibleSales.filter(s => !s.national_featured && isLocalFeaturedActive(s)))
      : visibleSales.filter(s => !s.national_featured && isLocalFeaturedActive(s));
    // Locally featured sales also appear in the regular sales grid (they show in both sections)
    const regular = filterByDistance(visibleSales.filter(s => !s.national_featured));

    // Buyout sales (for reseller view)
    const buyouts = filterByDistance(visibleSales.filter(s => s.sale_type === 'buyout_or_cleanout'));

    setNationalFeatured(national);
    setLocalFeatured(local);
    setRegularSales(regular);
    setBuyoutSales(buyouts);
  };

  if (checkingAuth || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-600 text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Debug Message Banner */}
      {debugMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-slate-900 text-white px-6 py-3 rounded-lg shadow-2xl border-2 border-orange-500 max-w-xl">
          <p className="text-sm font-mono">{debugMessage}</p>
        </div>
      )}
      
      <SaleRequestModal 
        open={showSaleRequestModal} 
        onClose={() => setShowSaleRequestModal(false)} 
      />

      {/* Location Change Dialog */}
      <Dialog open={showLocationChangeDialog} onOpenChange={setShowLocationChangeDialog}>
        <DialogContent className="max-w-md">
          <div className="text-center py-4">
            <MapPin className="w-16 h-16 mx-auto text-cyan-600 mb-4" />
            <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">
              Location Changed?
            </h3>
            <p className="text-slate-600 mb-6">
              It looks like you're in a different area than your last visit. Would you like to update your location to see estate sales near you?
            </p>
            <div className="flex gap-3">
              <Button
                onClick={handleKeepOldLocation}
                variant="outline"
                className="flex-1"
              >
                Keep Old Location
              </Button>
              <Button
                onClick={handleUpdateLocation}
                className="flex-1 bg-cyan-600 hover:bg-cyan-700"
              >
                Update Location
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Scanner Modal */}
      {isAuthenticated && (
        <>
          <Dialog open={showQRScanner} onOpenChange={setShowQRScanner}>
            <DialogContent className="max-w-lg">
              <QRCodeScanner
                onScan={async (decodedText) => {
                  try {
                    const [saleId, saleTitle] = decodedText.split(':');

                    const createCheckIn = async (latitude = null, longitude = null) => {
                      try {
                        const checkInData = {
                          check_in_type: 'sale_visit',
                          location_name: saleTitle || 'Estate Sale',
                          location_id: saleId,
                          verified: true,
                          points_earned: 15
                        };

                        if (latitude && longitude) {
                          checkInData.latitude = latitude;
                          checkInData.longitude = longitude;
                        }

                        const checkIn = await base44.entities.CheckIn.create(checkInData);

                        // Award points through the sanctioned server path
                        try {
                          await base44.functions.invoke('completeRewardAction', {
                            action_id: 'checkin_sale',
                            reference_id: checkIn?.id,
                            notes: `QR check-in at ${saleTitle || 'Estate Sale'}`
                          });
                        } catch (rewardErr) {
                          console.error('Reward not recorded:', rewardErr);
                        }

                        setShowQRScanner(false);
                        alert('Check-in successful! Your points were added to My Rewards.');
                      } catch (err) {
                        console.error('Error creating check-in:', err);
                        setShowQRScanner(false);
                        alert('Failed to create check-in');
                      }
                    };

                    if (navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        (position) => createCheckIn(position.coords.latitude, position.coords.longitude),
                        () => createCheckIn()
                      );
                    } else {
                      await createCheckIn();
                    }
                  } catch (error) {
                    console.error('Error processing QR code:', error);
                    setShowQRScanner(false);
                    alert('Failed to process QR code');
                  }
                }}
                onClose={() => setShowQRScanner(false)}
              />
            </DialogContent>
          </Dialog>

          <RecordPurchaseModal
            open={showPurchaseModal}
            onClose={() => setShowPurchaseModal(false)}
            onSuccess={() => {
              alert('Purchase recorded successfully!');
            }}
          />
        </>
      )}

      {/* Header */}
      <UniversalHeader user={currentUser} isAuthenticated={isAuthenticated} />

      {/* Hero Section with Gradient Background */}
      <section className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8 sm:py-16 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE2YzAtMi4yMSAxLjc5LTQgNC00czQgMS43OSA0IDQtMS43OSA0LTQgNC00LTEuNzktNC00ek0yMCA0NGMwLTIuMjEgMS43OS00IDQtNHM0IDEuNzkgNCA0LTEuNzkgNC00IDQtNC0xLjc5LTQtNHoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-20"></div>
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="inline-block mb-6 hidden">
            <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-sm px-4 py-1">
              🎉 {totalItems > 0 ? `${totalItems.toLocaleString()}+ Items` : 'Thousands of Items'} Available Now
            </Badge>
          </div>
          
          <h2 className="text-3xl sm:text-5xl md:text-6xl font-serif font-bold text-white mb-4 leading-tight">
            Discover Sales &<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-cyan-400">Treasures</span> Near You
          </h2>
          <p className="text-sm text-slate-300 mb-8 max-w-2xl mx-auto">
            Search local estate and moving sales as well as local and national online marketplace items
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto space-y-3">
            {/* Zip Code Search */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Enter ZIP code..."
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleZipSearch()}
                  className="pl-9 h-11 shadow-xl w-full bg-white/95 backdrop-blur-sm border-slate-200"
                />
              </div>
              <Button 
                onClick={handleZipSearch}
                className="bg-cyan-500 hover:bg-cyan-600 h-11 px-5 font-semibold shadow-xl whitespace-nowrap"
              >
                Search ZIP
              </Button>
            </div>
            <Button 
              onClick={handleUseMyLocation}
              disabled={locating}
              className="bg-white hover:bg-slate-50 text-slate-900 h-11 w-full font-semibold shadow-xl border-2 border-slate-200"
            >
              {locating ? '📍 Locating…' : '📍 Use My Location'}
            </Button>

            {!userLocation && !locating && (
              <div className="flex items-start gap-2 text-left bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-sm text-slate-200">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-cyan-300" />
                <p>
                  <span className="font-semibold text-white">Location not set.</span>{' '}
                  Tap <span className="font-semibold text-white">Use My Location</span> above and allow access when your browser asks, or search by ZIP code.
                </p>
              </div>
            )}

            {userLocation && (
              <div className="text-sm text-slate-300 text-center bg-slate-800/50 rounded-lg py-2 px-4 backdrop-blur-sm">
                📍 Showing sales within{' '}
                <DropdownMenu>
                  <DropdownMenuTrigger className="underline cursor-pointer hover:text-white font-semibold inline-flex items-center gap-1">
                    {searchRadius} mi <ChevronDown className="w-3 h-3" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center">
                    <DropdownMenuLabel>Search Radius</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {[5, 10, 15, 25, 50, 100].map(r => (
                      <DropdownMenuItem key={r} onClick={() => { setSearchRadius(r); localStorage.setItem('searchRadius', String(r)); }}>
                        {r} miles {r === 25 && '(default)'}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                {' '}of your location
              </div>
            )}

            <AreaFilterPanel
              filters={areaFilters}
              onChange={updateAreaFilters}
              options={areaOptions}
              hasLocation={!!userLocation}
              travelAreas={currentUser?.travel_areas}
            />
          </div>
        </div>
      </section>

      {/* Map Section */}
      {(localFeatured.length > 0 || regularSales.length > 0) && (
        <section className="py-8 sm:py-12 px-2 sm:px-4 bg-slate-50">
          <div className="max-w-7xl mx-auto px-2 sm:px-0">
            <div className="flex items-center justify-center gap-4 mb-6">
              <h3 className="text-3xl font-serif font-bold text-slate-900 text-center">
                🗺️ Sales Near {zipCode ? zipCode : 'You'}
              </h3>
              {(localFeatured.length > 0 || regularSales.length > 0) && (
              <button
                onClick={() => setShowDealers(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  showDealers 
                    ? 'bg-purple-100 text-purple-700 border-purple-300 hover:bg-purple-200' 
                    : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${showDealers ? 'bg-purple-500' : 'bg-slate-400'}`}></span>
                {showDealers ? 'Dealers: ON' : 'Dealers: OFF'}
              </button>
              )}
            </div>
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
              <MapContainer
                center={userLocation ? [userLocation.lat, userLocation.lng] : [39.8283, -98.5795]}
                zoom={userLocation ? mapZoom : 4}
                style={{ height: '500px', width: '100%' }}
                className="z-0 home-sales-map"
                attributionControl={false}
                zoomSnap={0.25}
              >
                {/* Tile credit stays (basemap licence) but without Leaflet's own branding. */}
                <AttributionControl prefix={false} position="bottomright" />
                <SearchRadiusOverlay
                  center={userLocation ? [userLocation.lat, userLocation.lng] : null}
                  radiusMiles={searchRadius}
                  rememberZoom
                />
                <StreetTiles />
                {localFeatured.map(sale => (
                  <SaleMapPin key={`local-${sale.id}`} sale={sale} isGuest={guestSaleIds.has(sale.id)} />
                ))}
                {regularSales.map(sale => (
                  <SaleMapPin key={`sale-${sale.id}`} sale={sale} isGuest={guestSaleIds.has(sale.id)} />
                ))}
                {/* Community events — violet pins (flea markets & antique shows) */}
                {communityEvents.map(evt =>
                  evt.location && evt.location.lat && evt.location.lng && (
                    <Marker key={`evt-${evt.id}`} position={[evt.location.lat, evt.location.lng]} icon={communityEventIcon}>
                      <Popup>
                        <div className="text-sm">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-violet-600 mb-0.5">
                            {evt.event_type === 'antique_show' ? 'Antique Show' : 'Flea Market'}
                          </span>
                          <p className="font-semibold text-slate-900">{evt.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{evt.property_address?.city}, {evt.property_address?.state}</p>
                          {evt.start_date && <p className="text-xs text-slate-500 mt-0.5">{new Date(evt.start_date + 'T00:00:00').toLocaleDateString()}</p>}
                        </div>
                      </Popup>
                    </Marker>
                  )
                )}
                {/* Dealer / Store locations — red pins */}
                {showDealers && dealerProfiles.map(profile =>
                  profile.lat && profile.lng && (
                    <Marker key={`dealer-${profile.id}`} position={[profile.lat, profile.lng]} icon={dealerIcon}>
                      <Popup>
                        <div className="text-sm">
                          <p className="font-semibold text-red-700">{profile.business_name}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{profile.city}, {profile.state}</p>
                          {profile.business_type && (
                            <p className="text-xs text-slate-500 mt-0.5 capitalize">{profile.business_type.replace(/_/g, ' ')}</p>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  )
                )}
              </MapContainer>
              <MapPinLegend />
            </div>
          </div>
        </section>
      )}

      {/* My Activity — shortcuts for signed-in shoppers, a sign-in prompt for guests.
          Shown right under the pin map; when there are no sales nearby the empty-state
          map further down takes its place, so the cards follow that one instead. */}
      {(localFeatured.length > 0 || regularSales.length > 0) && (
        <MyActivityCards isAuthenticated={isAuthenticated} />
      )}

      {/* Quick Stats */}
      <section className="py-16 px-4 bg-white hidden">
      ...
      </section>

      {/* Nationally Featured Sales */}
      {nationalFeatured.length > 0 && (
        <section className="py-8 sm:py-16 px-2 sm:px-4 bg-gradient-to-br from-amber-50 via-orange-50 to-red-50">
          <div className="max-w-7xl mx-auto px-2 sm:px-0">
            <div className="text-center mb-8 sm:mb-12">
              <Badge className="mb-4 bg-orange-600 text-white text-sm px-4 py-1">Premium Featured</Badge>
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 mb-3">
                ⭐ National Spotlight
              </h3>
              <p className="text-xl text-slate-600">Exceptional estate sales from across the country</p>
            </div>

            <div className={`grid ${getSaleGridCols(nationalFeatured.length)} gap-4 sm:gap-6 lg:gap-8`}>
              {nationalFeatured.map(sale => (
                <Link
                  key={sale.id}
                  to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id}
                  className="block group"
                >
                  <Card className="overflow-hidden hover:shadow-2xl transition-all hover:-translate-y-1 border-2 border-orange-300 bg-white">
                    {sale.images && sale.images.length > 0 && (
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={sale.images[0].url || sale.images[0]}
                          alt={sale.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <Badge className="absolute top-3 right-3 bg-orange-600 text-white">
                          National Featured
                        </Badge>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleSaveSale(e, sale.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSaveSale(e, sale.id); }}
                          className="absolute top-3 left-3 bg-white/90 rounded-full p-2 shadow-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          <Heart className={`w-4 h-4 ${savedSales.includes(sale.id) ? 'fill-red-600 text-red-600' : 'text-slate-600'}`} />
                        </span>
                        </div>
                    )}
                    <CardContent className="p-5">
                      <h4 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-orange-600 transition-colors">
                        {sale.title}
                      </h4>
                      
                      {sale.operator_id && (sale.operator_name || operators[sale.operator_id]) && (
                       <span
                         onClick={(e) => { e.stopPropagation(); navigate(createPageUrl('BusinessProfile') + '?id=' + sale.operator_id); }}
                         className="text-sm text-cyan-600 hover:text-cyan-700 font-medium block mb-3 cursor-pointer"
                       >
                         by {sale.operator_name || operators[sale.operator_id]}
                       </span>
                      )}

                      <div className="space-y-2 text-sm">
                       <div className="flex items-start gap-2 text-slate-600">
                         <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                         {isSaleAddressVisible(sale) ? (
                           <span>
                             {sale.property_address?.street && `${sale.property_address.street}, `}
                             {sale.property_address?.city}, {sale.property_address?.state} {sale.property_address?.zip}
                           </span>
                         ) : (
                           <span className="italic text-slate-400 text-xs">Address revealed 24 hrs before sale · {sale.property_address?.city}, {sale.property_address?.state}</span>
                         )}
                       </div>

                       {sale.sale_dates && sale.sale_dates.length > 0 && (
                         <div className="flex items-start gap-2 text-slate-600">
                           <Calendar className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                           <div className="space-y-0.5 text-sm">
                             {sale.sale_dates.map((d, idx) => (
                               <div key={idx} className="flex items-center justify-between gap-2">
                                 <span>{format(new Date(d.date + 'T00:00:00'), 'MMM d, yyyy')}</span>
                                 {d.start_time && (
                                   <span className="text-xs text-slate-500">{d.start_time}{d.end_time ? ` – ${d.end_time}` : ''}</span>
                                 )}
                               </div>
                             ))}
                           </div>
                         </div>
                       )}
                      </div>

                      <div className="mt-4 pt-4 border-t">
                       <div className="flex gap-2">
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToRoute(e, sale.id)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToRoute(e, sale.id); }}
                           className={`inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer ${routeSales.includes(sale.id) ? 'bg-cyan-100 border-cyan-600 text-cyan-700' : ''}`}
                         >
                           <Bookmark className={`w-4 h-4 mr-1 ${routeSales.includes(sale.id) ? 'fill-current' : ''}`} />
                           {routeSales.includes(sale.id) ? 'In Route' : 'Add to Route'}
                         </span>
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToCalendar(e, sale)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToCalendar(e, sale); }}
                           className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer"
                         >
                           <Calendar className="w-4 h-4 mr-1" />
                           Calendar
                         </span>
                       </div>
                      </div>
                      </CardContent>
                      </Card>
                      </Link>
                      ))}
                      </div>
                      </div>
                      </section>
                      )}

                      {/* Locally Featured Sales */}
      {localFeatured.length > 0 && (
        <section className="py-8 sm:py-16 px-2 sm:px-4 bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50">
          <div className="max-w-7xl mx-auto px-2 sm:px-0">
            <div className="text-center mb-8 sm:mb-12">
              <Badge className="mb-4 bg-cyan-600 text-white text-sm px-4 py-1">Local Featured</Badge>
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 mb-3">
                📍 Locally Featured Sales{userZipCode ? ` near ${userZipCode}` : ''}
              </h3>
              <p className="text-lg sm:text-xl text-slate-600">Premium estate sales in your community</p>
            </div>

            <div className={`grid ${getSaleGridCols(localFeatured.length)} gap-4 sm:gap-6 lg:gap-8`}>
              {localFeatured.map(sale => (
                <Link
                  key={sale.id}
                  to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id}
                  className="block group"
                >
                  <Card className="overflow-hidden hover:shadow-2xl transition-all hover:-translate-y-1 border-2 border-cyan-300 bg-white">
                    {sale.images && sale.images.length > 0 && (
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={sale.images[0].url || sale.images[0]}
                          alt={sale.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <Badge className="absolute top-3 right-3 bg-cyan-600 text-white">
                          Local Featured
                        </Badge>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleSaveSale(e, sale.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSaveSale(e, sale.id); }}
                          className="absolute top-3 left-3 bg-white/90 rounded-full p-2 shadow-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          <Heart className={`w-4 h-4 ${savedSales.includes(sale.id) ? 'fill-red-600 text-red-600' : 'text-slate-600'}`} />
                        </span>
                        </div>
                    )}
                    <CardContent className="p-5">
                      <h4 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-cyan-600 transition-colors">
                        {sale.title}
                      </h4>
                      
                      {sale.operator_id && (sale.operator_name || operators[sale.operator_id]) && (
                       <span
                         onClick={(e) => { e.stopPropagation(); navigate(createPageUrl('BusinessProfile') + '?id=' + sale.operator_id); }}
                         className="text-sm text-cyan-600 hover:text-cyan-700 font-medium block mb-3 cursor-pointer"
                       >
                         by {sale.operator_name || operators[sale.operator_id]}
                       </span>
                      )}

                      <div className="space-y-2 text-sm">
                       <div className="flex items-start gap-2 text-slate-600">
                         <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                         {isSaleAddressVisible(sale) ? (
                           <span>
                             {sale.property_address?.street && `${sale.property_address.street}, `}
                             {sale.property_address?.city}, {sale.property_address?.state} {sale.property_address?.zip}
                             {sale.distance !== null && sale.distance !== undefined && (
                               <span className="ml-2 text-xs text-orange-600 font-semibold">
                                 ({sale.distance.toFixed(1)} mi)
                               </span>
                             )}
                           </span>
                         ) : (
                           <span className="italic text-slate-400 text-xs">
                             Address revealed 24 hrs before sale<br />{sale.property_address?.city}, {sale.property_address?.state}
                             {sale.distance !== null && sale.distance !== undefined && (
                               <span className="ml-2 text-orange-600 font-semibold not-italic">({sale.distance.toFixed(1)} mi)</span>
                             )}
                           </span>
                         )}
                       </div>

                       {sale.sale_dates && sale.sale_dates.length > 0 && (
                         <div className="flex items-start gap-2 text-slate-600">
                           <Calendar className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                           <div className="space-y-0.5 text-sm">
                             {sale.sale_dates.map((d, idx) => (
                               <div key={idx} className="flex items-center justify-between gap-2">
                                 <span>{format(new Date(d.date + 'T00:00:00'), 'MMM d, yyyy')}</span>
                                 {d.start_time && (
                                   <span className="text-xs text-slate-500">{formatTime12h(d.start_time)}{d.end_time ? ` – ${formatTime12h(d.end_time)}` : ''}</span>
                                 )}
                               </div>
                             ))}
                           </div>
                         </div>
                       )}
                      </div>

                      <div className="mt-4 pt-4 border-t">
                       <div className="flex gap-2">
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToRoute(e, sale.id)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToRoute(e, sale.id); }}
                           className={`inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer ${routeSales.includes(sale.id) ? 'bg-cyan-100 border-cyan-600 text-cyan-700' : ''}`}
                         >
                           <Bookmark className={`w-4 h-4 mr-1 ${routeSales.includes(sale.id) ? 'fill-current' : ''}`} />
                           {routeSales.includes(sale.id) ? 'In Route' : 'Add to Route'}
                         </span>
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToCalendar(e, sale)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToCalendar(e, sale); }}
                           className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer"
                         >
                           <Calendar className="w-4 h-4 mr-1" />
                           Calendar
                         </span>
                       </div>
                      </div>
                      </CardContent>
                      </Card>
                      </Link>
                      ))}
                      </div>
                      </div>
                      </section>
                      )}

                      {/* Regular Local Sales */}
      <section className="py-8 sm:py-16 px-2 sm:px-4 bg-white">
        <div className="max-w-7xl mx-auto px-2 sm:px-0">
          <div className="text-center mb-8 sm:mb-12">
            <div className="flex items-center justify-center gap-4 mb-3">
              <img src="https://media.base44.com/images/public/69471382fc72e5b50c72fcc7/9e49bee96_logo_pic.png" alt="logo" className="h-14 w-14 object-contain" />
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900">
                {userLocation && userZipCode ? `Local Sales Near ${userZipCode}` : userLocation ? 'Sales Near You' : 'All Estate Sales'}
              </h3>
            </div>
            {userLocation ? (
              <p className="text-lg sm:text-xl text-slate-600">Within{' '}
                <DropdownMenu>
                  <DropdownMenuTrigger className="underline cursor-pointer hover:text-slate-900 font-semibold inline-flex items-center gap-1">
                    {searchRadius} mi <ChevronDown className="w-3 h-3" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center">
                    <DropdownMenuLabel>Search Radius</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {[5, 10, 15, 25, 50, 100].map(r => (
                      <DropdownMenuItem key={r} onClick={() => { setSearchRadius(r); localStorage.setItem('searchRadius', String(r)); }}>
                        {r} miles {r === 25 && '(default)'}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                {' '}• {regularSales.length} active {regularSales.length === 1 ? 'sale' : 'sales'}</p>
            ) : (
              <p className="text-lg sm:text-xl text-slate-600">{regularSales.length} active {regularSales.length === 1 ? 'sale' : 'sales'} nationwide</p>
            )}
          </div>

          {regularSales.length === 0 ? (
            <>
              <EmptySalesMap
                userLocation={userLocation}
                searchRadius={searchRadius}
                communityEvents={communityEvents}
                dealerProfiles={dealerProfiles}
                onTryLocation={handleUseMyLocation}
                filtersActive={activeAreaFilterCount(areaFilters) > 0}
                onClearFilters={() => updateAreaFilters(DEFAULT_AREA_FILTERS)}
              />
              {localFeatured.length === 0 && <MyActivityCards isAuthenticated={isAuthenticated} />}
            </>
          ) : (
            <div className={`grid ${getSaleGridCols(regularSales.length)} gap-4 sm:gap-6 lg:gap-8`}>
              {regularSales.map(sale => (
                <Link
                  key={sale.id}
                  to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id}
                  className="block group"
                >
                  <Card className="overflow-hidden hover:shadow-xl transition-shadow">
                    {sale.images && sale.images.length > 0 && (
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={sale.images[0].url || sale.images[0]}
                          alt={sale.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleSaveSale(e, sale.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSaveSale(e, sale.id); }}
                          className="absolute top-3 left-3 bg-white/90 rounded-full p-2 shadow-lg hover:bg-white transition-colors cursor-pointer"
                        >
                          <Heart className={`w-4 h-4 ${savedSales.includes(sale.id) ? 'fill-red-600 text-red-600' : 'text-slate-600'}`} />
                        </span>
                        </div>
                    )}
                    <CardContent className="p-5">
                      <h4 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-orange-600 transition-colors">
                        {sale.title}
                      </h4>
                      
                      {sale.operator_id && (sale.operator_name || operators[sale.operator_id]) && (
                       <span
                         onClick={(e) => { e.stopPropagation(); navigate(createPageUrl('BusinessProfile') + '?id=' + sale.operator_id); }}
                         className="text-sm text-cyan-600 hover:text-cyan-700 font-medium block mb-3 cursor-pointer"
                       >
                         by {sale.operator_name || operators[sale.operator_id]}
                       </span>
                      )}

                      <div className="space-y-2 text-sm">
                       <div className="flex items-start gap-2 text-slate-600">
                         <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                         {isSaleAddressVisible(sale) ? (
                           <span>
                             {sale.property_address?.street && `${sale.property_address.street}, `}
                             {sale.property_address?.city}, {sale.property_address?.state} {sale.property_address?.zip}
                             {sale.distance !== null && sale.distance !== undefined && (
                               <span className="ml-2 text-xs text-orange-600 font-semibold">
                                 ({sale.distance.toFixed(1)} mi)
                               </span>
                             )}
                           </span>
                         ) : (
                           <span className="italic text-slate-400 text-xs">
                             Address revealed 24 hrs before sale<br />{sale.property_address?.city}, {sale.property_address?.state}
                             {sale.distance !== null && sale.distance !== undefined && (
                               <span className="ml-2 text-orange-600 font-semibold not-italic">({sale.distance.toFixed(1)} mi)</span>
                             )}
                           </span>
                         )}
                       </div>

                       {sale.sale_dates && sale.sale_dates.length > 0 && (
                         <div className="flex items-start gap-2 text-slate-600">
                           <Calendar className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                           <div className="space-y-0.5 text-sm">
                             {sale.sale_dates.map((d, idx) => (
                               <div key={idx} className="flex items-center justify-between gap-2">
                                 <span>{format(new Date(d.date + 'T00:00:00'), 'MMM d, yyyy')}</span>
                                 {d.start_time && (
                                   <span className="text-xs text-slate-500">{formatTime12h(d.start_time)}{d.end_time ? ` – ${formatTime12h(d.end_time)}` : ''}</span>
                                 )}
                               </div>
                             ))}
                           </div>
                         </div>
                       )}
                      </div>

                      <div className="mt-4 pt-4 border-t">
                       <div className="flex gap-2">
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToRoute(e, sale.id)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToRoute(e, sale.id); }}
                           className={`inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer ${routeSales.includes(sale.id) ? 'bg-cyan-100 border-cyan-600 text-cyan-700' : ''}`}
                         >
                           <Bookmark className={`w-4 h-4 mr-1 ${routeSales.includes(sale.id) ? 'fill-current' : ''}`} />
                           {routeSales.includes(sale.id) ? 'In Route' : 'Add to Route'}
                         </span>
                         <span
                           role="button"
                           tabIndex={0}
                           onClick={(e) => handleAddToCalendar(e, sale)}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAddToCalendar(e, sale); }}
                           className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs font-medium flex-1 cursor-pointer"
                         >
                           <Calendar className="w-4 h-4 mr-1" />
                           Calendar
                         </span>
                       </div>
                      </div>
                      </CardContent>
                      </Card>
                      </Link>
                      ))}
                      </div>
                      )}
                      </div>
                      </section>

                      {/* Buyout Sales — Resellers Only */}
                      {isAuthenticated && currentUser?.primary_account_type === 'reseller' && buyoutSales.length > 0 && (
                        <section className="py-8 sm:py-12 px-2 sm:px-4 bg-gradient-to-br from-orange-50 to-amber-50">
                          <div className="max-w-7xl mx-auto px-2 sm:px-0">
                            <div className="text-center mb-6 sm:mb-8">
                              <Badge className="mb-3 bg-orange-600 text-white text-sm px-4 py-1">Buyout Events</Badge>
                              <h3 className="text-2xl sm:text-4xl font-serif font-bold text-slate-900 mb-2">
                                📦 Buyout Sales Near You
                              </h3>
                              <p className="text-base sm:text-lg text-slate-600">Bulk purchase opportunities for resellers</p>
                            </div>
                            <div className={`grid ${getSaleGridCols(buyoutSales.length)} gap-4 sm:gap-6`}>
                              {buyoutSales.map(sale => (
                                <Link key={sale.id} to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id} className="block group">
                                  <Card className="overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1 border-2 border-orange-300 bg-white">
                                    {sale.images && sale.images.length > 0 && (
                                      <div className="relative h-48 overflow-hidden">
                                        <img src={sale.images[0].url || sale.images[0]} alt={sale.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                        <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                                          <Badge className="bg-orange-600 text-white">Buyout Event</Badge>
                                          <Badge className="bg-teal-600 text-white text-[10px]">Resellers Only</Badge>
                                        </div>
                                      </div>
                                    )}
                                    <CardContent className="p-5">
                                      <h4 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-orange-600 transition-colors">{sale.title}</h4>
                                      {sale.operator_id && (sale.operator_name || operators[sale.operator_id]) && (
                                        <span onClick={(e) => { e.stopPropagation(); navigate(createPageUrl('BusinessProfile') + '?id=' + sale.operator_id); }} className="text-sm text-cyan-600 hover:text-cyan-700 font-medium block mb-3 cursor-pointer">
                                          by {sale.operator_name || operators[sale.operator_id]}
                                        </span>
                                      )}
                                      <div className="space-y-2 text-sm">
                                        <div className="flex items-start gap-2 text-slate-600">
                                          <MapPin className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                                          <span>{sale.property_address?.city}, {sale.property_address?.state} {sale.property_address?.zip}</span>
                                        </div>
                                        {sale.buyout_config?.minimum_bid && (
                                          <div className="flex items-center gap-2 text-slate-600">
                                            <DollarSign className="w-4 h-4 text-orange-600 flex-shrink-0" />
                                            <span>Minimum Bid: ${sale.buyout_config.minimum_bid.toLocaleString()}</span>
                                          </div>
                                        )}
                                        {sale.buyout_config?.buyout_mode && (
                                          <div className="flex items-center gap-2 text-slate-600">
                                            <Package className="w-4 h-4 text-orange-600 flex-shrink-0" />
                                            <span className="capitalize">{sale.buyout_config.buyout_mode.replace(/_/g, ' ')}</span>
                                          </div>
                                        )}
                                        {sale.sale_dates && sale.sale_dates.length > 0 && (
                                          <div className="flex items-start gap-2 text-slate-600">
                                            <Calendar className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                                            <span>{format(new Date(sale.sale_dates[0].date + 'T00:00:00'), 'MMM d, yyyy')}</span>
                                          </div>
                                        )}
                                      </div>
                                      <div className="mt-4 pt-4 border-t">
                                        <span className="inline-flex h-9 w-full items-center justify-center rounded-md bg-orange-600 px-4 py-2 text-sm font-medium text-white">View Buyout Details</span>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </section>
                      )}

                      {/* Local Advertising Space */}
                      <section className="py-8 px-4 bg-gradient-to-r from-cyan-600 to-blue-600">
                        <div className="max-w-7xl mx-auto">
                          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 text-center border border-white/20">
                            <p className="text-white/80 text-sm uppercase tracking-wider mb-2">Locally Featured Businesses Near {userZipCode || 'You'}</p>
                            <p className="text-white text-2xl font-semibold">Target your local community with premium placement</p>
                          </div>
                        </div>
                      </section>

                      {/* Cool Finds & Community Events - Moved up for weekend traffic */}
                      <CoolFindsCommunitySection />

                      {/* Locally Featured Vendors */}
                      <LocalVendorSection userLocation={userLocation} userZipCode={userZipCode} />

                      {/* National Advertising Space */}
                      <section className="py-8 px-4 bg-gradient-to-r from-purple-600 to-purple-700">
                        <div className="max-w-7xl mx-auto">
                          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 text-center border border-white/20">
                            <p className="text-white/80 text-sm uppercase tracking-wider mb-2">National Advertising Space</p>
                            <p className="text-white text-2xl font-semibold">Premium placement available for nationwide reach</p>
                          </div>
                        </div>
                      </section>

                      {/* Browse by State, Estate Sale Request & Company Directory CTAs - Combined in one row */}
                      <section className="py-16 px-4 bg-gradient-to-br from-slate-900 to-slate-800">
                        <div className="max-w-7xl mx-auto">
                          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {/* Browse by State */}
                            <Link to={createPageUrl('SearchByState')}>
                              <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-2xl p-8 shadow-2xl hover:shadow-3xl transition-all cursor-pointer group hover:scale-[1.02] h-full">
                                <div className="flex flex-col items-center text-center gap-6 h-full justify-center">
                                  <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <MapPin className="w-10 h-10 text-white" />
                                  </div>
                                  <div>
                                    <h3 className="text-3xl font-serif font-bold text-white mb-2">
                                      Browse by State
                                    </h3>
                                    <p className="text-lg text-cyan-100">
                                      Discover estate sales in all 50 states
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </Link>

                            {/* Estate Sale Request */}
                            <div 
                              onClick={() => setShowSaleRequestModal(true)}
                              className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-8 shadow-2xl hover:shadow-3xl transition-all cursor-pointer group hover:scale-[1.02] h-full"
                            >
                              <div className="flex flex-col items-center text-center gap-6 h-full justify-center">
                                <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <HomeIcon className="w-10 h-10 text-white" />
                                </div>
                                <div>
                                  <h3 className="text-3xl font-serif font-bold text-white mb-2">
                                    Need an Estate Sale {t('Company')}?
                                  </h3>
                                  <p className="text-lg text-orange-100">
                                    We'll connect you with trusted professionals in your area
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Browse All Companies */}
                            <Link to="/EstateSaleCompanyDirectory">
                              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl p-8 shadow-2xl hover:shadow-3xl transition-all cursor-pointer group hover:scale-[1.02] h-full">
                                <div className="flex flex-col items-center text-center gap-6 h-full justify-center">
                                  <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Building2 className="w-10 h-10 text-white" />
                                  </div>
                                  <div>
                                    <h3 className="text-3xl font-serif font-bold text-white mb-2">
                                      Browse All Companies
                                    </h3>
                                    <p className="text-lg text-indigo-100">
                                      Search our full directory of estate sale companies
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </Link>

                            {/* Need a Real Estate Agent? */}
                            <Link to="/RealEstateAgentDirectory">
                              <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl p-8 shadow-2xl hover:shadow-3xl transition-all cursor-pointer group hover:scale-[1.02] h-full">
                                <div className="flex flex-col items-center text-center gap-6 h-full justify-center">
                                  <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <User className="w-10 h-10 text-white" />
                                  </div>
                                  <div>
                                    <h3 className="text-3xl font-serif font-bold text-white mb-2">
                                      Need a Real Estate Agent?
                                    </h3>
                                    <p className="text-lg text-emerald-100">
                                      Find trusted agents for your life transition
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          </div>
                        </div>
                      </section>

                      {/* Marketplace Feature Section */}
                      <MarketplaceFeatureSection />

                      {/* Recent Blog Posts */}
                      <RecentBlogPosts />

      {/* Sign Up CTAs */}
      <section className="py-20 px-4 bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-5xl font-serif font-bold text-slate-900 mb-4">Join Our Growing Network</h2>
            <p className="text-xl text-slate-600">Grow your business with EstateSalen.com</p>
          </div>
          <div className="grid md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            <Link to="/CompareEstateSales">
              <div className="bg-gradient-to-r from-orange-600 to-orange-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <HomeIcon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Estate Sale {t('Company')}
                    </h3>
                    <p className="text-orange-100 text-sm">
                      Compare platforms, pick the right one
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to={createPageUrl('DIYSaleSignup')}>
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <ShoppingBag className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Sell Your Items
                    </h3>
                    <p className="text-purple-100 text-sm">
                      Sell on marketplace or host your own sale
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to={createPageUrl('AgentSignup')}>
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <Building2 className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Real Estate Agent
                    </h3>
                    <p className="text-blue-100 text-sm">
                      Get seller leads instantly
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to={createPageUrl('VendorSignup')}>
              <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <TrendingUp className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Vendor Network
                    </h3>
                    <p className="text-green-100 text-sm">
                      Join our network and grow your business
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/reseller-network">
              <div className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <Package className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Resellers
                    </h3>
                    <p className="text-teal-100 text-sm">
                      Find inventory and grow your resale business
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to={createPageUrl('CollectorDealerDashboard')}>
              <div className="bg-gradient-to-r from-rose-600 to-rose-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all cursor-pointer group hover:-translate-y-1">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                    <Gem className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white mb-1">
                      Dealers
                    </h3>
                    <p className="text-rose-100 text-sm">
                      Source inventory for your store or gallery
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <SharedFooter />
    </div>
  );
}