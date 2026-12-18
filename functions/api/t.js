// POST /api/t : count one page view or one outbound button tap. No cookies; IP + browser only feed a
// one-way hash with a random salt that changes every day (yesterday's salt is deleted), so visitors
// can be counted per day but never identified or followed across days.
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|telegram|curl|python|wget/i;
const TARGETS = ['pickup', 'doordash', 'uber', 'call', 'directions', 'instagram', 'catering', 'catering_form'];

const etDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

function source(ua, ref, utm) {
  if (utm) { const u = utm.toLowerCase(); for (const s of ['instagram', 'facebook', 'tiktok', 'google']) if (u.includes(s)) return s; }
  if (/Instagram/.test(ua)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return 'facebook';
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return 'tiktok';
  let h = '';
  try { h = new URL(ref).hostname; } catch (e) { return 'direct'; }
  if (/(^|\.)cabana28\.(com|pages\.dev)$/.test(h)) return 'internal';
  if (/instagram/.test(h)) return 'instagram';
  if (/facebook|fb\.com/.test(h)) return 'facebook';
  if (/tiktok/.test(h)) return 'tiktok';
  if (/google|bing|duckduckgo|yahoo/.test(h)) return 'google';
  return 'other';
}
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

export async function onRequestPost({ request, env }) {
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let b;
  try { b = JSON.parse(await request.text()); } catch (e) { return new Response(null, { status: 400 }); }
  const type = b.t === 'tap' ? 'tap' : 'pv';
  const target = type === 'tap' ? (TARGETS.includes(b.k) ? b.k : null) : null;
  if (type === 'tap' && !target) return new Response(null, { status: 204 });
  const path = String(b.p || '/').slice(0, 80).replace(/\.html$/, '').replace(/^\/index$/, '/');
  const host = new URL(request.url).hostname;
  const day = etDay();
  const ip = request.headers.get('cf-connecting-ip') || '';
  const s = await salt(env.DB, day);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s + ip + ua));
  const vid = [...new Uint8Array(hash)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
  // Source is decided on the visitor's first page of the day, so taps credit where the visit came from.
  let src = source(ua, String(b.r || ''), String(b.u || ''));
  if (src === 'internal' || type === 'tap') {
    const first = await env.DB.prepare("SELECT src FROM events WHERE host=? AND day=? AND vid=? AND src!='internal' ORDER BY ts LIMIT 1")
      .bind(host, day, vid).first();
    src = first ? first.src : (src === 'internal' ? 'direct' : src);
  }
  await env.DB.prepare('INSERT INTO events (ts, day, host, path, type, target, src, device, vid) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(Date.now(), day, host, path, type, target, src, device(ua), vid).run();
  return new Response(null, { status: 204 });
}
