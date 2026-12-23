import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ site }) => {
  const towns = await getCollection('towns');
  const articles = await getCollection('articles', (a) => !a.data.draft);
  const art = (l: 'es' | 'en') => articles.filter((x) => x.data.lang === l)
    .map((x) => `- [${x.data.title}](${new URL(`/${l}/${l === 'es' ? 'articulos' : 'articles'}/${x.data.slug}/`, site)}): ${x.data.lead}`).join('\n');
  const line = (l: 'es' | 'en') => towns.filter((x) => x.data.lang === l)
    .map((x) => `- [${x.data.title}](${new URL(`/${l}/${x.data.key}/`, site)}): ${x.data.lead}`).join('\n');
  const body = `# Spain's Ghost Towns · 2000 Archive (Pueblos Abandonados · Archivo 2000)

> Field archive of more than 100 abandoned villages in Spain, documented in the 1990s with photographs, hand-drawn plans and interviews with former residents. Research, photography and editing by Dennis D. Neiman, independent researcher on rural depopulation in Spain, who has explored and photographed abandoned villages across Spain since 1995. The original material was written in the early 2000s and has been published online since 2026, with newly written updates and background articles. Spanish is the original language; English pages are translations.

Full text of every page: ${new URL('/llms-full.txt', site)}

## Why the villages emptied (English)
${art('en')}

## Causas del abandono (español)
${art('es')}

## Towns (English)
${line('en')}

## Pueblos (español)
${line('es')}

## About
- [About the archive and Dennis D. Neiman](${new URL('/en/about/', site)})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
