# Spain's Ghost Towns · 2000 Archive

Static Astro site for the field archive of abandoned villages in Spain (research, photography and editing: Dennis D. Neiman).

- One Markdown file per town and language: `src/content/towns/es/<town>.md`, `src/content/towns/en/<town>.md`
- Photos and plans: `public/img/<town>/`
- Layout (Wikipedia-style infobox, gallery, citation, schema.org JSON-LD): `src/layouts/Town.astro`
- `llms.txt`, `llms-full.txt`, sitemap and `robots.txt` are generated on build
- Live at https://ghostpueblos.com. Set `PUBLIC_NOINDEX=true` to hide a staging copy from search engines.

Cloudflare Pages: framework preset Astro, build command `npm run build`, output directory `dist`.

Deploys: every push to `main` builds on Cloudflare Pages (project `ghost-towns-site`) and goes live on ghostpueblos.com in about a minute.
