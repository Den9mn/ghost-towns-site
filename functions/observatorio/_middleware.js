// Wraps everything under /observatorio/ (the unlisted stats page and its data endpoints).
// The page is open by default (Den's choice, 2026-11-28): unlinked, noindex and disallowed in robots.txt.
// API keys stay in Pages environment variables and are only used here, server-side.
// To lock it later, set either option below and the whole path then requires it.
//
// Option A: Cloudflare Access in front of ghostpueblos.com/observatorio.
//   Env vars: ACCESS_TEAM_DOMAIN (e.g. https://ghostpueblos.cloudflareaccess.com),
//             ACCESS_AUD (the application's "Application Audience (AUD) Tag"),
//             ALLOWED_EMAILS (comma separated).
//   The JWT that Access adds is verified here too, so the page stays closed on
//   any hostname Access does not cover (for example ghost-towns-site.pages.dev).
// Option B: HTTP password. Env var DASHBOARD_PASSWORD (any user name works).
import { verifyAccessJwt } from '../../functions-lib/access.js';

const PRIVATE_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const notFound = () => new Response('Not found', { status: 404, headers: PRIVATE_HEADERS });
const PROTECTED = (env) => Boolean((env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD) || env.DASHBOARD_PASSWORD);

function safeEqual(a, b) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

async function authorised(request, env) {
  if (env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD) {
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token) return false;
    const claims = await verifyAccessJwt(token, env.ACCESS_TEAM_DOMAIN, env.ACCESS_AUD);
    if (!claims) return false;
    const allowed = (env.ALLOWED_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
    return allowed.length > 0 && allowed.includes(String(claims.email || '').toLowerCase());
  }
  if (env.DASHBOARD_PASSWORD) {
    const h = request.headers.get('Authorization') || '';
    if (!h.startsWith('Basic ')) return 'challenge';
    let decoded = '';
    try { decoded = atob(h.slice(6)); } catch { return 'challenge'; }
    const pass = decoded.slice(decoded.indexOf(':') + 1);
    return safeEqual(pass, env.DASHBOARD_PASSWORD) ? true : 'challenge';
  }
  return false;
}

export async function onRequest(context) {
  const ok = PROTECTED(context.env) ? await authorised(context.request, context.env).catch(() => false) : true;
  if (ok === 'challenge') {
    return new Response('Authentication required', {
      status: 401,
      headers: { ...PRIVATE_HEADERS, 'WWW-Authenticate': 'Basic realm="observatorio", charset="UTF-8"' },
    });
  }
  if (ok !== true) return notFound();
  const res = await context.next();
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(PRIVATE_HEADERS)) out.headers.set(k, v);
  return out;
}
