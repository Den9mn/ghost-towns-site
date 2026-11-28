// AI crawler and search bot hits on ghostpueblos.com, from the Cloudflare GraphQL Analytics API.
// Env: CF_API_TOKEN (Zone > Analytics > Read), CF_ZONE_ID.
import { rangeFrom, isoDate, cached } from '../../../functions-lib/util.js';

// [name shown, user-agent substring, operator, kind]
export const BOTS = [
  ['GPTBot', 'GPTBot', 'OpenAI', 'training'],
  ['OAI-SearchBot', 'OAI-SearchBot', 'OpenAI', 'search'],
  ['ChatGPT-User', 'ChatGPT-User', 'OpenAI', 'user'],
  ['ClaudeBot', 'ClaudeBot', 'Anthropic', 'training'],
  ['Claude-SearchBot', 'Claude-SearchBot', 'Anthropic', 'search'],
  ['Claude-User', 'Claude-User', 'Anthropic', 'user'],
  ['PerplexityBot', 'PerplexityBot', 'Perplexity', 'search'],
  ['Perplexity-User', 'Perplexity-User', 'Perplexity', 'user'],
  ['Google-CloudVertexBot', 'Google-CloudVertexBot', 'Google', 'training'],
  ['GoogleOther', 'GoogleOther', 'Google', 'training'],
  ['Googlebot', 'Googlebot', 'Google', 'search'],
  ['Bingbot', 'bingbot', 'Microsoft', 'search'],
  ['Applebot', 'Applebot', 'Apple', 'search'],
  ['Amazonbot', 'Amazonbot', 'Amazon', 'training'],
  ['Meta-ExternalAgent', 'meta-externalagent', 'Meta', 'training'],
  ['Meta-ExternalFetcher', 'meta-externalfetcher', 'Meta', 'user'],
  ['Bytespider', 'Bytespider', 'ByteDance', 'training'],
  ['CCBot', 'CCBot', 'Common Crawl', 'training'],
  ['DuckAssistBot', 'DuckAssistBot', 'DuckDuckGo', 'search'],
  ['MistralAI-User', 'MistralAI-User', 'Mistral', 'user'],
  ['cohere-ai', 'cohere-ai', 'Cohere', 'training'],
  ['YouBot', 'YouBot', 'You.com', 'search'],
];

const classify = (ua = '') => {
  const lower = ua.toLowerCase();
  return BOTS.find(([, needle]) => lower.includes(needle.toLowerCase()));
};

async function gql(env, query, variables) {
  const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const data = await res.json();
  if (data.errors?.length) throw new Error(data.errors.map((e) => e.message).join('; '));
  if (!res.ok) throw new Error(`Cloudflare API HTTP ${res.status}`);
  return data.data.viewer.zones[0];
}

const BOT_FILTER = BOTS.map(([, needle]) => `{ userAgent_like: "%${needle}%" }`).join(', ');

export async function onRequestGet({ request, env }) {
  const { days, fresh } = rangeFrom(request);
  return cached(request, 'cloudflare', days, fresh, async () => {
    if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) throw new Error('CF_API_TOKEN and CF_ZONE_ID are not set yet');
    const zone = env.CF_ZONE_ID;
    const notes = [];

    // How far back this Cloudflare plan lets us read request-level data.
    let lookbackDays = days;
    try {
      const s = await gql(env, `query($zone: String!) { viewer { zones(filter: { zoneTag: $zone }) {
        settings { httpRequestsAdaptiveGroups { enabled notOlderThan } } } } }`, { zone });
      const cfg = s.settings?.httpRequestsAdaptiveGroups;
      if (cfg?.notOlderThan) {
        const maxDays = Math.floor(cfg.notOlderThan / 86400);
        if (maxDays < days) {
          lookbackDays = Math.max(maxDays, 1);
          notes.push(`Your Cloudflare plan keeps per-bot detail for ${lookbackDays} days, so the bot charts cover the last ${lookbackDays} days.`);
        }
      }
    } catch { /* settings are optional; fall back to the requested range */ }

    // One query per day keeps each window inside the plan's maximum query span.
    const now = new Date();
    const windows = [];
    for (let i = 0; i < lookbackDays; i++) {
      const until = new Date(now.getTime() - i * 86400_000);
      const since = new Date(until.getTime() - 86400_000);
      windows.push([since, until]);
    }
    const q = `query($zone: String!, $since: Time!, $until: Time!) { viewer { zones(filter: { zoneTag: $zone }) {
      httpRequestsAdaptiveGroups(limit: 5000, filter: { datetime_geq: $since, datetime_lt: $until, OR: [${BOT_FILTER}] }, orderBy: [count_DESC]) {
        count dimensions { date userAgent clientRequestPath edgeResponseStatus }
      } } } }`;
    const results = await Promise.all(windows.map(([since, until]) =>
      gql(env, q, { zone, since: since.toISOString(), until: until.toISOString() })
        .then((z) => z.httpRequestsAdaptiveGroups)
        .catch((e) => ({ error: e.message }))));

    const byBot = {}; const byDate = {}; const byPath = {}; const recentPaths = {};
    let failed = 0; let firstError = '';
    for (const rows of results) {
      if (rows.error) { failed++; firstError ||= rows.error; continue; }
      for (const r of rows) {
        const bot = classify(r.dimensions.userAgent);
        if (!bot) continue;
        const [name, , operator, kind] = bot;
        const d = r.dimensions.date;
        byBot[name] ||= { name, operator, kind, hits: 0, errors: 0 };
        byBot[name].hits += r.count;
        if (r.dimensions.edgeResponseStatus >= 400) byBot[name].errors += r.count;
        byDate[d] ||= {};
        byDate[d][kind] = (byDate[d][kind] || 0) + r.count;
        const p = r.dimensions.clientRequestPath;
        byPath[p] ||= { path: p, hits: 0, bots: {} };
        byPath[p].hits += r.count;
        byPath[p].bots[name] = (byPath[p].bots[name] || 0) + r.count;
      }
    }
    if (failed === results.length) throw new Error(firstError);
    if (failed) notes.push(`${failed} of ${results.length} days could not be read: ${firstError}`);

    // Whole-site totals (humans and bots), kept for a long time on every plan.
    let totals = [];
    try {
      const start = new Date(now.getTime() - (days - 1) * 86400_000);
      const t = await gql(env, `query($zone: String!, $start: Date!, $end: Date!) { viewer { zones(filter: { zoneTag: $zone }) {
        httpRequests1dGroups(limit: 100, filter: { date_geq: $start, date_leq: $end }, orderBy: [date_ASC]) {
          dimensions { date } sum { requests pageViews } uniq { uniques } } } } }`,
      { zone, start: isoDate(start), end: isoDate(now) });
      totals = t.httpRequests1dGroups.map((r) => ({ date: r.dimensions.date, requests: r.sum.requests, pageViews: r.sum.pageViews, visitors: r.uniq.uniques }));
    } catch (e) { notes.push('Site totals unavailable: ' + e.message); }

    return {
      lookbackDays,
      notes,
      bots: Object.values(byBot).sort((a, b) => b.hits - a.hits),
      daily: Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).map(([date, k]) => ({ date, ...k })),
      paths: Object.values(byPath).sort((a, b) => b.hits - a.hits).slice(0, 25)
        .map((p) => ({ ...p, bots: Object.entries(p.bots).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} ${c}`).join(', ') })),
      totals,
    };
  });
}
