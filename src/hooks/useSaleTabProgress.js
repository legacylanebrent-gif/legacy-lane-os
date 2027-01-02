import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

const hasValue = value => value !== undefined && value !== null && value !== '' && value !== 'unknown';

/** The sale editor sections that already hold information, so their cards can show "in process". */
export default function useSaleTabProgress(saleId, formData, activeTab) {
  const [logged, setLogged] = useState({ communications: 0, labor: 0 });

  // Re-counted on tab change, so an entry just added shows when the operator moves on.
  useEffect(() => {
    if (!saleId) return;
    Promise.all([
      base44.entities.Activity.count({ sale_id: saleId }),
      base44.entities.LaborEntry.count({ sale_id: saleId }),
    ])
      .then(([communications, labor]) => setLogged({ communications, labor }))
      .catch(error => console.error('Could not check section progress:', error.message));
  }, [saleId, activeTab]);

  const [listed, setListed] = useState(false);
  useEffect(() => {
    if (!saleId) return;
    base44.functions.invoke('saleMarketList', { sale_id: saleId, action: 'list' })
      .then(({ data }) => setListed(data.choices.some(c => c.choice === 'list')))
      .catch(error => console.error('Could not check the Marketplace list:', error.message));
  }, [saleId, activeTab]);

  const { access_details: access = {}, ...site } = formData.site_assessment || {};

  return [
    (formData.title || formData.property_address?.street || formData.sale_dates?.length > 0) && 'info',
    formData.images?.length > 0 && 'images',
    formData.images?.some(p => p.name || p.description || p.price > 0) && 'descriptions',
    listed && 'marketplace',
    logged.communications > 0 && 'communications',
    logged.labor > 0 && 'labor',
    Object.values(site).some(hasValue) && 'assessment',
    Object.values(access).some(hasValue) && 'access',
  ].filter(Boolean);
}