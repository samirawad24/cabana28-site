// GET /api/stats?from=YYYY-MM-DD&to=YYYY-MM-DD[&host=] : totals for the owners' dashboard.
// Needs header x-stats-key; only its SHA-256 is stored (settings.stats_key_sha256).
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
  const from = q.get('from'), to = q.get('to'), host = q.get('host') || 'cabana28.com';
  if (!DAY.test(from || '') || !DAY.test(to || '')) return new Response('bad range', { status: 400 });
  const db = env.DB, w = 'host=? AND day BETWEEN ? AND ?', a = [host, from, to];
  const all = async (sql, ...extra) => (await db.prepare(sql).bind(...a, ...extra).all()).results;
  const [daily, sources, pages, devices, taps, links, linkTaps, revDays, revTables] = await Promise.all([
    all(`SELECT day, count(DISTINCT vid) visitors, sum(type='pv') views,
           sum(type='tap' AND target IN ('pickup','doordash','uber')) orders, sum(type='tap') taps
         FROM events WHERE ${w} GROUP BY day ORDER BY day`),
    all(`SELECT src, count(DISTINCT day || vid) visitors, sum(type='tap' AND target IN ('pickup','doordash','uber')) orders
         FROM events WHERE ${w} GROUP BY src ORDER BY visitors DESC`),
    all(`SELECT path, count(*) views, count(DISTINCT day || vid) visitors FROM events WHERE ${w} AND type='pv' GROUP BY path ORDER BY views DESC LIMIT 15`),
    all(`SELECT device, count(DISTINCT day || vid) visitors FROM events WHERE ${w} GROUP BY device`),
    all(`SELECT target, count(*) taps FROM events WHERE ${w} AND type='tap' GROUP BY target ORDER BY taps DESC`),
    all(`SELECT count(DISTINCT day || vid) visitors, count(*) views FROM events WHERE ${w} AND type='pv' AND path='/links'`),
    all(`SELECT target, count(*) taps FROM events WHERE ${w} AND type='tap' AND path='/links' GROUP BY target ORDER BY taps DESC`),
    all(`SELECT day, count(*) taps FROM events WHERE ${w} AND type='tap' AND target='review' GROUP BY day ORDER BY day`),
    all(`SELECT path, count(*) taps FROM events WHERE ${w} AND type='tap' AND target='review' GROUP BY path ORDER BY taps DESC`),
  ]);
  return Response.json({ from, to, host, daily, sources, pages, devices, taps, links: { ...(links[0] || {}), taps: linkTaps },
    review: { days: revDays, tables: revTables.map((r) => ({ table: r.path.replace(/^\/review\/?t?/, '') || null, taps: r.taps })) } },
    { headers: { 'cache-control': 'no-store' } });
}
