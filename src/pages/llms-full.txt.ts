import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ site }) => {
  const towns = await getCollection('towns');
  const parts = towns.map((x) => {
    const d = x.data;
    return `# ${d.title} (${d.province}, ${d.region})
URL: ${new URL(`/${d.lang}/${d.slug}/`, site)}
Language: ${d.lang} | Coordinates: ${d.lat}, ${d.lon} | Text: ${d.textBy} | Photos: ${d.photosBy}
Source: "Pueblos Abandonados: Los Tesoros Ocultos de España" (2000), ${d.bookChapter}. Archive edited by Dennis D. Neiman.

${d.lead}

${x.body ?? ''}`;
  });
  return new Response(parts.join('\n\n---\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
