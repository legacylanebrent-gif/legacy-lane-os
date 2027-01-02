import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import CanonicalCommsHeader from '@/components/communications/CanonicalCommsHeader';
import SearchPopup from '@/components/search/SearchPopup';
import MessagesDropdown from '@/components/messaging/MessagesDropdown';
import NotificationsDropdown from '@/components/notifications/NotificationsDropdown';
import UserMenuSection from '@/components/layout/UserMenuSection';
import { 
  LogIn, LogOut, LayoutDashboard, Bell, ChevronDown,
  Heart, ShoppingBag, Star, QrCode, Receipt, ClipboardList, Navigation, Building2, HelpCircle,
  Users, FileText, BarChart2, Send, UserCircle, Target, Sparkles, CalendarDays, Search,
  BookOpen
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { isAdminUser } from '@/lib/isAdminUser';

// The canonical communications icons (messages + notifications) are the live ones.
// The old message and notification dropdowns stay in the code, hidden, so the
// previous header chrome can be restored by flipping this flag back to true.
const SHOW_LEGACY_COMMS_ICONS = false;

export default function UniversalHeader({ user: userProp, isAuthenticated: isAuthProp }) {
  // Self-fetch auth state when props aren't passed (e.g. on public SEO/guide pages)
  const [fetchedUser, setFetchedUser] = useState(null);
  const [fetchedAuth, setFetchedAuth] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const propsProvided = userProp !== undefined || isAuthProp !== undefined;
  const user = propsProvided ? userProp : fetchedUser;
  const isAuthenticated = propsProvided ? isAuthProp : fetchedAuth;

  useEffect(() => {
    if (propsProvided) return;
    let cancelled = false;
    base44.auth.isAuthenticated().then(authed => {
      if (cancelled) return;
      if (authed) {
        base44.auth.me()
          .then(u => { if (!cancelled) { setFetchedUser(u); setFetchedAuth(true); } })
          .catch(() => { if (!cancelled) setFetchedAuth(false); });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [propsProvided]);

  // Hide the universal header inside the mobile app shell — it has its own header
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/mobile')) {
    return null;
  }

  const userInitials = user?.full_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase() || 'U';

  const handleLogout = async () => {
    await base44.auth.logout(createPageUrl('Home'));
  };

  // Operators live in this section, so it sits at the top of their menu.
  const isOperator = ['estate_sale_operator', 'agent_operator'].includes(user?.primary_account_type);

  const businessSection = (
    <UserMenuSection label="Selling & Dashboards">
      {['diy_seller', 'consumer', 'executor', 'home_seller', 'downsizer', 'consignor'].includes(user?.primary_account_type) && (
        <DropdownMenuItem asChild>
          <Link to={createPageUrl('MySales')} className="cursor-pointer font-medium">
            <ShoppingBag className="w-4 h-4 mr-2 text-orange-500" /> My Estate Sales
          </Link>
        </DropdownMenuItem>
      )}
      <DropdownMenuItem asChild>
        <Link to={isAdminUser(user) ? '/AdminDashboard' : createPageUrl('Dashboard')} className="cursor-pointer font-medium text-orange-600">
        <LayoutDashboard className="w-4 h-4 mr-2 text-orange-500" /> Dashboard
        </Link>
      </DropdownMenuItem>
      {isOperator && (
        <DropdownMenuItem asChild>
          <Link to={createPageUrl('MySales')} className="cursor-pointer font-medium">
            <Building2 className="w-4 h-4 mr-2 text-orange-500" /> My Sales
          </Link>
        </DropdownMenuItem>
      )}
    </UserMenuSection>
  );

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-[76px]">
          {/* Logo */}
           <Link to="/" className="flex items-center gap-3 cursor-pointer pointer-events-auto touch-manipulation relative z-50">
             <img src="https://base44.app/api/apps/69471382fc72e5b50c72fcc7/files/mp/public/69471382fc72e5b50c72fcc7/41dcc5057baa9536128ac2c2ecc3c9b9_estatesalen-logo.png" alt="EstateSalen.com" className="h-[40px] sm:h-[68px] w-auto object-contain" />
           </Link>

          {/* Right Side - User Options */}
          <div className="flex items-center gap-3 sm:gap-4">
            {isAuthenticated && user ? (
              <>
                <Link to={createPageUrl('BrowseItems')} className="hidden sm:flex text-slate-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-800 items-center justify-center min-w-10 min-h-10 touch-manipulation" title="Marketplace">
                  <ShoppingBag className="w-5 h-5" />
                </Link>
                <button type="button" onClick={() => setSearchOpen(true)} className="text-slate-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-800 flex items-center justify-center min-w-10 min-h-10 touch-manipulation" title="Search">
                  <Search className="w-5 h-5" />
                </button>
                <CanonicalCommsHeader user={user} />
                {SHOW_LEGACY_COMMS_ICONS && <MessagesDropdown />}
                {SHOW_LEGACY_COMMS_ICONS && <NotificationsDropdown user={user} />}
                <DropdownMenu>
                   <DropdownMenuTrigger asChild>
                     <Button variant="ghost" className="flex items-center gap-2 text-white hover:bg-orange-500/20 hover:text-orange-300 pointer-events-auto touch-manipulation min-h-10">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user?.profile_image_url} />
                        <AvatarFallback className="bg-orange-600 text-white">{userInitials}</AvatarFallback>
                      </Avatar>
                      <span className="hidden sm:inline">{user?.full_name}</span>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 max-h-[80vh] overflow-y-auto">
                    <DropdownMenuLabel>
                      <div>
                        <p className="font-semibold">{user?.full_name}</p>
                        <p className="text-xs text-slate-500">{user?.email}</p>
                      </div>
                    </DropdownMenuLabel>

                    {isOperator && businessSection}

                    <UserMenuSection label="My Activity">
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('MyProfile')} className="cursor-pointer font-medium">
                          <UserCircle className="w-4 h-4 mr-2 text-cyan-600" /> My Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('MyProfile') + '?tab=buyer_prefs'} className="cursor-pointer font-medium">
                          <Target className="w-4 h-4 mr-2 text-cyan-600" /> ISO Wanted Items 🔥
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('Favorites')} className="cursor-pointer">
                          <Heart className="w-4 h-4 mr-2 text-cyan-600" /> Favorite Sales
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/MyWishlist" className="cursor-pointer">
                          <ClipboardList className="w-4 h-4 mr-2 text-cyan-600" /> My Wishlist
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/ScanAndCart" className="cursor-pointer">
                          <ShoppingBag className="w-4 h-4 mr-2 text-cyan-600" /> My Cart
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('FavoriteCompanies')} className="cursor-pointer">
                          <Building2 className="w-4 h-4 mr-2 text-cyan-600" /> Favorite Companies
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('MyRewards')} className="cursor-pointer">
                          <Star className="w-4 h-4 mr-2 text-cyan-600" /> My Rewards
                        </Link>
                      </DropdownMenuItem>
                    </UserMenuSection>

                    <UserMenuSection label="Plan & Visit">
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('MyCalendar')} className="cursor-pointer">
                          <CalendarDays className="w-4 h-4 mr-2 text-violet-600" /> My Sale Calendar
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('RoutePlanner')} className="cursor-pointer">
                          <Navigation className="w-4 h-4 mr-2 text-violet-600" /> Route Planner
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('MyEarlySignIns')} className="cursor-pointer">
                          <ClipboardList className="w-4 h-4 mr-2 text-violet-600" /> My Early Sign-Ins
                        </Link>
                      </DropdownMenuItem>
                    </UserMenuSection>

                    <UserMenuSection label="Discover">
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('HowToUse')} className="cursor-pointer">
                          <HelpCircle className="w-4 h-4 mr-2 text-amber-600" /> EstateSalen 411
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/CoolFindsBlog" className="cursor-pointer">
                          <Sparkles className="w-4 h-4 mr-2 text-amber-600" /> Cool Finds Blog
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('BrowseItems')} className="cursor-pointer">
                          <ShoppingBag className="w-4 h-4 mr-2 text-amber-600" /> Browse Marketplace
                        </Link>
                      </DropdownMenuItem>
                    </UserMenuSection>

                    {!isOperator && businessSection}

                    <UserMenuSection label="Invite & Earn">
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl('ReferCompany')} className="cursor-pointer font-medium text-orange-600">
                          <Send className="w-4 h-4 mr-2 text-emerald-600" /> Refer a Company
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/CommunityEventSubmit" className="cursor-pointer">
                          <CalendarDays className="w-4 h-4 mr-2 text-emerald-600" /> Submit Community Event
                        </Link>
                      </DropdownMenuItem>
                    </UserMenuSection>

                    {user?.primary_account_type === 'real_estate_agent' && (
                      <UserMenuSection label="Agent Tools">
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('AgentOperatorPortal')} className="cursor-pointer">
                            <Users className="w-4 h-4 mr-2 text-blue-600" /> Estate Sale Company Owner Partnerships
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('AgentPartnerships')} className="cursor-pointer">
                            <Send className="w-4 h-4 mr-2 text-blue-600" /> Agent Partnerships
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('ReferralDealPipeline')} className="cursor-pointer">
                            <BarChart2 className="w-4 h-4 mr-2 text-blue-600" /> Referral Deal Pipeline
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('ReferralDashboard')} className="cursor-pointer">
                            <FileText className="w-4 h-4 mr-2 text-blue-600" /> Referral Dashboard
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('JoinReferralExchange')} className="cursor-pointer">
                            <Users className="w-4 h-4 mr-2 text-blue-600" /> Join Referral Exchange
                          </Link>
                        </DropdownMenuItem>
                      </UserMenuSection>
                    )}

                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer hover:bg-red-50 hover:text-red-700">
                      <LogOut className="w-4 h-4 mr-2" /> Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Link to={createPageUrl('BrowseItems')} className="hidden sm:flex text-slate-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-800 items-center justify-center min-w-10 min-h-10 touch-manipulation" title="Marketplace">
                  <ShoppingBag className="w-5 h-5" />
                </Link>
                <button type="button" onClick={() => setSearchOpen(true)} className="text-slate-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-800 flex items-center justify-center min-w-10 min-h-10 touch-manipulation" title="Search">
                  <Search className="w-5 h-5" />
                </button>
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => base44.auth.redirectToLogin(window.location.href)}
                    className="text-white hover:text-orange-400 hover:bg-orange-500/20 text-sm"
                  >
                    <LogIn className="w-4 h-4 mr-1" />
                    Sign In
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => base44.auth.redirectToLogin(window.location.href)}
                    className="bg-orange-500 hover:bg-orange-600 text-white text-sm px-3"
                  >
                    Get Started
                  </Button>
                </>
              </>
            )}
          </div>
        </div>
      </div>
      <SearchPopup open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}