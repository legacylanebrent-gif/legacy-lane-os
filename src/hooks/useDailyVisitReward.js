import { useEffect } from 'react';
import { awardPoints } from '@/lib/rewardPoints';

/**
 * Records today's platform visit (and any streak tier the server calculates).
 * Attempted at most once per Eastern day per browser; the server enforces the
 * real limit, so a cleared browser cannot earn extra points.
 */
export default function useDailyVisitReward() {
  useEffect(() => {
    const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
    const storageKey = `rewardDailyVisit:${dayKey}`;
    try {
      if (localStorage.getItem(storageKey)) return;
    } catch {
      // storage unavailable — still let the server decide
    }

    let cancelled = false;
    (async () => {
      const result = await awardPoints('daily_visit', { notes: 'Daily platform visit' });
      if (cancelled || !result) return;
      try { localStorage.setItem(storageKey, '1'); } catch { /* ignore */ }
    })();

    return () => { cancelled = true; };
  }, []);
}