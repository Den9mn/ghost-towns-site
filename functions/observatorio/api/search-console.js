// Google Search Console performance. Env: GOOGLE_SERVICE_ACCOUNT_KEY, GSC_SITE (default sc-domain:ghostpueblos.com).
import { googleFetch } from '../../../functions-lib/google.js';
import { rangeFrom, isoDate, cached } from '../../../functions-lib/util.js';

export async function onRequestGet({ request, env }) {
  const { days, fresh } = rangeFrom(request);
  return cached(request, 'gsc', days, fresh, async () => {
    const site = env.GSC_SITE || 'sc-domain:ghostpueblos.com';
    const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
    // Search Console data lags about 2 days.
    const end = new Date(Date.now() - 2 * 86400_000);
    const start = new Date(end.getTime() - (days - 1) * 86400_000);
    const base = { startDate: isoDate(start), endDate: isoDate(end), dataState: 'all' };
    const [daily, queries, pages, countries] = await Promise.all([
      googleFetch(env, url, { ...base, dimensions: ['date'], rowLimit: 500 }),
      googleFetch(env, url, { ...base, dimensions: ['query'], rowLimit: 25 }),
      googleFetch(env, url, { ...base, dimensions: ['page'], rowLimit: 25 }),
      googleFetch(env, url, { ...base, dimensions: ['country'], rowLimit: 10 }),
    ]);
    const map = (r) => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position });
    return {
      site, startDate: base.startDate, endDate: base.endDate,
      daily: (daily.rows || []).map(map),
      queries: (queries.rows || []).map(map),
      pages: (pages.rows || []).map(map),
      countries: (countries.rows || []).map(map),
    };
  });
}
