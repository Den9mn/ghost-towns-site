# Spain's Ghost Towns · 2000 Archive

Static Astro site for the field archive of abandoned villages in Spain (research, photography and editing: Dennis D. Neiman).

- One Markdown file per town and language: `src/content/towns/es/<town>.md`, `src/content/towns/en/<town>.md`
- Photos and plans: `public/img/<town>/`
- Layout (Wikipedia-style infobox, gallery, citation, schema.org JSON-LD): `src/layouts/Town.astro`
- `llms.txt`, `llms-full.txt`, sitemap and `robots.txt` are generated on build
- Live at https://ghostpueblos.com. Set `PUBLIC_NOINDEX=true` to hide a staging copy from search engines.

Cloudflare Pages: framework preset Astro, build command `npm run build`, output directory `dist`.

Deploys: every push to `main` builds on Cloudflare Pages (project `ghost-towns-site`) and goes live on ghostpueblos.com in about a minute.

## Private stats page (/observatorio/)

An unlisted dashboard with Cloudflare AI-crawler activity, Search Console and GA4. It is not linked from any page; bookmark the address. It has no login by default (it is noindex and disallowed in robots.txt); `functions/observatorio/_middleware.js` adds a login if Access or password variables are set.

Environment variables (Cloudflare Pages > Settings > Variables and Secrets, Production; store as secrets):

| Variable | Purpose |
|---|---|
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALLOWED_EMAILS` | Optional: lock the page with Cloudflare Access |
| `DASHBOARD_PASSWORD` | Optional: lock the page with a password (used only when Access is not set) |
| `CF_API_TOKEN`, `CF_ZONE_ID` | Cloudflare GraphQL Analytics (token with Zone > Analytics > Read) |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Service account key JSON; the account needs Viewer on GA4 and access to Search Console |
| `GA4_PROPERTY_ID` | Numeric GA4 property ID |
| `GSC_SITE` | Optional, defaults to `sc-domain:ghostpueblos.com` |

Data is cached for 30 minutes; the Refresh button fetches fresh data.
