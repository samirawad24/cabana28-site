// GET /review[?t=4] : the link inside the table NFC tags and QR stickers.
// Counts one "review" tap (table number kept in the path, e.g. /review/t4), then sends the phone to the
// Google review form. The destination lives in D1 settings.review_url so it can change without
// reprogramming any tag. Counting never blocks the redirect.
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|telegram|curl|python|wget/i;
const FALLBACK = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Cabaña 28, 6351 N Andrews Ave, Fort Lauderdale, FL 33309');

const etDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const device = (ua) => /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'phone' : 'desktop';

async function salt(db, day) {
  let r = await db.prepare('SELECT salt FROM salts WHERE day=?').bind(day).first();
  if (r) return r.salt;
  const s = crypto.randomUUID();
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO salts VALUES (?, ?)').bind(day, s),
    db.prepare('DELETE FROM salts WHERE day < ?').bind(day),
  ]);
  r = await db.prepare('SELECT salt FROM salts WHERE day=?').bind(day).first();
  return r.salt;
}

async function count(request, env, table) {
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua) || request.method !== 'GET') return;
  const day = etDay();
  const ip = request.headers.get('cf-connecting-ip') || '';
  const s = await salt(env.DB, day);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s + ip + ua));
  const vid = [...new Uint8Array(hash)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
  const host = new URL(request.url).hostname;
  const path = table ? `/review/t${table}` : '/review';
  // Same person tapping again within 10 minutes counts once (people tap twice when nothing happens fast).
  const recent = await env.DB.prepare(
    "SELECT 1 FROM events WHERE host=? AND day=? AND vid=? AND type='tap' AND target='review' AND ts > ? LIMIT 1")
    .bind(host, day, vid, Date.now() - 600000).first();
  if (recent) return;
  await env.DB.prepare('INSERT INTO events (ts, day, host, path, type, target, src, device, vid) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(Date.now(), day, host, path, 'tap', 'review', 'table', device(ua), vid).run();
}

export async function onRequest(context) {
  const { request, env } = context;
  const t = (new URL(request.url).searchParams.get('t') || '').replace(/\D/g, '').slice(0, 3);
  let dest = FALLBACK;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key='review_url'").first();
    if (row && /^https:\/\//.test(row.value)) dest = row.value;
  } catch (e) { /* settings unreadable: still send them to Google */ }
  context.waitUntil(count(request, env, t).catch(() => {}));
  return new Response(null, {
    status: 302,
    headers: { location: dest, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
