/* ใช้งานออฟไลน์: ลงทะเบียน service worker (/sw.js) + เก็บชุดไฟล์ไว้ในเครื่อง (ใช้ในหน้า /offline/) */
(function () {
  if (window.mnPWA) return;
  var CACHE = 'mn-site-v1', FONTS = 'mn-fonts-v1', LSK = 'mn-packs-v1';
  var ok = 'serviceWorker' in navigator && 'caches' in window && (location.protocol === 'https:' || location.hostname === 'localhost');
  var api = window.mnPWA = { ok: ok, installEvt: null };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); api.installEvt = e; document.dispatchEvent(new Event('mn-installable')); });
  window.addEventListener('appinstalled', function () { api.installEvt = null; document.dispatchEvent(new Event('mn-installed')); });
  if (!ok) return;
  api.ready = navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function () { return navigator.serviceWorker.ready; }).catch(function () { });

  function state() { try { return JSON.parse(localStorage.getItem(LSK)) || {}; } catch (e) { return {}; } }
  function setState(s) { try { localStorage.setItem(LSK, JSON.stringify(s)); } catch (e) { } }
  api.state = state;
  api.standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };

  // ดาวน์โหลดชุดไฟล์ (pack) เก็บไว้ในเครื่อง · onlyChanged = อัปเดตเฉพาะไฟล์ที่เปลี่ยน
  api.install = function (id, prog, onlyChanged) {
    var st = state(), old = (st[id] && st[id].h) || {};
    return fetch('/offline/pack-' + id + '.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('pack'); return r.json(); }).then(function (P) {
      return caches.open(CACHE).then(function (c) {
        var files = P.files.filter(function (f) { return !onlyChanged || old[f[0]] !== f[2]; });
        var q = files.slice(), done = 0, got = 0, fail = [], tot = 0; files.forEach(function (f) { tot += f[1]; });
        function one() {
          var f = q.shift(); if (!f) return Promise.resolve();
          return fetch(f[0], { cache: 'no-cache' }).then(function (res) {
            if (!res.ok) throw 0; var ct = res.headers.get('Content-Type') || '';
            return res.blob().then(function (b) { return c.put(location.origin + f[0], new Response(b, { headers: { 'Content-Type': ct } })); });
          }).then(function () { got += f[1]; }, function () { fail.push(f[0]); }).then(function () { done++; if (prog) prog(done, files.length, got, tot); return one(); });
        }
        var w = []; for (var i = 0; i < 6; i++) w.push(one());
        return Promise.all(w).then(function () { return fonts(P.fonts || []); }).then(function () {
          var h = {}; P.files.forEach(function (f) { if (fail.indexOf(f[0]) < 0) h[f[0]] = f[2]; else if (old[f[0]]) h[f[0]] = old[f[0]]; });
          var s = state(); s[id] = { ver: P.ver, t: Date.now(), n: P.files.length, bytes: P.bytes, fail: fail.length, h: h }; setState(s);
          if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
          return { fail: fail, n: files.length };
        });
      });
    });
  };
  function fonts(list) {
    return caches.open(FONTS).then(function (c) {
      return Promise.all(list.map(function (u) {
        return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.clone().text().then(function (css) { c.put(u, r); var urls = css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g) || []; return Promise.all(urls.map(function (f) { return c.match(f).then(function (m) { if (!m) return fetch(f).then(function (x) { if (x.ok) return c.put(f, x); }); }); })); }); }).catch(function () { });
      }));
    });
  }
  api.remove = function (id) { var s = state(); delete s[id]; setState(s); if (!Object.keys(s).length) return Promise.all([caches.delete(CACHE), caches.delete(FONTS)]); return Promise.resolve(); };
  api.usage = function () { return navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null); };

  // อัปเดตเงียบ ๆ วันละครั้งเมื่อออนไลน์ (เฉพาะไฟล์ที่เปลี่ยน)
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (!navigator.onLine || /\/offline\//.test(location.pathname)) return;
      var s = state(); Object.keys(s).forEach(function (id) { if (Date.now() - (s[id].t || 0) > 12 * 3600e3) api.ready.then(function () { return api.install(id, null, true); }).catch(function () { }); });
    }, 4000);
  });
})();
