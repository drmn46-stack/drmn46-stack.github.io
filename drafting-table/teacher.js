(() => {
  const PARTS = (window.DT_PARTS || []).map(p => ({ code: p.code, th: p.th, lvl: p.lvl, iso: !!p.iso }));
  const $ = s => document.querySelector(s);
  const KEY = 'dt-teacher-v1';
  const LVN = { 1: 'พื้นฐาน B', 2: 'ปานกลาง I', 3: 'ขั้นสูง A' }; const setOf = p => +p.code.slice(1) > 30 ? 2 : 1; const grp = (p, g) => { const [lv, se] = String(g).split('-').map(Number); return p.lvl === lv && setOf(p) === se; };
  const st = Object.assign({ cls: '', cnt: 52, tl: 0, kind: 'ortho', pj: 'first', how: 'rand', pool: { ortho: null, iso: null }, names: '', nmInLink: false, asg: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
  const avail = () => PARTS.filter(p => st.kind === 'ortho' || p.iso);
  const pool = () => { const a = avail(); const sel = st.pool[st.kind]; return sel ? a.filter(p => sel.includes(p.code)) : a.filter(p => p.lvl === 1); };
  const base = new URL('./', location.href).href;
  function names() { const out = {}; let i = 0; for (const raw of String(st.names || '').split(/\r?\n/)) { const l = raw.trim(); if (!l) continue; i++; const m = /^(\d{1,3})[\s\t.,:)\-]+(.+)$/.exec(l); if (m) out[+m[1]] = m[2].replace(/\t+/g, ' ').trim(); else out[i] = l.replace(/\t+/g, ' '); } return out; }
  function link(n, code) { const nm = names()[n]; const q = new URLSearchParams({ t: code, k: st.kind, m: 'test', n: String(n), a: '1' }); if (st.kind === 'ortho' && st.pj === 'third') q.set('pj', '3'); if (st.cls) q.set('c', st.cls); if (st.tl > 0) q.set('tl', String(st.tl)); if (st.nmInLink && nm) q.set('nm', nm); return base + '?' + q.toString(); }
  function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  function assign() {
    const P = pool().map(p => p.code); if (!P.length) { toast('เลือกงานอย่างน้อย 1 งานก่อน'); return; }
    const A = {}; let bag = [];
    for (let n = 1; n <= st.cnt; n++) {
      if (st.how === 'same') A[n] = P[0];
      else if (st.how === 'seq') A[n] = P[(n - 1) % P.length];
      else { if (!bag.length) bag = shuffle(P); A[n] = bag.pop(); }
    }
    st.asg[st.kind] = A; save(); render(); toast(`แจกงานให้ ${st.cnt} คนแล้ว`);
  }
  function renderPool() {
    const a = avail(); const sel = new Set(pool().map(p => p.code)); let h = '';
    for (const lv of [1, 2, 3]) for (const se of [1, 2]) { const g = lv + '-' + se; const L = a.filter(p => grp(p, g)); if (!L.length) continue; h += `<h4>${LVN[lv]} · ชุดที่ ${se} (${L.length})<button data-all="${g}">เลือกทั้งหมด</button><button data-none="${g}">ไม่เลือก</button></h4>` + L.map(p => `<label><input type="checkbox" data-c="${p.code}" ${sel.has(p.code) ? 'checked' : ''}> <b>${p.code}</b> ${esc(p.th)}</label>`).join(''); }
    $('#pool').innerHTML = h; $('#poolN').textContent = `เลือกไว้ ${sel.size} งาน`;
  }
  function render() {
    const setv = (id, v) => { const e = $(id); if (e !== document.activeElement) e.value = v; }; setv('#cls', st.cls); setv('#cnt', st.cnt); setv('#tl', st.tl); setv('#names', st.names); $('#nmInLink').checked = !!st.nmInLink;
    for (const g of ['kind', 'how', 'pj']) document.querySelectorAll(`#${g} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st[g]));
    renderPool();
    const A = st.asg[st.kind] || {}; const N = names(); const opts = avail(); let h = ''; let k = 0;
    for (let n = 1; n <= st.cnt; n++) { const c = A[n]; if (c) k++; const L = c ? link(n, c) : ''; h += `<tr><td class="n">${n}</td><td>${esc(N[n] || '')}</td><td>${c ? `<select data-n="${n}">${opts.map(p => `<option value="${p.code}" ${p.code === c ? 'selected' : ''}>${p.code} ${esc(p.th)}</option>`).join('')}</select>` : '<span class="hint">ยังไม่แจก</span>'}</td><td>${L ? `<a class="lk" href="${esc(L)}" target="_blank" rel="noopener">${esc(L)}</a>` : ''}</td><td class="noprint">${L ? `<button class="cp" data-cp="${n}">คัดลอก</button>` : ''}</td></tr>`; }
    $('#tb').innerHTML = h; const cnt = {}; for (let n = 1; n <= st.cnt; n++) if (A[n]) cnt[A[n]] = (cnt[A[n]] || 0) + 1;
    $('#sum').textContent = k ? `แจกแล้ว ${k} คน · ใช้ ${Object.keys(cnt).length} งาน · ${st.kind === 'ortho' ? 'ภาพฉาย' : 'ไอโซเมตริก'}${st.tl ? ' · จำกัด ' + st.tl + ' นาที' : ''}` : '';
  }
  const rows = () => { const A = st.asg[st.kind] || {}; const N = names(); const out = []; for (let n = 1; n <= st.cnt; n++) if (A[n]) { const p = PARTS.find(x => x.code === A[n]); out.push({ n, nm: N[n] || '', code: A[n], th: p ? p.th : '', url: link(n, A[n]) }); } return out; };
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { } ta.remove(); return ok; } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('#kind')) { st.kind = b.dataset.v; save(); render(); return; }
    if (b.closest('#pj')) { st.pj = b.dataset.v; save(); render(); return; }
    if (b.closest('#how')) { st.how = b.dataset.v; save(); render(); return; }
    if (b.dataset.all || b.dataset.none) { const g = b.dataset.all || b.dataset.none; const cur = new Set(pool().map(p => p.code)); for (const p of avail().filter(p => grp(p, g))) b.dataset.all ? cur.add(p.code) : cur.delete(p.code); st.pool[st.kind] = [...cur]; save(); renderPool(); return; }
    if (b.id === 'go') { assign(); return; }
    if (b.dataset.cp) { const n = +b.dataset.cp; const r = rows().find(x => x.n === n); if (r && await copy(r.url)) { b.classList.add('done'); b.textContent = 'คัดลอกแล้ว'; } return; }
    if (b.id === 'cpAll') { const R = rows(); if (!R.length) { toast('กด "แจกงาน" ก่อน'); return; } const t = `งานเขียนแบบ${st.cls ? ' ' + st.cls : ''} (${st.kind === 'ortho' ? 'ภาพฉายมุมที่ ' + (st.pj === 'third' ? 3 : 1) : 'ภาพไอโซเมตริก'}${st.tl ? ' เวลา ' + st.tl + ' นาที' : ''})\nเปิดลิงก์ตามเลขที่ของตัวเอง ทำเสร็จกด "ส่งงาน/ประเมิน" แล้วกด "📤 PDF ส่งครู"\n\n` + R.map(r => `${r.n}. ${r.nm ? r.nm + ' ' : ''}${r.code} ${r.th}\n${r.url}`).join('\n'); if (await copy(t)) toast(`คัดลอก ${R.length} ลิงก์แล้ว วางในกลุ่ม LINE ได้เลย`); return; }
    if (b.id === 'csv') { const R = rows(); if (!R.length) { toast('กด "แจกงาน" ก่อน'); return; } const q = v => `"${String(v).replace(/"/g, '""')}"`; const csv = '﻿' + ['เลขที่,ชื่อ,รหัสงาน,ชื่องาน,ลิงก์,คะแนน'].concat(R.map(r => [r.n, q(r.nm), r.code, q(r.th), q(r.url), ''].join(','))).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `แจกงาน${st.cls ? '-' + st.cls.replace(/[\\/:*?"<>|]/g, '-') : ''}.csv`; document.body.appendChild(a); a.click(); a.remove(); return; }
    if (b.id === 'prt') { window.print(); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.c) { const cur = new Set(pool().map(p => p.code)); t.checked ? cur.add(t.dataset.c) : cur.delete(t.dataset.c); st.pool[st.kind] = [...cur]; save(); renderPool(); return; }
    if (t.dataset.n) { (st.asg[st.kind] ||= {})[t.dataset.n] = t.value; save(); render(); return; }
    if (t.id === 'cnt') st.cnt = Math.max(1, Math.min(200, parseInt(t.value, 10) || 52));
    else if (t.id === 'tl') st.tl = Math.max(0, Math.min(600, parseInt(t.value, 10) || 0));
    else if (t.id === 'cls') st.cls = t.value.trim().slice(0, 30);
    else if (t.id === 'nmInLink') st.nmInLink = t.checked;
    else if (t.id === 'names') st.names = t.value;
    else return; save(); render();
  });
  $('#names').addEventListener('input', e => { st.names = e.target.value; save(); clearTimeout(render.t); render.t = setTimeout(render, 400); });
  render();
})();
