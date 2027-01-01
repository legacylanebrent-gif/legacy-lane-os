// Canonical publication payload builder.
// Single source of truth for what a canonical EstateSalen Sale looks like when published
// to any destination. Privacy filtering lives here — destination adapters never build
// payloads from raw database records.

import { hiddenFromGallery } from './galleryVisibility.ts';

export const PUBLICATION_SCHEMA_VERSION = 'estatesalen.publication.v1';

// Deterministic currentness marker: sale update time + inventory signature.
// A publication is current when this equals the stored source_version.
export function computeSourceVersion(sale, items) {
  let latestItem = '';
  let soldCount = 0;
  for (const it of items) {
    if (it.updated_date && it.updated_date > latestItem) latestItem = it.updated_date;
    if (it.status === 'sold') soldCount += 1;
  }
  return `${sale.updated_date || ''}|${items.length}|${soldCount}|${latestItem}`;
}

// Public-safe media: strip operator-internal image metadata (AI synopsis, skip flags,
// internal pricing intelligence).
function publicImage(img) {
  if (!img) return null;
  if (typeof img === 'string') return { url: img, name: null, description: null };
  return {
    url: img.url || null,
    name: img.name || null,
    description: img.description || null
  };
}

// Public-safe item: canonical item ID + approved public fields only.
// NEVER expose: buyer_name, buyer_contact, payment_method_used, payment_notes,
// included_in_settlement, internal pricing intelligence, marketplace sync metadata.
export function publicItem(it) {
  return {
    id: it.id,
    title: it.title || null,
    description: it.description || null,
    category: it.category || null,
    subcategory: it.subcategory || null,
    brand: it.brand || null,
    condition: it.condition || null,
    price: typeof it.price === 'number' ? it.price : null,
    sold_status: it.status || 'available',
    sold_price: typeof it.sold_price === 'number' ? it.sold_price : null,
    featured: !!it.featured,
    images: (it.images || []).map(publicImage),
    updated_date: it.updated_date || null
  };
}

// Phase 3D.3 — markdown-safe public text. Canonical descriptions may contain
// presentation markdown (**bold**, [links], headings, code). Meta/SEO
// projections must never leak raw markup.
export function stripMarkdownBody(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/`{1,3}([^`]*)`{1,3}/g, '$1')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Single-line variant for title/meta/OG/structured-data fields.
export function stripMarkdownText(text) {
  if (typeof text !== 'string') return null;
  const out = stripMarkdownBody(text).replace(/\s+/g, ' ').trim();
  return out || null;
}

const ADDRESS_REVEAL_MS = 24 * 60 * 60 * 1000;

function to24Hour(time) {
  if (!time) return '00:00';
  if (!/AM|PM/i.test(time)) return time.length >= 4 ? time : time.padStart(5, '0');
  const [t, modifier] = time.split(' ');
  let [hours, minutes] = t.split(':');
  if (modifier?.toUpperCase() === 'PM' && hours !== '12') hours = String(parseInt(hours, 10) + 12);
  if (modifier?.toUpperCase() === 'AM' && hours === '12') hours = '00';
  return `${hours.padStart(2, '0')}:${(minutes || '00').padStart(2, '0')}`;
}

// The street address of a sale is public only from 24 hours before it starts
// until it ends. Every public payload — the operator's own website included —
// is built through publicSale(), so no page or feed can reveal it earlier.
export function isPublicAddressRevealed(sale) {
  const status = sale?.status;
  if (status === 'completed' || status === 'archived') return false;

  const dated = (sale?.sale_dates || [])
    .filter((d) => d?.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const first = dated[0];
  if (!first) return false;

  const [year, month, day] = String(first.date).split('-').map(Number);
  if (!year || !month || !day) return false;

  const [hours, minutes] = first.start_time ? to24Hour(first.start_time).split(':').map(Number) : [0, 0];
  const startMs = Date.UTC(year, month - 1, day, hours || 0, minutes || 0);
  return Date.now() >= startMs - ADDRESS_REVEAL_MS;
}

// Public-safe sale: operational truth only.
// NEVER expose: commission fields, revenue, estimated_value, SEO internals,
// schema_json, views/saves, featured pricing, admin metadata.
export function publicSale(sale) {
  const addr = sale.property_address || {};
  const reveal = isPublicAddressRevealed(sale);
  return {
    id: sale.id,
    company_id: sale.company_id || null,
    title: sale.title || null,
    description: sale.description || null,
    status: sale.status || null,
    sale_type: sale.sale_type || null,
    sale_dates: sale.sale_dates || [],
    address: {
      // Street and map pin stay out of every public payload until the window opens.
      street: reveal ? addr.street || null : null,
      city: addr.city || null,
      state: addr.state || null,
      zip: addr.zip || null,
      region: addr.region || null,
      formatted_address: reveal ? addr.formatted_address || null : null
    },
    location: reveal ? sale.location || null : null,
    categories: sale.categories || [],
    payment_methods: sale.payment_methods || [],
    total_items: sale.total_items || 0,
    parking_info: sale.parking_info || null,
    special_notes: sale.special_notes || null,
    // Chapter 13 P1 — retained-private photos never reach any public payload:
    // the client kept that merchandise, so the photo stays out of the public gallery,
    // operator websites, and marketing surfaces.
    images: (sale.images || [])
      .filter(img => !img || typeof img === 'string' || (img.excluded_from_public !== true && !hiddenFromGallery(img)))
      .map(publicImage)
  };
}

export function buildCanonicalSalePayload({ sale, items, company, publication, event }) {
  return {
    schema: PUBLICATION_SCHEMA_VERSION,
    event: event || 'publish',
    generated_at: new Date().toISOString(),
    company: {
      id: (company && company.id) || sale.company_id || null,
      legal_name: (company && company.legal_name) || null,
      display_name: (company && company.display_name) || null
    },
    publication: {
      id: (publication && publication.id) || null,
      status: (publication && publication.status) || null,
      external_reference: (publication && publication.external_reference) || null,
      source_version: computeSourceVersion(sale, items)
    },
    sale: publicSale(sale),
    items: (items || []).map(publicItem)
  };
}