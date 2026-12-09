"""cabana28.com/links: link-in-bio page for Instagram / TikTok / Facebook bios.
Standalone (no site header), phone-first, noindex. Built by build.py into dist/ and stage/.
All URLs come from build.py so they never drift from the main site."""
import html
import json

import build as b

e = html.escape


def stroke(d):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>')


I_MENU = stroke('<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>')
I_TRAY = stroke('<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V6M10 6h4"/><path d="M2 20h20"/>')
I_PIN = stroke('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
I_GLOBE = stroke('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>')
I_ARROW = stroke('<path d="M9 6l6 6-6 6"/>')

CSS = """
:root { --red:#D2282E; --red-dark:#B71E18; --maroon:#82252A; --yellow:#F5A800; --cream:#EFE6D8; --ink:#3D3935;
  --band:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='60' viewBox='0 0 40 60'%3E%3Crect width='40' height='60' fill='%23F5A800'/%3E%3Cpath d='M10 10A10 10 0 0 1 20 0H40C34 0 30 4 30 10V50A10 10 0 0 1 20 60H0C6 60 10 56 10 50Z' fill='%23D2282E'/%3E%3C/svg%3E"); }
* { box-sizing: border-box; }
html { background: var(--maroon); }
body { margin: 0; min-height: 100vh; font-family: Montserrat, system-ui, sans-serif; color: var(--ink); -webkit-font-smoothing: antialiased;
  background: var(--cream); max-width: 520px; margin-inline: auto; display: flex; flex-direction: column; }
body > .band:last-of-type { margin-top: auto; }
a { color: inherit; text-decoration: none; }
.top { position: relative; height: 210px; background: url(images/cabana28-peruvian-dishes-spread.jpg) center 55% / cover; }
.top::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(130,37,42,.15), rgba(130,37,42,.55)); }
.band { height: 16px; background: var(--band) 0 0 / auto 100%; }
.card { position: relative; z-index: 2; margin: -78px 18px 0; background: #fff; border-radius: 22px; padding: 22px 20px 18px; text-align: center;
  box-shadow: 0 14px 34px rgba(61,57,53,.18); }
.card img { width: 172px; height: auto; display: block; margin: 0 auto 4px; }
.tag { font-family: Pacifico, cursive; color: var(--red); font-size: 21px; line-height: 1.3; margin: 0; }
.where { font-size: 13px; font-weight: 600; letter-spacing: .02em; margin: 6px 0 0; color: #6b5d53; }
.status { display: inline-flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 13.5px; font-weight: 700; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #9a8f86; }
.status.open .dot { background: #2E9B4F; } .status.open b { color: #24793e; }
.status.closed b { color: var(--red-dark); }
main { padding: 18px 18px 8px; display: grid; gap: 11px; }
.btn { display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 10px 16px 10px 12px; border-radius: 16px; background: #fff;
  font-weight: 800; font-size: 16.5px; border: 2px solid rgba(61,57,53,.08); transition: transform .12s ease, box-shadow .12s ease; }
.btn:active { transform: scale(.98); }
@media (hover:hover) { .btn:hover { box-shadow: 0 8px 20px rgba(61,57,53,.14); transform: translateY(-1px); } }
.btn .ic { flex: 0 0 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; background: var(--cream); color: var(--red); }
.btn .ic svg { width: 22px; height: 22px; }
.btn .tx { flex: 1; text-align: left; line-height: 1.2; }
.btn small { display: block; font-weight: 600; font-size: 12.5px; color: #7a6c62; margin-top: 3px; }
.btn > svg { width: 20px; height: 20px; color: #b3a79d; flex: 0 0 20px; }
.btn.main { background: var(--red); color: #fff; border-color: var(--red); min-height: 76px; font-size: 19px; box-shadow: 0 9px 0 var(--red-dark); margin-bottom: 8px; }
.btn.main .ic { background: #fff; padding: 4px; } .btn.main .ic img { width: 34px; height: 34px; }
.btn.main small { color: #ffe3c2; } .btn.main > svg { color: #fff; }
.btn.dd .ic { background: #FF3008; color: #fff; }
.btn.ue .ic { background: #06C167; color: #000; } .btn.ue .ic svg { width: 30px; }
.lbl { font-size: 12px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--red); margin: 12px 4px 0; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
.two .btn { min-height: 58px; font-size: 15px; gap: 10px; padding-right: 10px; }
.two .btn .ic { flex-basis: 36px; height: 36px; }
.two .btn > svg { display: none; }
footer { text-align: center; padding: 18px 18px 26px; font-size: 13px; color: #6b5d53; }
.ig { display: inline-flex; align-items: center; gap: 9px; font-weight: 800; color: var(--ink); font-size: 15px; margin-bottom: 10px; }
.ig svg { width: 22px; height: 22px; color: var(--red); }
footer p { margin: 4px 0; }
.legal { margin-top: 12px !important; font-size: 12px; }
.legal a { text-decoration: underline; text-underline-offset: 2px; }
"""


def btn(href, icon, label, sub="", cls="", ext=True):
    tgt = ' target="_blank" rel="noopener"' if ext else ""
    sub_html = f"<small>{e(sub)}</small>" if sub else ""
    return (f'<a class="btn {cls}" href="{href}"{tgt} data-k="{e(label)}"><span class="ic">{icon}</span>'
            f'<span class="tx">{e(label)}{sub_html}</span>{I_ARROW}</a>')


def page():
    hours = [{"days": [d[:3] for d in days], "open": o, "close": c} for _, days, o, c in b.HOURS]
    pickup_ic = '<img src="images/cabana28-icon.png" alt="" width="34" height="34">'
    body = f"""
<div class="top" role="img" aria-label="Peruvian dishes at Cabaña 28"></div>
<div class="band" aria-hidden="true"></div>
<section class="card">
  <img src="images/cabana28-logo.png" alt="Cabaña 28" width="640" height="415">
  <p class="tag">Peruvian rotisserie chicken &amp; more</p>
  <p class="where">6351 N Andrews Ave, Fort Lauderdale</p>
  <div class="status" id="status" aria-live="polite"><span class="dot"></span><span id="st">Open daily</span></div>
</section>
<main>
  {btn(b.PICKUP, pickup_ic, "Order Pickup", "Order ahead, skip the line", "main")}
  {btn(b.DOORDASH, b.ICON_DOORDASH, "DoorDash", "Delivery to your door", "dd")}
  {btn(b.UBER, b.ICON_UBEREATS, "Uber Eats", "Delivery to your door", "ue")}
  <p class="lbl">More from Cabaña 28</p>
  <div class="two">
    {btn("/menu", I_MENU, "Menu", ext=False)}
    {btn("/catering", I_TRAY, "Catering", ext=False)}
    {btn(b.TEL, b.ICON_PHONE, "Call us", ext=False)}
    {btn(b.GOOGLE, I_PIN, "Directions")}
  </div>
  {btn("/", I_GLOBE, "Visit our website", "cabana28.com", ext=False)}
</main>
<footer>
  <a class="ig" href="{b.INSTAGRAM}" target="_blank" rel="noopener" data-k="Instagram">{b.ICON_INSTAGRAM}<span>@_cabana28</span></a>
  <p>{e(b.PHONE)}</p>
  <p>Cypress Creek Station, Fort Lauderdale, FL</p>
  <p class="legal"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/accessibility">Accessibility</a></p>
</footer>
<div class="band" aria-hidden="true"></div>
<script>
(() => {{
  const H = {json.dumps(hours)};
  const now = new Date(new Date().toLocaleString('en-US', {{ timeZone: 'America/New_York' }}));
  const day = now.toLocaleDateString('en-US', {{ weekday: 'short' }});
  const mins = now.getHours() * 60 + now.getMinutes();
  const m = (t) => {{ const [h, mm] = t.split(':').map(Number); return h * 60 + mm; }};
  const fmt = (t) => {{ let [h, mm] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (mm ? ':' + String(mm).padStart(2, '0') : '') + ' ' + ap; }};
  const today = H.find((x) => x.days.includes(day));
  const el = document.getElementById('status'), st = document.getElementById('st');
  if (!today) return;
  if (mins >= m(today.open) && mins < m(today.close)) {{ el.classList.add('open'); st.innerHTML = '<b>Open now</b> until ' + fmt(today.close); }}
  else if (mins < m(today.open)) {{ el.classList.add('closed'); st.innerHTML = '<b>Closed</b>, opens today at ' + fmt(today.open); }}
  else {{ el.classList.add('closed'); st.innerHTML = '<b>Closed</b>, open tomorrow'; }}
}})();
</script>"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Cabaña 28 | Order, Menu &amp; Directions</title>
  <meta name="description" content="Order pickup, DoorDash or Uber Eats from Cabaña 28, Peruvian restaurant in Fort Lauderdale. Menu, catering, call and directions.">
  <meta name="robots" content="noindex, follow">
  <meta name="theme-color" content="#82252A">
  <link rel="canonical" href="{b.SITE}links">
  <link rel="icon" href="images/cabana28-icon.png">
  <meta property="og:title" content="Cabaña 28 | Order, Menu & Directions">
  <meta property="og:image" content="{b.SITE}images/cabana28-peruvian-dishes-spread.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Pacifico&family=Montserrat:wght@600;700;800&display=swap" rel="stylesheet">
  <style>{CSS}</style>
</head>
<body>{body}
</body>
</html>
"""


def write(dest):
    (dest / "links.html").write_text(page().replace("</body>", TRACK + "</body>", 1), encoding="utf-8")


# Visit + tap counter for every page on cabana28.com (dist/stage builds only). No cookies, no storage.
# Sends to /api/t (functions/api/t.js), which keeps no IPs. Covered in the Privacy Policy.
TRACK = """<script>
(() => {
  const send = (d) => { try { navigator.sendBeacon('/api/t', new Blob([JSON.stringify(d)], { type: 'text/plain' })); } catch (e) {} };
  const p = location.pathname, q = new URLSearchParams(location.search);
  send({ t: 'pv', p, r: document.referrer, u: q.get('utm_source') || '' });
  const kind = (h) => /orders\\.co/.test(h) ? 'pickup' : /doordash\\.com/.test(h) ? 'doordash' : /ubereats\\.com/.test(h) ? 'uber'
    : /^tel:/.test(h) ? 'call' : /google\\.[a-z.]+\\/maps|maps\\.app\\.goo|maps\\.google/.test(h) ? 'directions'
    : /instagram\\.com/.test(h) ? 'instagram' : /ezcater\\.com/.test(h) ? 'catering' : '';
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
    const k = kind(a.href); if (k) send({ t: 'tap', k, p });
  }, true);
})();
</script>
"""
