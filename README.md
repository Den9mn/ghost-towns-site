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

A private dashboard with Cloudflare AI-crawler activity, Search Console and GA4. It is reached from the About page by clicking the author's name five times quickly. `functions/observatorio/_middleware.js` guards the whole path and answers 404 unless auth is configured.

Environment variables (Cloudflare Pages > Settings > Variables and Secrets, Production; store as secrets):

| Variable | Purpose |
|---|---|
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALLOWED_EMAILS` | Cloudflare Access protection (recommended) |
| `DASHBOARD_PASSWORD` | Alternative: simple password protection, used only when Access is not set |
| `CF_API_TOKEN`, `CF_ZONE_ID` | Cloudflare GraphQL Analytics (token with Zone > Analytics > Read) |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Service account key JSON; the account needs Viewer on GA4 and access to Search Console |
| `GA4_PROPERTY_ID` | Numeric GA4 property ID |
| `GSC_SITE` | Optional, defaults to `sc-domain:ghostpueblos.com` |

Data is cached for 30 minutes; the Refresh button fetches fresh data.
