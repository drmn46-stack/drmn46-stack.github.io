/* แบบฝึก 180 ชิ้นงาน: filters, view tabs, A4 sheet printing, done-marks (all local, nothing is sent anywhere) */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = 'ex90-done-v1'; let done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}') } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)) } catch (e) { } };
  // catalogue filters
  const F = $('#exf');
  if (F) {
    const st = { set: 'all', lv: 'all', cat: 'all', q: '' }; const tot = $$('.excard').length;
    const apply = () => {
      let n = 0; const q = st.q.trim().toLowerCase();
      $$('.excard').forEach(c => { const ok = (st.set === 'all' || c.dataset.set === st.set) && (st.lv === 'all' || c.dataset.lv === st.lv) && (st.cat === 'all' || c.dataset.cat === st.cat) && (!q || c.dataset.s.includes(q)); c.hidden = !ok; if (ok) n++; c.classList.toggle('done', !!done[c.dataset.code]); });
      $$('.excat').forEach(s => s.hidden = !$$('.excard', s).some(c => !c.hidden));
      $$('.exlv').forEach(s => s.hidden = !$$('.excat', s).some(c => !c.hidden)); $$('.exset').forEach(h => h.hidden = st.set !== 'all' && h.dataset.set !== st.set || !$$('.exlv[data-set="' + h.dataset.set + '"]').some(s => !s.hidden));
      $$('[data-cat]', F).forEach(b => { const lv = b.dataset.lvof; b.hidden = (st.lv !== 'all' && lv && lv !== st.lv) || (st.set !== 'all' && b.dataset.setof && b.dataset.setof !== st.set); });
      $('#exnone').hidden = n > 0; $('.cnt', F).textContent = 'แสดง ' + n + ' จาก ' + tot + ' ชิ้นงาน';
      $$('[data-lv]', F).forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === st.lv)); $$('button[data-set]', F).forEach(b => b.setAttribute('aria-pressed', b.dataset.set === st.set));
      $$('[data-cat]', F).forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === st.cat));
    };
    F.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.set) { st.set = b.dataset.set; st.cat = 'all'; } if (b.dataset.lv) { st.lv = b.dataset.lv; st.cat = 'all'; } if (b.dataset.cat) st.cat = b.dataset.cat; apply(); });
    $('input', F).addEventListener('input', e => { st.q = e.target.value; apply(); });
    const h = new URLSearchParams(location.search); if (h.get('lv')) st.lv = h.get('lv'); if (h.get('set')) st.set = h.get('set'); apply();
    const dn = Object.keys(done).length; const my = $('#exmy'); if (my && dn) { my.hidden = false; my.querySelector('b').textContent = dn; }
  }
  // tabs (1st / 3rd angle answer views)
  document.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; const box = b.closest('[data-tabs]'); $$('[data-tab]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-pane]', box).forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab); });
  // print one A4 sheet (landscape) in a clean window
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sheet]'); if (!b) return; const t = document.getElementById(b.dataset.sheet); if (!t) return;
    const css = $('#excss') ? $('#excss').textContent : '';
    const w = window.open('', '_blank'); if (!w) { alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาตป๊อปอัปเพื่อพิมพ์'); return; }
    w.document.write('<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + document.title + '</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap"><style>' + css + '@page{size:A4 landscape;margin:0}html,body{margin:0;padding:0;background:#fff}svg.ws{width:297mm;height:210mm;display:block;page-break-after:always}</style></head><body>' + t.innerHTML + '</body></html>');
    w.document.close(); let pr = false; const go = () => { if (pr) return; pr = true; try { w.focus(); w.print() } catch (e) { } }; w.onload = () => setTimeout(go, 400); setTimeout(go, 2500);
  });
  // mark as done
  const mk = $('[data-done]');
  if (mk) { const c = mk.dataset.done; const sync = () => { mk.setAttribute('aria-pressed', !!done[c]); mk.textContent = done[c] ? '✓ ทำชิ้นนี้แล้ว (กดเพื่อยกเลิก)' : 'ทำเสร็จแล้ว กดบันทึก'; }; sync(); mk.addEventListener('click', () => { if (done[c]) delete done[c]; else done[c] = Date.now(); save(); sync(); }); }
})();
