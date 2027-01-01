import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { hiddenFromGallery } from '../../shared/galleryVisibility.ts';

const BASE_URL = 'https://estatesalen.com';

// Google allows up to 1,000 image entries per <url>. The old 10-photo cap was an
// app-side choice, not a platform limit, so every eligible public gallery photo is listed.
const MAX_IMAGES_PER_URL = 1000;

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH',
  'NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT',
  'VT','VA','WA','WV','WI','WY'
];

/**
 * Public marketing, editorial, guide and directory pages that the platform's
 * route-generated sitemap used to supply, so replacing /sitemap.xml with an
 * index loses nothing.
 *
 * Every path here was checked signed-out on the custom domain: HTTP 200, no
 * noindex, canonical pointing at itself, and its own page content. Deliberately
 * absent: signed-in screens and admin routes, generic detail templates that need
 * a record id (/EstateSaleDetail, /ItemDetail, /VendorDetail, /VendorProfile,
 * /BusinessProfile, /estate-sales, /categories, /brands, /companies, /blog-post,
 * /sale-recap, /ContactDetail, /CourseDetail, /SaleLanding, /ReferralLanding,
 * /CompanyLanding), the invite-gated /VendorClaim, nav-shell-only pages with no
 * served content (/AgentPartnerships, /JoinReferralExchange), and duplicates of
 * pages already listed above (/Operators, /EstateSaleCompanyDirectory,
 * /estate-sale-companies duplicate /BrowseOperators; /agent-listing-estate-sale-request
 * duplicates /agent-request; /real-estate-agent-directory duplicates
 * /RealEstateAgentDirectory).
 */
