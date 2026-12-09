// cabana28.com/admin/* -> owners' dashboard on Render (free plan), so owners only ever see cabana28.com/admin.
// The dashboard uses relative paths (api/..., icon.png), so it works under /admin/ unchanged.
// Free Render sleeps when idle: if the first page takes too long, show a "waking up" screen that
// waits for the dashboard and then opens it by itself.
const ORIGIN = 'https://cabana28-sales.onrender.com';
const MARK = 'id="login"'; // present in the dashboard's index.html, not in Render's own pages

const waking = () => new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Cabaña 28</title><link rel="icon" href="/images/cabana28-icon.png">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#EFE6D8;font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;color:#3D3935;text-align:center;overflow:hidden}
.stage{width:260px;height:230px;margin:0 auto}
.roast{transform-box:fill-box;transform-origin:center;animation:turn 1.5s linear infinite}
.leg{transform-box:fill-box;transform-origin:50% 100%;animation:wob 1.5s ease-in-out infinite}
.leg.r{animation-delay:-.75s}
.shine{animation:shine 1.5s linear infinite}
.fl{transform-box:fill-box;transform-origin:50% 100%;animation:fl .45s ease-in-out infinite alternate}
.fl.b{animation-duration:.6s;animation-delay:-.2s}.fl.c{animation-duration:.5s;animation-delay:-.35s}
.puff{animation:puff 2.4s ease-out infinite;opacity:0}.puff.b{animation-delay:-.8s}.puff.c{animation-delay:-1.6s}
.crank{transform-box:fill-box;transform-origin:50% 50%;animation:spin 1.5s linear infinite}
@keyframes turn{0%{transform:scaleY(1)}25%{transform:scaleY(.86)}50%{transform:scaleY(1)}75%{transform:scaleY(.86)}100%{transform:scaleY(1)}}
@keyframes wob{50%{transform:rotate(9deg)}}
@keyframes shine{0%{transform:translateX(-30px);opacity:0}30%{opacity:.7}60%{transform:translateX(30px);opacity:0}100%{opacity:0}}
@keyframes fl{from{transform:scale(1,.85)}to{transform:scale(.9,1.12)}}
@keyframes puff{0%{opacity:0;transform:translateY(0) scale(.6)}25%{opacity:.55}100%{opacity:0;transform:translateY(-44px) scale(1.4)}}
@keyframes spin{to{transform:rotate(360deg)}}
h1{font-size:20px;margin:8px 0 6px;min-height:26px;transition:opacity .25s}
p{margin:0;font-size:14px;color:#7a6c62}
.dots i{display:inline-block;width:7px;height:7px;margin:14px 3px 0;border-radius:50%;background:#D2282E;animation:d 1s ease-in-out infinite}
.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}
@keyframes d{50%{transform:translateY(-6px);background:#F5A800}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head><body><div>
<svg class="stage" viewBox="0 0 260 230" aria-hidden="true">
  <g class="puff" fill="#fff"><circle cx="112" cy="40" r="9"/><circle cx="122" cy="34" r="11"/></g>
  <g class="puff b" fill="#fff"><circle cx="146" cy="42" r="8"/><circle cx="155" cy="36" r="10"/></g>
  <g class="puff c" fill="#fff"><circle cx="130" cy="32" r="7"/><circle cx="138" cy="27" r="9"/></g>
  <rect x="22" y="104" width="8" height="96" rx="3" fill="#5F4A3F"/><rect x="230" y="104" width="8" height="96" rx="3" fill="#5F4A3F"/>
  <g class="leg l"><path d="M100 84 q-22 -6 -30 -26 q-3 -8 5 -10 q8 -1 12 9 q6 14 22 16z" fill="#B5651D"/><circle cx="72" cy="50" r="7" fill="#FFF4E2" stroke="#E8D9C0" stroke-width="2"/></g>
  <g class="leg r"><path d="M160 84 q22 -6 30 -26 q3 -8 -5 -10 q-8 -1 -12 9 q-6 14 -22 16z" fill="#B5651D"/><circle cx="188" cy="50" r="7" fill="#FFF4E2" stroke="#E8D9C0" stroke-width="2"/></g>
  <g class="roast">
    <ellipse cx="130" cy="108" rx="58" ry="40" fill="#C8742A"/>
    <ellipse cx="130" cy="100" rx="50" ry="28" fill="#DB8A3A"/>
    <path d="M92 104 q8 -14 20 -6 M128 92 q10 -12 22 -2 M150 112 q10 -10 20 0" stroke="#9C4F15" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="104" cy="118" r="3" fill="#7A3A0E"/><circle cx="148" cy="96" r="2.5" fill="#7A3A0E"/><circle cx="160" cy="122" r="3" fill="#7A3A0E"/><circle cx="118" cy="102" r="2" fill="#7A3A0E"/>
    <ellipse class="shine" cx="130" cy="92" rx="10" ry="16" fill="#FFE2A8" opacity=".6"/>
  </g>
  <rect x="20" y="104" width="222" height="6" rx="3" fill="#8E8E93"/>
  <g class="crank"><rect x="240" y="96" width="5" height="22" rx="2" fill="#5F4A3F"/><circle cx="242.5" cy="107" r="5" fill="#3D3935"/></g>
  <rect x="40" y="196" width="180" height="16" rx="6" fill="#3D3935"/>
  <g>
    <path class="fl" d="M70 198 q-12 -16 0 -34 q4 14 12 14 q6 -10 2 -22 q20 14 10 42z" fill="#F5A800"/>
    <path class="fl b" d="M112 198 q-14 -20 2 -44 q4 18 14 18 q6 -14 2 -26 q24 18 10 52z" fill="#D2282E"/>
    <path class="fl c" d="M158 198 q-12 -18 2 -38 q4 14 12 14 q6 -10 2 -20 q20 14 8 44z" fill="#F5A800"/>
    <path class="fl" d="M118 198 q-6 -10 2 -22 q4 8 8 8 q4 -6 2 -12 q12 10 4 26z" fill="#FFD36B"/>
  </g>
</svg>
<h1 id="t">Despertando al pollo...</h1>
<p id="s">El panel tarda unos segundos la primera vez del día.</p>
<div class="dots"><i></i><i></i><i></i></div></div>
<script>
const en = !/^es/i.test(navigator.language || '');
const L = en
  ? ['Waking up the chicken...', 'Lighting the charcoal...', 'Adding the ají...', 'Giving it a turn...', 'Counting the money...', 'Almost ready, do not open the oven...']
  : ['Despertando al pollo...', 'Prendiendo el carbón...', 'Echándole ají...', 'Dándole la vuelta...', 'Contando la plata...', 'Casi listo, no abras el horno...'];
if (en) s.textContent = 'The dashboard takes a few seconds the first time each day.';
t.textContent = L[0]; let i = 0;
setInterval(() => { t.style.opacity = 0; setTimeout(() => { i = (i + 1) % L.length; t.textContent = L[i]; t.style.opacity = 1; }, 250); }, 2600);
(async function poll() {
  try { const r = await fetch('/admin/icon.png?w=' + Date.now(), {cache: 'no-store'});
    if (r.ok && (r.headers.get('content-type') || '').includes('image')) return location.reload(); } catch (e) {}
  setTimeout(poll, 2500);
})();
</script></body></html>`, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

export async function onRequest({ request, params }) {
  const url = new URL(request.url);
  if (url.pathname === '/admin') return Response.redirect(url.origin + '/admin/' + url.search + url.hash, 301);
  const rest = (params.path || []).join('/');
  const target = ORIGIN + '/' + rest + url.search;
  const headers = new Headers();
  for (const h of ['cookie', 'content-type', 'accept', 'accept-language', 'user-agent', 'x-import-key']) {
    const v = request.headers.get(h); if (v) headers.set(h, v);
  }
  headers.set('x-forwarded-for', request.headers.get('cf-connecting-ip') || '');
  const init = { method: request.method, headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = await request.arrayBuffer();
  const isPage = request.method === 'GET' && rest === '';
  let res;
  try {
    res = await fetch(target, isPage ? { ...init, signal: AbortSignal.timeout(8000) } : init);
  } catch (e) {
    return isPage ? waking() : new Response('Dashboard waking up, try again', { status: 503 });
  }
  if (isPage) {
    const body = await res.text();
    if (!res.ok || !body.includes(MARK)) return waking();
    res = new Response(body, res);
  }
  const out = new Headers(res.headers);
  out.delete('set-cookie');
  for (const c of res.headers.getSetCookie ? res.headers.getSetCookie() : []) out.append('set-cookie', c.replace(/;\s*Path=\/(?=;|$)/i, '; Path=/admin'));
  out.set('x-robots-tag', 'noindex');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}
