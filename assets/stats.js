/* สถิติการใช้งานเว็บ (GoatCounter: ไม่ใช้คุกกี้ ไม่เก็บข้อมูลส่วนบุคคล)
 * นับ: การเปิดแต่ละหน้า, การดาวน์โหลดไฟล์ (PDF ฯลฯ), การบันทึก/พิมพ์งานจากโต๊ะเขียนแบบ
 * ดูสถิติที่ https://<CODE>.goatcounter.com  (เปลี่ยน CODE บรรทัดล่างถ้าชื่อบัญชีต่างไป)
 * ไม่นับเครื่องตัวเอง: เปิด https://<CODE>.goatcounter.com แล้วไปที่ Settings หรือเปิดเว็บด้วย #toggle-goatcounter ท้ายลิงก์ */
(function () {
  var CODE = 'mndrawing';
  if (window.__mnStats) return; window.__mnStats = 1;
  // ส่งเฉพาะชื่อหน้า ไม่ส่งพารามิเตอร์อื่น (เช่น ชื่อนักเรียนในลิงก์ที่ครูแจก)
  var KEEP = ['set', 'free', 'k'];
  function cleanPath() {
    var q = new URLSearchParams(location.search), out = [];
    KEEP.forEach(function (k) { if (q.has(k) && /^[\w-]{1,12}$/.test(q.get(k))) out.push(k + '=' + q.get(k)); });
    if (q.has('t') && /drafting-table/.test(location.pathname)) out.push('assigned=1');
    return location.pathname + (out.length ? '?' + out.join('&') : '');
  }
  window.goatcounter = { path: cleanPath() };
  var queue = [];
  function ev(name, title) {
    var o = { path: name, title: title || name, event: true };
    if (window.goatcounter && window.goatcounter.count) { try { window.goatcounter.count(o); } catch (e) { } }
    else queue.push(o);
  }
  window.mnStat = ev;
  var s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://' + CODE + '.goatcounter.com/count');
  s.onload = function () { var q = queue; queue = []; q.forEach(function (o) { try { window.goatcounter.count(o); } catch (e) { } }); };
  (document.head || document.documentElement).appendChild(s);

  function fileOf(u) { try { return decodeURIComponent(new URL(u, location.href).pathname.split('/').pop()); } catch (e) { return u; } }
  // ดาวน์โหลดไฟล์จากลิงก์ และไฟล์ที่แอปสร้างให้ (โต๊ะเขียนแบบ)
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var href = a.getAttribute('href') || '', dl = a.getAttribute('download');
    if (/^blob:|^data:/.test(href)) {
      var n = dl || '';
      if (/\.dtw\.json$/i.test(n)) ev('save-drawing-file', 'บันทึกไฟล์งาน (.dtw)');
      else if (/ส่งงาน/.test(n)) ev('submit-pdf', 'ส่งงาน PDF (โต๊ะเขียนแบบ)');
      else if (/-drawing\.html$/i.test(n)) ev('print-drawing', 'พิมพ์แบบงาน (โต๊ะเขียนแบบ)');
      else if (n) ev('download-app-file', 'ดาวน์โหลดไฟล์จากแอป');
      return;
    }
    if (dl !== null || /\.(pdf|zip|dwg|dxf|docx?|xlsx?|pptx?|png|svg|json)(\?|#|$)/i.test(href)) {
      var f = fileOf(href); ev('download/' + f, 'ดาวน์โหลด ' + f);
    }
  }, true);
  // พิมพ์ / บันทึก PDF (เปิดหน้าต่างพิมพ์ใหม่)
  var op = window.open;
  if (op) window.open = function (u) {
    var w = op.apply(window, arguments);
    if (!u || u === 'about:blank') {
      var here = location.pathname;
      setTimeout(function () {
        var t = ''; try { t = (w && w.document && w.document.title) || ''; } catch (e) { }
        if (/ส่งงาน/.test(t)) ev('submit-pdf', 'ส่งงาน PDF (โต๊ะเขียนแบบ)');
        else if (/drafting-table|\/cad\//.test(here)) ev('print-drawing', 'พิมพ์แบบงาน (โต๊ะเขียนแบบ)');
        else ev('print' + here, 'พิมพ์/บันทึก PDF ' + here);
      }, 1500);
    }
    return w;
  };
})();
