// GET /api/catering-list[?limit=50][&since=YYYY-MM-DD] : recent catering requests for the owners' dashboard.
// Same lock as /api/stats: header x-stats-key; only its SHA-256 is stored (settings.stats_key_sha256).
async function sha(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function onRequestGet({ request, env }) {
  const key = request.headers.get('x-stats-key') || '';
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key='stats_key_sha256'").first();
  if (!key || !row || (await sha(key)) !== row.value) return new Response('no', { status: 401 });
  const q = new URL(request.url).searchParams;
  const limit = Math.min(Math.max(parseInt(q.get('limit') || '50', 10) || 50, 1), 200);
  const since = q.get('since') || '';
  if (since && !DAY.test(since)) return new Response('bad since', { status: 400 });
  const { results } = await env.DB.prepare(
    `SELECT id, ts, day, host, name, phone, email, event_date, guests, method, notes, status
     FROM catering_requests WHERE day >= ? ORDER BY ts DESC LIMIT ?`).bind(since || '0000-00-00', limit).all();
  return Response.json({ count: results.length, requests: results }, { headers: { 'cache-control': 'no-store' } });
}
