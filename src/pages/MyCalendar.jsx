import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarIcon, Trash2, ChevronLeft, ChevronRight, ArrowRight, Home, Heart } from 'lucide-react';
import CalendarAddress from '@/components/calendar/CalendarAddress';
import CalendarEntryRow from '@/components/calendar/CalendarEntryRow';
import CalendarViewToggle from '@/components/calendar/CalendarViewToggle';
import { isSaleAddressVisible } from '@/utils/saleAddressUtils';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addMonths, subMonths, addDays } from 'date-fns';

export default function MyCalendar() {
  const [user, setUser] = useState(null);
  const [entries, setEntries] = useState([]);
  // Favorited sales show up here automatically, so a favorite is a planned visit.
  const [favoriteEntries, setFavoriteEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [view, setView] = useState('month');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await base44.auth.me();
      if (!userData) {
        base44.auth.redirectToLogin(window.location.href);
        return;
      }
      setUser(userData);

      const [calendarPage, connections] = await Promise.all([
        base44.entities.UserCalendarEntry.filter(
          { user_id: userData.id },
          { sort: '-added_date', limit: 200 }
        ),
        base44.entities.Connection.filter({
          connected_user_id: userData.id,
          connection_type: 'favorite',
        }),
      ]);
      const calendarEntries = Array.isArray(calendarPage) ? calendarPage : (calendarPage?.items || []);

      // Favorites show up on the calendar automatically. They are saved either as a
      // favorite connection on the sale or in this device's saved list, so both are
      // read; a sale already added to the calendar by hand is not listed twice.
      const onCalendarIds = calendarEntries.map(e => e.sale_id).filter(Boolean);
      const onCalendar = new Set(onCalendarIds);
      const favoriteBySaleId = {};
      connections.forEach(c => {
        if (c.source && !onCalendar.has(c.source)) favoriteBySaleId[c.source] = c.id;
      });
      try {
        const savedIds = JSON.parse(localStorage.getItem('savedSales') || '[]');
        savedIds.forEach(id => {
          if (id && !onCalendar.has(id) && favoriteBySaleId[id] === undefined) {
            favoriteBySaleId[id] = null;
          }
        });
      } catch (e) { /* storage unavailable */ }

      // One read of every sale on this calendar — the favorites plus any sale added
      // by hand — so each card can tell whether its street address is public yet.
      const allSaleIds = [...new Set([...Object.keys(favoriteBySaleId), ...onCalendarIds])];
      const salesById = {};
      if (allSaleIds.length) {
        const saleResults = await base44.entities.EstateSale.filter(
          { id: { $in: allSaleIds } },
          { limit: 500 }
        );
        const saleList = Array.isArray(saleResults) ? saleResults : (saleResults?.items || []);
        saleList.forEach(sale => { salesById[sale.id] = sale; });
      }

      // A sale's street address stays private until 24 hours before it starts.
      // The stored copy on the calendar entry is never used as a fallback: only
      // the sale record, read fresh, decides whether the street may be shown.
      const addressFields = (saleId) => {
        const sale = salesById[saleId];
        if (!sale) return { address_line: null, address_short: null };
        const canSeePrivate = sale.operator_id === userData.id || (sale.sale_team || []).includes(userData.id);
        const addr = sale.property_address || {};
        const full = [addr.street, addr.city, addr.state, addr.zip].filter(Boolean).join(', ');
        const short = [addr.city, addr.state].filter(Boolean).join(', ');
        return isSaleAddressVisible(sale, { canSeePrivate })
          ? { address_line: full || null, address_short: null }
          : { address_line: null, address_short: short || null };
      };

      setEntries(calendarEntries.map(e => ({ ...e, ...addressFields(e.sale_id) })));

      const favoriteSaleIds = Object.keys(favoriteBySaleId);
      setFavoriteEntries(
        favoriteSaleIds
          .map(id => {
            const sale = salesById[id];
            if (!sale || !(sale.sale_dates || []).length) return null;
            return {
              id: `favorite-${sale.id}`,
              favorite_connection_id: favoriteBySaleId[id],
              sale_id: sale.id,
              sale_title: sale.title || '',
              sale_operator_name: sale.operator_name || '',
              ...addressFields(sale.id),
              sale_dates: sale.sale_dates || [],
              is_favorite: true,
            };
          })
          .filter(Boolean)
      );
    } catch (e) {
      console.error('Error loading calendar:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (entry) => {
    if (entry.is_favorite) {
      // It is on the calendar because it is a favorite, so removing it un-favorites it.
      try {
        const saved = JSON.parse(localStorage.getItem('savedSales') || '[]');
        localStorage.setItem('savedSales', JSON.stringify(saved.filter(id => id !== entry.sale_id)));
      } catch (e) { /* storage unavailable */ }
      if (entry.favorite_connection_id) {
        await base44.entities.Connection.delete(entry.favorite_connection_id);
      }
      setFavoriteEntries(prev => prev.filter(e => e.id !== entry.id));
      return;
    }
    await base44.entities.UserCalendarEntry.delete(entry.id);
    setEntries(prev => prev.filter(e => e.id !== entry.id));
  };

  // Build calendar grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Everything planned: sales added by hand plus favorited sales
  const allEntries = useMemo(() => [...entries, ...favoriteEntries], [entries, favoriteEntries]);

  // Map sale dates to entries for quick lookup
  const dateEntryMap = useMemo(() => {
    const map = {};
    allEntries.forEach(entry => {
      (entry.sale_dates || []).forEach(sd => {
        if (!sd.date) return;
        const key = sd.date;
        if (!map[key]) map[key] = [];
        map[key].push(entry);
      });
    });
    return map;
  }, [allEntries]);

  const hasSalesOnDay = (day) => {
    const key = format(day, 'yyyy-MM-dd');
    return dateEntryMap[key] && dateEntryMap[key].length > 0;
  };

  const saleCountOnDay = (day) => {
    const key = format(day, 'yyyy-MM-dd');
    return dateEntryMap[key]?.length || 0;
  };

  const selectedDateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;
  const selectedDateEntries = selectedDateStr ? (dateEntryMap[selectedDateStr] || []) : [];

  // Month, week and day all centre on the chosen day (today until one is picked).
  const anchorDate = selectedDate || new Date();
  const anchorKey = format(anchorDate, 'yyyy-MM-dd');
  const anchorEntries = dateEntryMap[anchorKey] || [];
  const weekDays = eachDayOfInterval({ start: startOfWeek(anchorDate), end: endOfWeek(anchorDate) });

  const periodLabel = view === 'month'
    ? format(currentMonth, 'MMMM yyyy')
    : view === 'week'
      ? `${format(startOfWeek(anchorDate), 'MMM d')} – ${format(endOfWeek(anchorDate), 'MMM d')}`
      : format(anchorDate, 'EEEE, MMMM d');

  const shiftPeriod = (direction) => {
    if (view === 'month') {
      setCurrentMonth(prev => (direction > 0 ? addMonths(prev, 1) : subMonths(prev, 1)));
    } else {
      setSelectedDate(addDays(anchorDate, view === 'week' ? direction * 7 : direction));
    }
  };

  const handleViewChange = (next) => {
    if (next === 'month') setCurrentMonth(anchorDate);
    setView(next);
  };

  // Upcoming entries (from today forward)
  const today = format(new Date(), 'yyyy-MM-dd');
  const upcomingEntries = allEntries.filter(entry =>
    (entry.sale_dates || []).some(sd => sd.date >= today)
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-orange-50 to-cyan-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-600 text-lg font-serif">Loading your calendar...</div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-orange-50 to-cyan-50">
      <div className="max-w-lg mx-auto px-4 py-4 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-serif font-bold text-slate-800">My Calendar</h1>
            <p className="text-xs text-slate-500 mt-0.5">Plan your estate sale visits</p>
          </div>
          <Button variant="ghost" size="sm" className="text-slate-600" asChild><Link to="/"><Home className="w-4 h-4 mr-1" /> Home</Link></Button>
        </div>

        {/* Period navigation + view toggle */}
        <div className="space-y-2 mb-3">
          <div className="flex items-center justify-between bg-white rounded-xl p-2 shadow-sm">
            <Button variant="ghost" size="sm" onClick={() => shiftPeriod(-1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-base font-semibold text-slate-700">{periodLabel}</h2>
            <Button variant="ghost" size="sm" onClick={() => shiftPeriod(1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <CalendarViewToggle view={view} onChange={handleViewChange} />
        </div>

        {/* Calendar Grid (month view) */}
        <div className={`bg-white rounded-xl shadow-sm overflow-hidden mb-4 ${view === 'month' ? '' : 'hidden'}`}>
          {/* Day headers */}
          <div className="grid grid-cols-7 text-center py-2 bg-slate-50 border-b">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d} className="text-xs font-medium text-slate-500">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {calendarDays.map((day, idx) => {
              const inMonth = isSameMonth(day, currentMonth);
              const today_ = isToday(day);
              const selected = selectedDate && isSameDay(day, selectedDate);
              const count = saleCountOnDay(day);

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDate(day)}
                  className={`
                    relative aspect-square flex flex-col items-center justify-center text-sm
                    transition-colors border-b border-r
                    ${!inMonth ? 'text-slate-300 bg-slate-50/50' : 'hover:bg-orange-50'}
                    ${today_ ? 'bg-orange-50/70 font-bold text-orange-600' : ''}
                    ${selected ? 'bg-orange-100 ring-2 ring-orange-400 ring-inset' : ''}
                    ${idx % 7 === 6 ? 'border-r-0' : ''}
                  `}
                >
                  <span className={`${today_ ? 'font-bold' : ''}`}>
                    {format(day, 'd')}
                  </span>
                  {count > 0 && (
                    <div className="flex gap-0.5 mt-0.5">
                      {count <= 3 ? (
                        Array.from({ length: count }).map((_, i) => (
                          <div key={i} className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                        ))
                      ) : (
                        <span className="text-[10px] font-bold text-orange-600">{count}</span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day View (month view) */}
        {view === 'month' && selectedDate && (
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-orange-500" />
              {format(selectedDate, 'EEEE, MMMM d')}
            </h3>
            {selectedDateEntries.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6 bg-white rounded-xl">
                No sales on this day
              </p>
            ) : (
              <div className="space-y-2">
                {selectedDateEntries.map(entry => (
                  <CalendarEntryRow key={entry.id} entry={entry} dateKey={selectedDateStr} onRemove={handleRemove} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Week view */}
        {view === 'week' && (
          <div className="bg-white rounded-xl shadow-sm p-3 mb-4 space-y-3">
            {weekDays.map(day => {
              const key = format(day, 'yyyy-MM-dd');
              const list = dateEntryMap[key] || [];
              return (
                <div key={key}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-xs font-semibold ${isToday(day) ? 'text-orange-600' : 'text-slate-600'}`}>
                      {format(day, 'EEE, MMM d')}
                    </span>
                    {isToday(day) && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-orange-50 text-orange-600 border-orange-200">Today</Badge>
                    )}
                    {list.length > 0 && (
                      <span className="text-[10px] text-slate-400">{list.length} {list.length === 1 ? 'sale' : 'sales'}</span>
                    )}
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-slate-300 pl-1">No sales</p>
                  ) : (
                    <div className="space-y-2">
                      {list.map(entry => (
                        <CalendarEntryRow key={`${key}-${entry.id}`} entry={entry} dateKey={key} onRemove={handleRemove} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Day view */}
        {view === 'day' && (
          <div className="mb-4">
            {anchorEntries.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6 bg-white rounded-xl">No sales on this day</p>
            ) : (
              <div className="space-y-2">
                {anchorEntries.map(entry => (
                  <CalendarEntryRow key={entry.id} entry={entry} dateKey={anchorKey} onRemove={handleRemove} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upcoming Sales List */}
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-orange-500" />
            Upcoming Sales
          </h3>
          {upcomingEntries.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-xl">
              <CalendarIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No upcoming sales in your calendar</p>
              <p className="text-xs text-slate-400 mt-1">Favorite a sale, or tap "Add to Calendar" on it</p>
              <Button variant="outline" size="sm" className="mt-3" asChild><Link to="/">Browse Sales <ArrowRight className="w-3 h-3 ml-1" /></Link></Button>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {upcomingEntries.map(entry => {
                const nextDate = (entry.sale_dates || []).find(sd => sd.date >= today);
                return (
                  <Card key={entry.id} className="overflow-hidden">
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/EstateSaleDetail?id=${entry.sale_id}`} className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-sm text-slate-800 truncate">
                              {entry.sale_title}
                              {entry.is_favorite && (
                                <Heart className="inline w-3 h-3 ml-1 -mt-0.5 text-rose-500" />
                              )}
                            </h4>
                            {nextDate && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-orange-50 text-orange-600 border-orange-200 flex-shrink-0">
                                {format(new Date(nextDate.date + 'T00:00:00'), 'MMM d')}
                              </Badge>
                            )}
                          </div>
                          {entry.sale_operator_name && (
                            <p className="text-xs text-orange-600 mt-0.5">{entry.sale_operator_name}</p>
                          )}
                          <CalendarAddress line={entry.address_line} short={entry.address_short} />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-500 flex-shrink-0"
                          onClick={() => handleRemove(entry)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}