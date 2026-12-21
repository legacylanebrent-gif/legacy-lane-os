import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// The sitemap index at /sitemap.xml points at the live /functions/sitemap feed,
// so there is nothing to rebuild: this tells Google Search Console to re-read it.
const SITEMAP_URL = 'https://estatesalen.com/sitemap.xml';
const SITE_HOST = 'estatesalen.com';
const GSC = 'https://www.googleapis.com/webmasters/v3';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');
    const auth = { Authorization: `Bearer ${accessToken}` };

    const sitesRes = await fetch(`${GSC}/sites`, { headers: auth, signal: AbortSignal.timeout(15000) });
    const sitesBody = await sitesRes.json().catch(() => ({}));
    if (!sitesRes.ok) {
      return Response.json(
        { submitted: false, error: 'site_list_failed', status: sitesRes.status, detail: sitesBody },
        { status: 502 },
      );
    }

    const sites = (sitesBody.siteEntry || []).map((s) => s.siteUrl).filter(Boolean);
    const site = sites.find((s) => s === `sc-domain:${SITE_HOST}`) || sites.find((s) => s.includes(SITE_HOST));
    if (!site) {
      return Response.json({ submitted: false, error: 'no_verified_property', sites }, { status: 404 });
    }

    const sitemapRes = await fetch(SITEMAP_URL, { signal: AbortSignal.timeout(20000) });
    if (!sitemapRes.ok) {
      return Response.json(
        { submitted: false, error: 'sitemap_unreachable', status: sitemapRes.status, sitemap: SITEMAP_URL },
        { status: 502 },
      );
    }

    const submitRes = await fetch(
      `${GSC}/sites/${encodeURIComponent(site)}/sitemaps/${encodeURIComponent(SITEMAP_URL)}`,
      { method: 'PUT', headers: auth, signal: AbortSignal.timeout(20000) },
    );
    const submitBody = submitRes.ok ? null : await submitRes.json().catch(() => null);

    if (!submitRes.ok) {
      return Response.json(
        { submitted: false, site, sitemap: SITEMAP_URL, status: submitRes.status, detail: submitBody },
        { status: 502 },
      );
    }

    return Response.json({
      submitted: true,
      site,
      sitemap: SITEMAP_URL,
      submitted_at: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ submitted: false, error: error.message }, { status: 500 });
  }
}