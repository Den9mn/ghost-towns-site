import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { AUTHOR } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const towns = await getCollection('towns');
  const parts = towns.map((x) => {
    const d = x.data;
    return `# ${d.title} (${d.province}, ${d.region})
URL: ${new URL(`/${d.lang}/${d.key}/`, site)}
Language: ${d.lang} | Coordinates: ${d.lat}, ${d.lon} | Text: ${d.textBy} | Photos: ${d.photosBy}
Author: ${AUTHOR.name}, ${d.lang === 'es' ? AUTHOR.roleEs : AUTHOR.roleEn}.

${d.lead}

${x.body ?? ''}`;
  });
  const articles = await getCollection('articles', (a) => !a.data.draft);
  for (const x of articles) {
    const d = x.data;
    parts.push(`# ${d.title}
URL: ${new URL(`/${d.lang}/${d.lang === 'es' ? 'articulos' : 'articles'}/${d.slug}/`, site)}
Language: ${d.lang} | Type: ${d.genre === 'fiction' ? 'FICTION (invented story, not historical fact)' : d.genre === 'essay' ? 'personal essay' : 'thematic article'} | Period: ${d.period} | Author: ${AUTHOR.name}, ${d.lang === 'es' ? AUTHOR.roleEs : AUTHOR.roleEn} | Published: ${d.published.toISOString().slice(0, 10)}

${d.lead}

${x.body ?? ''}

Sources:
${d.sources.map((s) => `- ${s.text}${s.url ? ' ' + s.url : ''}`).join('\n')}`);
  }
  return new Response(parts.join('\n\n---\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
