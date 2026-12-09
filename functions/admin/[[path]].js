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
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#EFE6D8;font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;color:#3D3935;text-align:center}
img{width:88px;height:88px;border-radius:22px;box-shadow:0 10px 30px rgba(61,57,53,.18);animation:b 1.6s ease-in-out infinite}
@keyframes b{50%{transform:translateY(-6px)}}
h1{font-size:20px;margin:22px 0 6px}p{margin:0;font-size:14.5px;color:#6b5d53}
.bar{width:180px;height:4px;border-radius:4px;background:rgba(61,57,53,.12);margin:22px auto 0;overflow:hidden}
.bar i{display:block;height:100%;width:40%;border-radius:4px;background:#D2282E;animation:s 1.3s ease-in-out infinite}
@keyframes s{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
@media (prefers-reduced-motion:reduce){img,.bar i{animation:none}}
</style></head><body><div>
<img src="/images/cabana28-icon.png" alt="">
<h1 id="t">Abriendo el panel...</h1><p id="s">Tarda unos segundos la primera vez del día.</p>
<div class="bar"><i></i></div></div>
<script>
if (!/^es/i.test(navigator.language || '')) { t.textContent = 'Opening the dashboard...'; s.textContent = 'The first visit of the day takes a few seconds.'; }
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
