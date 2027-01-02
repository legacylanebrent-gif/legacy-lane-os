import { jobOf } from '@/lib/photoAnalysisState';

const hasValue = value => value !== undefined && value !== null && value !== '' && value !== 'unknown';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What is finished and what is still open in each sale editor step before publishing. */
export function publishChecklist(formData, listedCount) {
  const address = formData.property_address || {};
  const missing = [
    !formData.title?.trim() && 'title',
    !formData.sale_type && 'sale type',
    !(address.street && address.city) && 'address',
    !formData.sale_dates?.length && 'sale dates',
  ].filter(Boolean);

  const photos = formData.images || [];
  // Multi-item and hidden photos need no title or price of their own.
  const items = photos.filter(p => !p.skip_item && !p.excluded_from_public && jobOf(p)?.classification !== 'group');
  const described = items.filter(p => p.name && p.description).length;
  const priced = items.filter(p => Number(p.price) > 0).length;

  const { access_details: access = {}, ...site } = formData.site_assessment || {};
  const assessed = Object.values(site).some(hasValue);
  const planned = Object.values(access).some(hasValue);

  return [
    { tab: 'info', label: 'Sale Info', done: !missing.length,
      detail: missing.length ? `Missing: ${missing.join(', ')}.` : 'Title, type, address and dates are filled in.' },
    { tab: 'images', label: 'Images', done: photos.length > 0,
      detail: photos.length ? `${plural(photos.length, 'photo')} added.` : 'No photos added yet.' },
    { tab: 'descriptions', label: 'Descriptions & Pricing',
      done: items.length > 0 && described === items.length && priced === items.length,
      detail: items.length
        ? `${described} of ${items.length} described, ${priced} of ${items.length} priced.`
        : 'No items to describe or price yet.' },
    { tab: 'marketplace', label: 'Marketplace', done: listedCount > 0,
      detail: listedCount === null ? 'Checking your list…'
        : listedCount ? `${plural(listedCount, 'item')} on your list.`
        : 'Nothing picked, so nothing will go to the Marketplace.' },
    { tab: 'assessment', label: 'Site Assessment', done: assessed,
      detail: assessed ? 'Answers recorded.' : 'Not filled in yet.' },
    { tab: 'access', label: 'Property Access Plan', done: planned,
      detail: planned ? 'Access details recorded.' : 'Not filled in yet.' },
  ];
}