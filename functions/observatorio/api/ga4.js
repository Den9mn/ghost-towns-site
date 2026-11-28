// Google Analytics 4 (Data API). Env: GOOGLE_SERVICE_ACCOUNT_KEY, GA4_PROPERTY_ID (the number, not G-...).
import { googleFetch } from '../../../functions-lib/google.js';
import { rangeFrom, cached } from '../../../functions-lib/util.js';

// Referrers that are AI assistants.
const AI_SOURCES = '(chatgpt|openai|perplexity|claude|anthropic|gemini|bard|copilot|deepseek|mistral|you\\.com|phind|meta\\.ai|grok)';

export async function onRequestGet({ request, env }) {
  const { days, fresh } = rangeFrom(request);
  return cached(request, 'ga4', days, fresh, async () => {
    if (!env.GA4_PROPERTY_ID) throw new Error('GA4_PROPERTY_ID is not set yet');
    const id = String(env.GA4_PROPERTY_ID).replace(/\D/g, '');
    const dateRanges = [{ startDate: `${days - 1}daysAgo`, endDate: 'today' }];
    const data = await googleFetch(env, `https://analyticsdata.googleapis.com/v1beta/properties/${id}:batchRunReports`, {
      requests: [
        { dateRanges, dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }] },
        { dateRanges, dimensions: [{ name: 'sessionSourceMedium' }], metrics: [{ name: 'sessions' }, { name: 'activeUsers' }], limit: 15, orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] },
        { dateRanges, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], limit: 20, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] },
        { dateRanges, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
          dimensionFilter: { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'PARTIAL_REGEXP', value: AI_SOURCES, caseSensitive: false } } },
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] },
        { dateRanges, dimensions: [{ name: 'country' }], metrics: [{ name: 'activeUsers' }], limit: 10, orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }] },
      ],
    });
    const rows = (rep) => (rep.rows || []).map((r) => ({
      key: r.dimensionValues[0].value,
      values: r.metricValues.map((m) => Number(m.value)),
    }));
    const [daily, sources, pages, ai, countries] = data.reports.map(rows);
    return {
      daily: daily.map((r) => ({ date: `${r.key.slice(0, 4)}-${r.key.slice(4, 6)}-${r.key.slice(6)}`, users: r.values[0], sessions: r.values[1], views: r.values[2] })),
      sources: sources.map((r) => ({ key: r.key, sessions: r.values[0], users: r.values[1] })),
      pages: pages.map((r) => ({ key: r.key, views: r.values[0], users: r.values[1] })),
      ai: ai.map((r) => ({ key: r.key, sessions: r.values[0], users: r.values[1] })),
      countries: countries.map((r) => ({ key: r.key, users: r.values[0] })),
    };
  });
}
