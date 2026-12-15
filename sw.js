/* Service worker: ใช้งานออฟไลน์ (มือถือ/คอม)
 * ออนไลน์: โหลดจากเว็บเสมอ (ได้ของใหม่) แล้วเก็บสำเนาไว้ในเครื่อง
 * ออฟไลน์/เน็ตช้า: ใช้สำเนาในเครื่อง  · ไฟล์ที่ใช้ร่วมกับ /offline/ (pwa.js) อยู่ใน cache ชื่อ CACHE */
const CACHE = 'mn-site-v1', FONTS = 'mn-fonts-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const key = u => { const x = new URL(u); return x.origin + x.pathname; };
function clean(res) { // a redirected response can't answer a navigation
  if (!res.redirected) return Promise.resolve(res);
  return res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers }));
}
async function fromCache(req) {
  const c = await caches.open(CACHE);
  let m = await c.match(key(req.url));
  if (!m && req.mode === 'navigate') { const p = new URL(req.url).pathname; if (!/\.[a-z0-9]+$/i.test(p)) m = await c.match(new URL(p.replace(/\/?$/, '/'), req.url).href) || await c.match(new URL(p.replace(/\/?$/, '/index.html'), req.url).href); }
  return m;
}
const OFFLINE_PAGE = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ยังไม่ได้เก็บไว้ในเครื่อง</title><style>body{font:17px/1.7 system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#14213d}a{display:inline-block;margin:6px 8px 0 0;background:#0d3b8e;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none}</style></head><body><h1>📴 ไม่มีอินเทอร์เน็ต</h1><p>หน้านี้ยังไม่ได้เก็บไว้ในเครื่อง ต่อเน็ตแล้วเปิดอีกครั้ง หรือกด "เก็บไว้ใช้ออฟไลน์" ในหน้าใช้งานออฟไลน์</p><a href="/offline/">หน้าใช้งานออฟไลน์</a><a href="/drafting-table/">โต๊ะเขียนแบบ</a><a href="/">หน้าแรก</a></body></html>`;

async function netFirst(e) {
  const req = e.request, c = await caches.open(CACHE);
  const net = fetch(req).then(async res => {
    if (res.ok && res.type === 'basic') { const r = await clean(res.clone()); c.put(key(req.url), r).catch(() => { }); }
    return res;
  });
  net.catch(() => { });
  // เน็ตช้า: รอไม่เกิน 6 วินาที ถ้ามีสำเนาในเครื่องก็ใช้ก่อน
  const slow = new Promise(ok => setTimeout(ok, 6000, 'slow'));
  try {
    const first = await Promise.race([net, slow]);
    if (first !== 'slow') return first.redirected && req.mode === 'navigate' ? clean(first) : first;
    const m = await fromCache(req); if (m) return m;
    return await net;
  } catch (err) {
    const m = await fromCache(req); if (m) return m;
    if (req.mode === 'navigate') return new Response(OFFLINE_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    throw err;
  }
}
async function fontFirst(req) {
  const c = await caches.open(FONTS); const m = await c.match(req.url); if (m) return m;
  const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req.url, res.clone()).catch(() => { }); return res;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) { if (/\.zip$/i.test(u.pathname) || u.pathname === '/sw.js') return; e.respondWith(netFirst(e)); }
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(fontFirst(req));
});
