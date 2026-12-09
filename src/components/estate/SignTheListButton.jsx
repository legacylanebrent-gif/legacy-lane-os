import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { awardPoints } from '@/lib/rewardPoints';
import { Button } from '@/components/ui/button';
import { ClipboardList, Loader2, CheckCircle2, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format, isBefore } from 'date-fns';

function getDayTimes(d) {
  if (!d.date) return null;
  const [y, m, day] = d.date.split('-').map(Number);
  const startParts = (d.start_time || '00:00').split(':').map(Number);
  const endParts = (d.end_time || '23:59').split(':').map(Number);
  return {
    start: new Date(y, m - 1, day, ...startParts),
    end: new Date(y, m - 1, day, ...endParts),
  };
}

function isInProgress(d, now) {
  const times = getDayTimes(d);
  if (!times) return false;
  return now >= times.start && now <= times.end;
}

// Chapter 18 P1-36 — explicit attendee response only; unknown is honest and
// is never substituted with an assumption. Campaign causality is never inferred.
const DISCOVERY_SOURCES = [
  ['unknown', 'How did you find this sale? (optional)'],
  ['estate_sale_listing_site', 'Estate sale listing site'],
  ['email', 'Email alert'],
  ['sms', 'Text message'],
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['other_social', 'Other social media'],
  ['sign', 'Saw a sign'],
  ['qr', 'Scanned a QR code'],
  ['referral', 'Referral / word of mouth'],
  ['walk_by', 'Walked / drove by'],
  ['other', 'Other'],
];

function getAvailableSaleDays(saleDates) {
  if (!saleDates?.length) return [];
  const now = new Date();
  const sorted = [...saleDates].sort((a, b) => a.date.localeCompare(b.date));

  // Filter out days that are currently in progress (between start and end time)
  return sorted.filter(d => {
    if (!d.date) return false;
    const times = getDayTimes(d);
    if (!times) return false;
    // Day hasn't started yet → available
    if (now < times.start) return true;
    // Day is in progress → NOT available
    if (now <= times.end) return false;
    // Day has ended → available ONLY if there's a future day after this one
    const hasFutureDay = sorted.some(fd => {
      if (!fd.date || fd.date <= d.date) return false;
      const ft = getDayTimes(fd);
      return ft && now < ft.end;
    });
    return hasFutureDay;
  });
}

