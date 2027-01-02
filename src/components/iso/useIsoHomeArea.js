import { useEffect } from 'react';
import { base44 } from '@/api/base44Client';

/** Fills a new search's blank city, state and ZIP from the signed-in user's profile. */
export default function useIsoHomeArea(open, setDraft) {
  useEffect(() => {
    if (!open) return;
    const fill = (area) => setDraft((draft) => ({
      ...draft,
      city: draft.city || area.city || '',
      state: draft.state || area.state || '',
      zip_code: draft.zip_code || area.zip_code || '',
    }));

    base44.auth.me().then(async (user) => {
      const area = {
        city: user.city || user.business_address_city,
        state: user.state || user.business_address_state,
        zip_code: user.address_zip || user.zip_code || user.business_address_zip,
      };
      fill(area);
      // Personal profiles have no state, so look it (and any missing city) up from the ZIP.
      const zip = (area.zip_code || '').slice(0, 5);
      if ((area.city && area.state) || zip.length !== 5) return;
      const res = await fetch(`https://api.zippopotam.us/us/${zip}`);
      if (!res.ok) return;
      const place = (await res.json()).places?.[0];
      if (place) fill({ city: place['place name'], state: place['state abbreviation'] });
    });
  }, [open]);
}