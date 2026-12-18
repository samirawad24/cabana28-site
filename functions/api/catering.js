// POST /api/catering : catering request form on /catering. Accepts JSON (the page's script) or a plain
// form post (no JavaScript). Validates, caps 5 requests per connection per day, stores in D1
// catering_requests and counts one 'catering_form' tap. No cookies and no IPs stored: the rate limit
// uses a one-way hash of IP + the daily salt from functions/api/t.js (salts are deleted the next day).
const LIMIT = 5;
const PHONE = '(954) 530-5123';
const etDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const device = (ua) => /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'phone' : 'desktop';
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
async function hash(s, n = 8) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].slice(0, n).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n);

function validate(b, today) {
  const name = clip(b.name, 80);
  const phone = clip(b.phone, 30);
  const email = clip(b.email, 120);
  const event_date = clip(b.event_date, 10);
  const guests = Number(clip(b.guests, 6));
  const method = clip(b.method, 10);
  const notes = clip(b.notes, 1000);
  if (name.length < 2) return { error: 'Please add your name.' };
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return { error: 'Please add a phone number we can call.' };
  if (email && !EMAIL.test(email)) return { error: 'That email does not look right.' };
  if (!DAY.test(event_date) || isNaN(Date.parse(event_date + 'T12:00:00Z'))) return { error: 'Please pick the event date.' };
  if (event_date < today) return { error: 'The event date is in the past.' };
  const max = new Date(Date.parse(today + 'T12:00:00Z') + 400 * 86400000).toISOString().slice(0, 10);
  if (event_date > max) return { error: 'That date is more than a year away.' };
  if (!Number.isInteger(guests) || guests < 1 || guests > 2000) return { error: 'Please add how many guests.' };
  if (method !== 'pickup' && method !== 'delivery') return { error: 'Please choose pickup or delivery.' };
  return { ok: { name, phone, email: email || null, event_date, guests, method, notes: notes || null } };
}

const page = (title, text) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${title} | Cabaña 28</title><link rel="icon" href="/images/cabana28-icon.png">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#EFE6D8;color:#3D3935;font-family:Montserrat,system-ui,sans-serif;text-align:center;padding:24px}
h1{color:#D2282E;text-transform:uppercase;font-size:28px}a.b{display:inline-block;background:#D2282E;color:#fff;font-weight:800;text-decoration:none;padding:14px 24px;border-radius:6px;margin:6px}a{color:#B71E18}</style>
</head><body><main><h1>${title}</h1><p>${text}</p><p><a class="b" href="tel:+19545305123">Call ${PHONE}</a></p><p><a href="/catering">Back to catering</a></p></main></body></html>`,
  { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  const ctype = request.headers.get('content-type') || '';
  const isJson = ctype.includes('application/json');
  const reply = (status, body) => isJson
    ? Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
    : (body.ok ? page('Thank you!', `We'll call you to confirm. Need it sooner? Call ${PHONE}.`)
      : page('Almost there', (body.error || 'Something went wrong.') + ' Please go back and try again, or call us.'));

  // Light cross-site check: browsers send Origin on POST; it must be this site.
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  let oh = null;
  try { oh = origin ? new URL(origin).host : null; } catch (e) { oh = 'bad'; }
  if (oh && oh !== url.host) return reply(403, { ok: false, error: 'Not allowed.' });
  if (Number(request.headers.get('content-length') || 0) > 8000) return reply(413, { ok: false, error: 'That is too long.' });

  let b;
  try {
    if (isJson) b = JSON.parse(await request.text());
    else { const f = await request.formData(); b = Object.fromEntries([...f.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : ''])); }
  } catch (e) { return reply(400, { ok: false, error: 'Something went wrong.' }); }
  if (!b || typeof b !== 'object') return reply(400, { ok: false, error: 'Something went wrong.' });

  // Honeypot: people never see this field. Pretend it worked so bots move on.
  if (clip(b.company, 100)) return reply(200, { ok: true });

  const day = etDay();
  const v = validate(b, day);
  if (v.error) return reply(400, { ok: false, error: v.error });

  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || '';
  const ua = request.headers.get('user-agent') || '';
  const s = await salt(db, day);
  const iph = await hash(s + '|catering|' + ip, 12);
  const n = await db.prepare('SELECT count(*) n FROM catering_requests WHERE day=? AND iph=?').bind(day, iph).first();
  if (n && n.n >= LIMIT) return reply(429, { ok: false, error: 'We already have several requests from you today.' });

  const r = v.ok;
  const now = Date.now();
  await db.prepare(`INSERT INTO catering_requests (ts, day, host, name, phone, email, event_date, guests, method, notes, iph)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(now, day, url.hostname, r.name, r.phone, r.email, r.event_date, r.guests, r.method, r.notes, iph).run();

  // Count it like a button tap (same visitor code as /api/t), credited to where the visit came from today.
  try {
    const vid = await hash(s + ip + ua);
    const first = await db.prepare("SELECT src FROM events WHERE host=? AND day=? AND vid=? AND src!='internal' ORDER BY ts LIMIT 1")
      .bind(url.hostname, day, vid).first();
    await db.prepare('INSERT INTO events (ts, day, host, path, type, target, src, device, vid) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(now, day, url.hostname, '/catering', 'tap', 'catering_form', first ? first.src : 'direct', device(ua), vid).run();
  } catch (e) { /* counting never blocks the request */ }

  return reply(200, { ok: true });
}