export default function SignTheListButton({ saleId, saleTitle, saleDates, user, onSuccess, earlySignInEnabled = true, operatorId }) {
  const [signing, setSigning] = useState(false);
  const [checking, setChecking] = useState(true);
  const [availableDays, setAvailableDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [mySignUps, setMySignUps] = useState([]);

  useEffect(() => {
    if (!user || !saleId) { setChecking(false); return; }

    const load = async () => {
      const days = getAvailableSaleDays(saleDates || []);
      setAvailableDays(days);
      if (days.length > 0) setSelectedDate(days[0].date);

      const existing = await base44.entities.EarlySignIn.filter({ sale_id: saleId, user_email: user.email });
      if (existing.length > 0) {
        setMySignUps(existing);
      }
      setChecking(false);
    };
    load();
  }, [user, saleId]);

  const getPositionForDate = async (date, userEmail) => {
    const all = await base44.entities.EarlySignIn.filter({ sale_id: saleId, sale_date: date }, 'signed_at', 500);
    const idx = all.findIndex(s => s.user_email === userEmail);
    return idx !== -1 ? idx + 1 : null;
  };

  const refreshPositions = async () => {
    const existing = await base44.entities.EarlySignIn.filter({ sale_id: saleId, user_email: user.email });
    setMySignUps(existing);
  };

  // Chapter 7 P0 / Chapter 18 P1-1..P1-3 — marketing consent follows the
  // channel and is NEVER inferred from signing the list. This optional,
  // never-pre-checked checkbox records the buyer's EXPLICIT opt-in into the
  // canonical records only — with provenance (source + timestamp).
  const [notifyOptIn, setNotifyOptIn] = useState(false);
  const [discoverySource, setDiscoverySource] = useState('unknown');
  const recordExplicitConsent = async (u) => {
    try {
      const prefs = await base44.entities.EmailPreferences.filter({ user_id: u.id });
      if (prefs.length) await base44.entities.EmailPreferences.update(prefs[0].id, { local_sale_notifications: true });
      else await base44.entities.EmailPreferences.create({ user_id: u.id, user_email: u.email, local_sale_notifications: true });
      awardPoints('newsletter_signup', { notes: 'Opted in to sale emails' });
    } catch (e) { /* non-fatal */ }
    try {
      const np = await base44.entities.NotificationPreference.filter({ user_id: u.id });
      if (np.length) await base44.entities.NotificationPreference.update(np[0].id, { sale_alert_enabled: true, sale_alert_email: true });
      else await base44.entities.NotificationPreference.create({ user_id: u.id, sale_alert_enabled: true, sale_alert_email: true });
    } catch (e) { /* non-fatal */ }
    // Chapter 18 P1 — the affirmative, default-false opt-in the consent guard
    // trusts lives on the canonical buyer profile (ConsumerMarketingProfile),
    // recorded with provenance. Existing consent is never downgraded.
    try {
      const now = new Date().toISOString();
      const profiles = await base44.entities.ConsumerMarketingProfile.filter({ email: u.email });
      const mine = (profiles || []).find(p => p.user_id === u.id) || (profiles || [])[0];
      if (mine && (mine.created_by_id === u.id || mine.user_id === u.id)) {
        await base44.entities.ConsumerMarketingProfile.update(mine.id, {
          estate_sale_alerts_opt_in: true,
          email_consent_source: mine.email_consent_source || 'early_sign_in',
          email_consent_at: mine.email_consent_at || now,
          user_id: mine.user_id || u.id,
          updated_at: now,
        });
      } else {
        await base44.entities.ConsumerMarketingProfile.create({
          email: u.email,
          user_id: u.id,
          first_name: (u.full_name || '').split(' ')[0] || null,
          estate_sale_alerts_opt_in: true,
          email_consent_source: 'early_sign_in',
          email_consent_at: now,
          source: 'sale_page',
          created_at: now,
          updated_at: now,
        });
      }
    } catch (e) { /* non-fatal */ }
  };

  const handleSignList = async (date) => {
    if (!user) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }

    const dayToSign = date || (availableDays[0]?.date);
    if (!dayToSign) return;

    setSigning(true);
    try {
      const alreadySigned = mySignUps.some(s => s.sale_date === dayToSign);
      if (alreadySigned) {
        await refreshPositions();
        return;
      }

      await base44.entities.EarlySignIn.create({
        sale_id: saleId,
        operator_id: operatorId || undefined,
        sale_title: saleTitle,
        sale_date: dayToSign,
        user_email: user.email,
        user_id: user.id,
        user_name: user.full_name || user.email,
        signed_at: new Date().toISOString(),
        discovery_source: discoverySource,
      });

      if (notifyOptIn) await recordExplicitConsent(user);
      await refreshPositions();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error signing list:', error);
    } finally {
      setSigning(false);
    }
  };

  if (!earlySignInEnabled) {
    return (
      <Button disabled className="w-full bg-red-600 gap-2 cursor-not-allowed opacity-90">
        <ClipboardList className="w-4 h-4" />
        Sorry, No Early Sign In Allowed
      </Button>
    );
  }

  if (checking) {
    return (
      <Button disabled className="w-full bg-cyan-600 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        Checking...
      </Button>
    );
  }

  if (availableDays.length === 0) {
    const now = new Date();
    const activeDay = (saleDates || []).find(d => isInProgress(d, now));
    const msg = activeDay
      ? `Sale In Progress — Check Back After ${format(activeDay.end_time ? new Date(activeDay.date + 'T' + activeDay.end_time) : new Date(), 'h:mm a')}`
      : 'Sign-in List Closed';
    return (
      <Button disabled className="w-full bg-slate-400 gap-2 cursor-not-allowed">
        <ClipboardList className="w-4 h-4" />
        {msg}
      </Button>
    );
  }

  const isSignedForDay = (date) => mySignUps.some(s => s.sale_date === date);
  const allDaysSigned = availableDays.every(d => isSignedForDay(d.date));
  const signedDays = availableDays.filter(d => isSignedForDay(d.date));

  if (allDaysSigned && signedDays.length > 0) {
    return (
      <div className="space-y-2">
        <Button disabled className="w-full bg-green-600 hover:bg-green-700 gap-2">
          <CheckCircle2 className="w-4 h-4" />
          You're Signed Up
        </Button>
        <div className="space-y-1">
          {signedDays.map(d => (
            <SignedDayBadge key={d.date} date={d.date} saleId={saleId} userEmail={user.email} />
          ))}
        </div>
      </div>
    );
  }

  if (availableDays.length === 1) {
    const day = availableDays[0];
    const alreadySigned = isSignedForDay(day.date);
    const dateLabel = format(new Date(day.date + 'T00:00:00'), 'EEE, MMM d');
    return alreadySigned ? (
      <div className="space-y-2">
        <Button disabled className="w-full bg-green-600 gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Signed Up for {dateLabel}
        </Button>
        <SignedDayBadge date={day.date} saleId={saleId} userEmail={user.email} />
      </div>
    ) : (
      <>
      <Button
        onClick={() => handleSignList(day.date)}
        disabled={signing}
        className="w-full bg-cyan-600 hover:bg-cyan-700 gap-2"
      >
        {signing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
        {signing ? 'Signing...' : `Sign the List — ${dateLabel}`}
      </Button>
      <label className="flex items-center gap-2 text-xs text-slate-500 justify-center">
        <input type="checkbox" checked={notifyOptIn} onChange={e => setNotifyOptIn(e.target.checked)} />
        Keep me posted about sales like this (optional)
      </label>
      <DiscoverySourceSelect value={discoverySource} onChange={setDiscoverySource} />
      </>
    );
  }

  // Multiple days — show dropdown
  const unsignedDays = availableDays.filter(d => !isSignedForDay(d.date));
  const firstUnsignedDate = unsignedDays[0]?.date;
  const firstUnsignedLabel = firstUnsignedDate
    ? format(new Date(firstUnsignedDate + 'T00:00:00'), 'EEE, MMM d')
    : '';

  return (
    <div className="space-y-2">
      {signedDays.length > 0 && signedDays.map(d => (
        <SignedDayBadge key={d.date} date={d.date} saleId={saleId} userEmail={user.email} />
      ))}
      {unsignedDays.length > 0 && (
        <div className="flex gap-0">
          <Button
            onClick={() => handleSignList(firstUnsignedDate)}
            disabled={signing}
            className="flex-1 bg-cyan-600 hover:bg-cyan-700 gap-2 rounded-r-none border-r border-cyan-500"
          >
            {signing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
            {signing ? 'Signing...' : `Sign for ${firstUnsignedLabel}`}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="bg-cyan-600 hover:bg-cyan-700 px-2 rounded-l-none border-l border-cyan-500">
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {unsignedDays.map(d => {
                const label = format(new Date(d.date + 'T00:00:00'), 'EEE, MMM d');
                return (
                  <DropdownMenuItem key={d.date} onClick={() => handleSignList(d.date)}>
                    {label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {unsignedDays.length > 0 && (
        <>
          <label className="flex items-center gap-2 text-xs text-slate-500 justify-center">
            <input type="checkbox" checked={notifyOptIn} onChange={e => setNotifyOptIn(e.target.checked)} />
            Keep me posted about sales like this (optional)
          </label>
          <DiscoverySourceSelect value={discoverySource} onChange={setDiscoverySource} />
        </>
      )}
    </div>
  );
}

function DiscoverySourceSelect({ value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="How did you find this sale?"
      className="w-full text-xs text-slate-500 border border-slate-200 rounded-md px-2 py-1.5 bg-white"
    >
      {DISCOVERY_SOURCES.map(([v, label]) => (
        <option key={v} value={v}>{label}</option>
      ))}
    </select>
  );
}

function SignedDayBadge({ date, saleId, userEmail }) {
  const [position, setPosition] = useState(null);
  useEffect(() => {
    base44.entities.EarlySignIn.filter({ sale_id: saleId, sale_date: date }, 'signed_at', 500)
      .then(all => {
        const idx = all.findIndex(s => s.user_email === userEmail);
        if (idx !== -1) setPosition(idx + 1);
      });
  }, [date, saleId, userEmail]);
  const label = format(new Date(date + 'T00:00:00'), 'EEE, MMM d');
  return (
    <p className="text-center text-sm font-semibold text-green-700">
      {label}: #{position ?? '—'}
    </p>
  );
}