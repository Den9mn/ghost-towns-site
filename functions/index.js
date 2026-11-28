// Root of ghostpueblos.com: send each visitor to their language.
// 1. A language the reader chose on the site (cookie "lang") always wins.
// 2. Otherwise the browser's Accept-Language: Spanish (or Catalan, Galician, Basque) -> /es/, anything else -> /en/.
// 3. No Accept-Language header (most crawlers) -> /es/, the original language.
const SPANISH = new Set(['es', 'ca', 'gl', 'eu']);

function pickFromHeader(header) {
  if (!header) return 'es';
  const langs = header.split(',').map((part, i) => {
    const [tag, ...params] = part.trim().split(';');
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    return { base: tag.toLowerCase().split('-')[0], q: q ? parseFloat(q.slice(2)) || 0 : 1, i };
  }).filter((l) => l.base && l.base !== '*' && l.q > 0);
  if (!langs.length) return 'es';
  langs.sort((a, b) => b.q - a.q || a.i - b.i);
  return SPANISH.has(langs[0].base) ? 'es' : 'en';
}

export function onRequest({ request }) {
  const cookie = request.headers.get('Cookie') || '';
  const chosen = cookie.match(/(?:^|;\s*)lang=(es|en)\b/);
  const lang = chosen ? chosen[1] : pickFromHeader(request.headers.get('Accept-Language'));
  const url = new URL(request.url);
  url.pathname = `/${lang}/`;
  return new Response(null, {
    status: 302,
    headers: { Location: url.toString(), Vary: 'Accept-Language, Cookie', 'Cache-Control': 'private, no-store' },
  });
}
