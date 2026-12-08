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

## Queue (first eight weeks)

| Week of | Kind | Topic | Material needed |
|---|---|---|---|
| 15 Dec 2026 | Town | Peñazcurna (Soria) | Dennis's field text and photos |
| 22 Dec 2026 | Theme | The schools that closed (concentración escolar) | Published sources |
| 29 Dec 2026 | Town | The Río Linares villages (Soria) | Dennis's field text and photos |
| 5 Jan 2027 | Essay | Walking to Vea: notes from the 1990s | Dennis's memories |
| 12 Jan 2027 | Town | Sierra Gorda (Guadalajara) | Dennis's field text and photos |
| 19 Jan 2027 | Theme | Reservoirs and drowned villages | Published sources |
| 26 Jan 2027 | Town | Armejún (Soria), partly lived in again since 2013 | Published sources |
| 2 Feb 2027 | Theme | The 1959 Stabilisation Plan and the rural exodus | Published sources |