const EXTRA_PUBLIC_PATHS = [
  // Life-transition guides and hubs
  '/pre-probate', '/probate', '/probate-checklist', '/inherited-property',
  '/senior-downsizing', '/assisted-living-transition', '/divorce-property-sale',
  '/foreclosure-cleanout', '/estate-cleanout', '/executor-guide', '/trustee-guide',
  '/heir-guide', '/moving-sale', '/estate-checklist', '/estate-settlement-planner',
  '/items', '/learn',
  // Directories
  '/Vendors', '/RealEstateAgentDirectory', '/probate-realtors',
  // Editorial
  '/CoolFindsBlog', '/TrainingBlog', '/Courses',
  // Marketing and service pages
  '/EstateSaleFinder', '/BizInABox', '/WhyIEstateSalen', '/CaseStudies',
  '/ClientTestimonials', '/CommunityEvents', '/ReferCompany', '/PartnerReferral',
  '/ReferralEligibility',
  // Public sign-up and request landing pages
  '/AgentSignup', '/VendorSignup', '/DIYSaleSignup', '/claim-business', '/agent-request',
];

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isoDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function urlEntry(loc, priority = '0.5', changefreq = 'weekly', images = [], lastmod = null) {
  const lastmodXml = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';

  const imageXml = images.slice(0, MAX_IMAGES_PER_URL).map(img => `    <image:image>
      <image:loc>${escapeXml(img.url)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
    </image:image>`).join('\n');

  return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmodXml}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${imageXml}
  </url>`;
}

// Optional collections must never take the whole feed down (one bad query used to 500 it).
async function optional(label, load) {
  try {
    return await load();
  } catch (error) {
    console.error(`sitemap: skipped ${label}: ${error.message}`);
    return [];
  }
}

/**
 * Photos shown in the public gallery. Mirrors EstateSaleDetail: anything not
 * explicitly excluded from public is gallery-visible; kept/retained photos are not.
 */
function publicGalleryImages(sale, location) {
  const gallery = (sale.images || []).filter(
    img => !img || typeof img === 'string' || (img.excluded_from_public !== true && !hiddenFromGallery(img))
  );

  return gallery
    .map(img => (typeof img === 'string' ? { url: img } : img))
    .filter(img => img && typeof img.url === 'string' && img.url.startsWith('http'))
    .map(img => ({
      url: img.url,
      title: img.name || `${sale.title}${location ? ` — ${location}` : ''} estate sale item`,
      caption: img.description ||
        `Estate sale item from ${sale.title}${location ? ` in ${location}` : ''}. ${(sale.categories || []).slice(0, 3).join(', ')}.`
    }));
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // The sale feed is the reason this endpoint exists: if it fails, fail loudly.
    const sales = await base44.asServiceRole.entities.EstateSale.filter(
      { status: { $in: ['upcoming', 'active'] }, sale_type: { $ne: 'buyout_or_cleanout' } },
      '-created_date',
      500
    );

    const [operators, cityHubs, catHubs, brandHubs, blogPages, companyPages, recaps, priceGuides] = await Promise.all([
      optional('operators', () => base44.asServiceRole.entities.FutureEstateOperator.list('-created_date', 1000)),
      optional('city hubs', () => base44.asServiceRole.entities.SEOCityHub.filter({ status: 'published' }, '-updated_date', 2000)),
      optional('category hubs', () => base44.asServiceRole.entities.SEOCategoryHub.filter({ status: 'published' }, '-updated_date', 500)),
      optional('brand hubs', () => base44.asServiceRole.entities.SEOBrandHub.filter({ status: 'published' }, '-updated_date', 1000)),
      optional('blog pages', () => base44.asServiceRole.entities.SEOPage.filter({ page_type: 'blog', status: 'published' }, '-published_at', 1000)),
      optional('company pages', () => base44.asServiceRole.entities.SEOPage.filter({ page_type: 'company', status: 'published' }, '-updated_date', 500)),
      optional('sale recaps', () => base44.asServiceRole.entities.SaleRecap.filter({ status: 'published' }, '-updated_date', 500)),
      // ItemKnowledge has no `status` field. Its public visibility flag is
      // public_status === 'approved_public'; private / review_needed / rejected
      // records are never listed here.
      optional('price guides', () => base44.asServiceRole.entities.ItemKnowledge.filter({ public_status: 'approved_public' }, '-updated_date', 2000)),
    ]);

    const entries = [];

    // Static high-priority pages
    entries.push(urlEntry(`${BASE_URL}/`, '1.0', 'daily'));
    entries.push(urlEntry(`${BASE_URL}/SearchByState`, '0.9', 'weekly'));
    entries.push(urlEntry(`${BASE_URL}/BrowseOperators`, '0.9', 'weekly'));
    entries.push(urlEntry(`${BASE_URL}/BrowseItems`, '0.8', 'weekly'));
    entries.push(urlEntry(`${BASE_URL}/OperatorPackages`, '0.8', 'monthly'));
    entries.push(urlEntry(`${BASE_URL}/StartYourCompany`, '0.8', 'monthly'));
    entries.push(urlEntry(`${BASE_URL}/CompareEstateSales`, '0.7', 'monthly'));
    entries.push(urlEntry(`${BASE_URL}/HowToUse`, '0.6', 'monthly'));
    entries.push(urlEntry(`${BASE_URL}/blog`, '0.8', 'daily'));
    entries.push(urlEntry(`${BASE_URL}/wanted`, '0.7', 'daily'));
    entries.push(urlEntry(`${BASE_URL}/price-guide`, '0.7', 'weekly'));

    // Public pages carried over from the generated sitemap (see EXTRA_PUBLIC_PATHS)
    for (const path of EXTRA_PUBLIC_PATHS) {
      entries.push(urlEntry(`${BASE_URL}${path}`, '0.6', 'monthly'));
    }

    // State pages
    for (const state of US_STATES) {
      entries.push(urlEntry(`${BASE_URL}/StateCities?state=${state}`, '0.8', 'weekly'));
    }

    // Public sale pages — canonical URL is the id-based detail route the site itself
    // declares canonical, with every gallery photo as an image entry.
    let saleImageTotal = 0;
    for (const sale of sales) {
      if (!sale?.id) continue;

      const city = sale.property_address?.city || '';
      const state = sale.property_address?.state || '';
      const location = city && state ? `${city}, ${state}` : '';
      const images = publicGalleryImages(sale, location);
      saleImageTotal += images.length;

      entries.push(urlEntry(
        `${BASE_URL}/EstateSaleDetail?id=${sale.id}`,
        '0.9',
        'daily',
        images,
        isoDate(sale.updated_date)
      ));
    }

    // State finder pages
    const statesWithOperators = [...new Set(operators.map(op => op.state).filter(Boolean))];
    for (const state of statesWithOperators) {
      entries.push(urlEntry(`${BASE_URL}/EstateSaleFinder?state=${state}`, '0.7', 'weekly'));
    }

    // City / County hub pages
    for (const hub of cityHubs) {
      if (hub.slug) entries.push(urlEntry(`${BASE_URL}/estate-sales?slug=${encodeURIComponent(hub.slug)}`, '0.8', 'weekly', [], isoDate(hub.updated_date)));
    }

    // Category hub pages
    for (const hub of catHubs) {
      if (hub.slug) entries.push(urlEntry(`${BASE_URL}/categories?slug=${encodeURIComponent(hub.slug)}`, '0.7', 'weekly', [], isoDate(hub.updated_date)));
    }

    // Brand hub pages
    for (const hub of brandHubs) {
      if (hub.slug) entries.push(urlEntry(`${BASE_URL}/brands?slug=${encodeURIComponent(hub.slug)}`, '0.6', 'weekly', [], isoDate(hub.updated_date)));
    }

    // Blog posts
    for (const post of blogPages) {
      if (post.slug) entries.push(urlEntry(`${BASE_URL}/blog-post?slug=${encodeURIComponent(post.slug)}`, '0.7', 'monthly', [], isoDate(post.published_at || post.updated_date)));
    }

    // Company profile pages
    for (const page of companyPages) {
      if (page.slug) entries.push(urlEntry(`${BASE_URL}/companies?slug=${encodeURIComponent(page.slug)}`, '0.6', 'monthly', [], isoDate(page.updated_date)));
    }

    // Sale recaps
    for (const recap of recaps) {
      if (recap.slug) entries.push(urlEntry(`${BASE_URL}/sale-recap?slug=${encodeURIComponent(recap.slug)}`, '0.7', 'monthly', [], isoDate(recap.updated_date)));
    }

    // Price guides (approved public ItemKnowledge only)
    for (const kg of priceGuides) {
      if (kg.slug) entries.push(urlEntry(`${BASE_URL}/price-guide?slug=${encodeURIComponent(kg.slug)}`, '0.7', 'weekly', [], isoDate(kg.updated_date)));
    }

    // A duplicated record (two hubs sharing one slug) must never emit two <url> entries.
    const seenLocs = new Set();
    const uniqueEntries = entries.filter(entry => {
      const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
      if (!loc || seenLocs.has(loc)) return false;
      seenLocs.add(loc);
      return true;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${uniqueEntries.join('\n')}
</urlset>`;

    console.log(`sitemap: ${uniqueEntries.length} urls, ${sales.length} sales, ${saleImageTotal} sale images`);

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        // Short cache so a publish or photo update reaches the feed quickly.
        'Cache-Control': 'public, max-age=300, s-maxage=300',
      },
    });
  } catch (error) {
    console.error('sitemap: generation failed', error.message);
    return new Response(`Error generating sitemap: ${error.message}`, { status: 500 });
  }
});