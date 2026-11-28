// Which data sources are configured (never returns secret values).
export function onRequestGet({ env }) {
  let serviceAccount = null;
  try { serviceAccount = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_KEY || 'null')?.client_email || null; } catch { serviceAccount = 'invalid JSON'; }
  return Response.json({
    auth: env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD ? 'Cloudflare Access' : env.DASHBOARD_PASSWORD ? 'password' : 'open',
    cloudflare: Boolean(env.CF_API_TOKEN && env.CF_ZONE_ID),
    google: Boolean(serviceAccount),
    serviceAccount,
    ga4: Boolean(env.GA4_PROPERTY_ID),
    gscSite: env.GSC_SITE || 'sc-domain:ghostpueblos.com',
  });
}
