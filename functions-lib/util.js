// Shared helpers for the /observatorio/api/* endpoints.
export function rangeFrom(request) {
  const url = new URL(request.url);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '28', 10) || 28, 1), 90);
  return { days, fresh: url.searchParams.has('fresh') };
}

export const isoDate = (d) => d.toISOString().slice(0, 10);

// Caches each answer for 30 minutes so reloading the page doesn't spend API quota.
export async function cached(request, name, days, fresh, build) {
  const cache = caches.default;
  const key = new Request(`https://observatorio.cache/${name}?days=${days}`);
  if (!fresh) {
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'application/json', 'X-Cache': 'HIT' } });
  }
  let payload;
  try {
    payload = { ok: true, fetchedAt: new Date().toISOString(), ...(await build()) };
  } catch (e) {
    return Response.json({ ok: false, error: String(e.message || e) }, { status: 200 });
  }
  const body = JSON.stringify(payload);
  await cache.put(key, new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=1800' } }));
  return new Response(body, { headers: { 'Content-Type': 'application/json', 'X-Cache': 'MISS' } });
}
