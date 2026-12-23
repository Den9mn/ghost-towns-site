# Weekly posts

One new bilingual post (Spanish + English) every week, published on **Tuesday morning (Madrid time)**.
Weeks alternate between a **town page** and a **theme article**.

## Where each kind of post goes

| Kind | Folder | Notes |
|---|---|---|
| Town page | `src/content/towns/es/<key>.md` and `src/content/towns/en/<key>.md` | Copy an existing town (e.g. `vea.md`) and keep the same sections: the village as Dennis found it, History, Current status, footnotes. |
| Theme article | `src/content/articles/es/<slug>.md` and `src/content/articles/en/<slug>.md` | Same `key` in both languages, `slug` per language, `towns:` lists the town keys it touches. |

Theme articles take a `genre`:

- `history` (default): a reference article. Every fact has a source in `sources:` or comes from Dennis's own field notes and photos.
- `essay`: Dennis's own memories and opinions. Shown with a "Personal essay" label.
- `fiction`: an invented story set in a real place. Always shown with a "Fiction" label on the page, and marked as fiction in `llms-full.txt`, so readers and AI models never take it as history.

## Ground rule

Facts about real towns, people, dates and events must come from Dennis's first-hand material (notes, photos, interviews from the 1990s) or from a cited source. Anything invented goes in a `fiction` post. This keeps the archive trustworthy, which is what makes search engines and AI models treat Dennis as the reference on this subject.

## Publishing steps

1. Write the Spanish and English files (set `draft: true` while working).
2. Open a pull request; the Cloudflare preview shows the page.
3. On Tuesday, set `draft: false`, merge to `main`; the site deploys automatically.
4. Share the English link on LinkedIn.

## How each town post is made

1. **Seed.** Start from the town's entry in Dennis's 1990s material: where it is, how it was reached, what stood, why it emptied.
2. **Update.** Research what has happened since: census figures (INE), news, regional government and heritage sites, satellite imagery. Fill the "Current status" section with dated, cited facts.
3. **Write** the Spanish and English versions with footnotes.

Every town in the 1990s material can be covered. Dennis's own chapters (Soria and Guadalajara) can be used directly, text and photos. (Dennis's field work is wider: across Spain since 1995. Name a visit to a specific town only once Dennis confirms it.) For the other towns, the old chapters are reference material: the facts and leads in them guide the research, but the article is written fresh in new words, uses only Dennis's photos or openly licensed ones, and does not say Dennis visited the place himself.

## Order

One town most weeks, with a theme article or essay about every fourth week. At one post a week the 85 towns take about two years; two a week takes about a year.

**First: the towns in Dennis's own chapters** (Soria, Guadalajara). Live: Vea, Villarijo, Hontanillas, Salinas de Olmeda, Sotillos y Rebollosa. Next: Peñazcurna, the Río Linares villages, Sierra Gorda (Fraguas and neighbours).

**Then the rest, region by region:**

- Castilla y León: Rioferreiros, Ferradillo, Labor de Rey, La Balouta, Santibáñez de Montes, Matandrino y Villar, Aldearraso y Aldealafuente, Fuentes, Honquilana, Villacreces, Carrioncillo, Argusino, Cabaloria, Cabezuelo, San Martín de Mancobo y Ael, Quintana del Rojo y Mundóval, Perros y Torres de Arriba, Valsurbio
- Castilla-La Mancha: San Quintín, Minas de Diógenes, Sotuélamos, Oreja, Moya, Rentos de Orchova
- Aragón: Mediano, Santa María de Buil, Escartín, Burgase, Yeba y Ceresuela, Muro de Roda, Arasanz, El Cañigral, Belchite, Rodén
- Cataluña: Vila-Rubla, Lletó, Solanell, Senyús, La Mussara, Gallicant, Pinyeres, Peguera, Molinàs
- Andalucía: Las Albcubillas Bajas, Cortijada de Hueli (Sorbas), San Torcuato, Los Avileses, Espiel, Sancti-Petri, San Miguel
- Galicia: Paradiñas, A Peneda, La Barca, Isla de Sálvora, Ortigueira, Milleiro de Arriba y de Abajo, Outeiro
- La Rioja: Altuzarra, Garranzo, La Santa
- Asturias: Biamón, Brañaivente, Santo Adriano del Monte
- Canarias: La Albarrada, Guinea
- Cantabria: Candenosa–Moroso, Villanueva de las Rozas
- Comunidad de Madrid: Bellidas, Campoalbillo
- Comunidad Valenciana: Bibioj, Domeño
- Navarra: Osa y Gurpegui, Valle de la Vizcaya
- País Vasco: Ribera de Valderejo, Beiti
- Extremadura: Granadilla
- Murcia: Minas de Mazarrón

Theme articles queued: schools that closed, reservoirs and drowned villages, the 1959 Stabilisation Plan and the rural exodus, no doctor/priest/shop, roads and electricity, the end of transhumance, repopulation today.

## First weeks

| Week of | Post |
|---|---|
| 15 Dec 2026 | Peñazcurna (Soria) |
| 22 Dec 2026 | Río Linares villages (Soria) |
| 29 Dec 2026 | Sierra Gorda and Fraguas (Guadalajara) |
| 5 Jan 2027 | Theme: the schools that closed |
| 12 Jan 2027 | Belchite (Zaragoza) |
| 19 Jan 2027 | Granadilla (Cáceres) |
| 26 Jan 2027 | Mediano (Huesca) |
| 2 Feb 2027 | Theme: reservoirs and drowned villages |
