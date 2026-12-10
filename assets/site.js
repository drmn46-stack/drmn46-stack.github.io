/* ================= ตั้งค่าเว็บ (ใช้ร่วมกันทุกคอร์ส): แก้เฉพาะในวงเล็บปีกกานี้ ================= */
window.SITE = Object.assign({
  author: 'อ.มนตรี',                 // ชื่อผู้จัดทำ แสดงท้ายเว็บ
  contactUrl: '',                     // ลิงก์ติดต่อ เช่น เพจ Facebook หรือ LINE OA (เว้นว่างได้)
  contactText: '',                    // ข้อความติดต่อ เช่น อีเมล (เว้นว่างได้)
  adsenseClient: '',                  // รหัสผู้เผยแพร่ AdSense เช่น 'ca-pub-1234567890123456'
  adSlots: { top: '', mid1: '', mid2: '', bottom: '' }, // รหัสหน่วยโฆษณา (ไม่ใส่ก็ได้ ถ้าใช้โฆษณาอัตโนมัติ)
  showAdPlaceholders: false,          // true = แสดงกรอบ "โฆษณา" ไว้ดูตำแหน่ง
  gaId: '',                           // Google Analytics 4 เช่น 'G-XXXXXXXXXX'
  promptpayQR: 'truemoney-qr.png',    // ไฟล์รูป QR (TrueMoney Wallet) ในโฟลเดอร์ assets
  promptpayName: '',
  bmcUrl: ''
}, window.SITE || {});
/* ================================================================================================ */
(function () {
'use strict';
const ROOT = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : 'assets/';
const SITE = window.SITE;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const COURSE = document.body.dataset.course || 'home';
const PK = 'prog-' + COURSE; let prog = store.get(PK, {});
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';

/* ---------- footer, contact, support ---------- */
{ const c = $('#cred'); if (c) c.textContent = 'จัดทำโดย ' + (SITE.author || 'ผู้สอน') + ' · © ' + new Date().getFullYear() + ' สงวนลิขสิทธิ์ เผยแพร่เพื่อการเรียนฟรี';
  const ct = $('#contact'), u = safeUrl(SITE.contactUrl); if (ct) { if (u) { const a = document.createElement('a'); a.href = u; a.rel = 'noopener'; a.textContent = 'ติดต่อผู้จัดทำ'; ct.append(' · ', a) } if (SITE.contactText) ct.append(' · ' + SITE.contactText) }
  const box = $('#qrBox'); if (box) { const img = new Image(); img.alt = 'QR TrueMoney Wallet สำหรับสนับสนุนผู้จัดทำ'; img.width = 220; img.height = 210; img.onload = () => box.replaceChildren(img); img.onerror = () => { box.innerHTML = '<div class="miss">ยังไม่มีไฟล์ QR</div>' }; img.src = ROOT + (SITE.promptpayQR || 'truemoney-qr.png'); const pn = $('#ppName'); if (pn) pn.textContent = SITE.promptpayName || '';
    const b = safeUrl(SITE.bmcUrl); if (b) { const a = document.createElement('a'); a.href = b; a.rel = 'noopener'; a.className = 'btn'; a.textContent = 'เลี้ยงกาแฟผู้จัดทำ'; $('#bmc').append(a) } } }

/* ---------- lesson nav + progress ---------- */
const nav = $('#nav');
function marks() { if (!nav) return; $$('a[data-l]', nav).forEach(a => { const ok = prog[a.dataset.l] >= 0.8; let ck = $('.ck', a); if (ok && !ck) { ck = document.createElement('span'); ck.className = 'ck'; ck.setAttribute('aria-label', 'ผ่านแล้ว'); ck.textContent = '✓'; a.append(ck) } });
  $$('.card[data-l]').forEach(c => c.classList.toggle('done', prog[c.dataset.l] >= 0.8)); }
marks();
if (nav && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const id = e.target.id; $$('a', nav).forEach(a => a.classList.toggle('on', a.dataset.l === id)); const on = $('a.on', nav); if (on && innerWidth > 900) nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2 }) } }, { rootMargin: '-40% 0px -55% 0px' }); $$('.lesson').forEach(s => io.observe(s)); }

/* ---------- quizzes ---------- */
const QD = (() => { const s = $('#qdata'); try { return s ? JSON.parse(s.textContent) : {} } catch (e) { return {} } })();
function quiz(box, items, key, title) {
  let score = 0, done = 0;
  box.innerHTML = '<h3>' + (title || 'แบบทดสอบท้ายบท') + '</h3><div class="status" style="margin-bottom:6px">เลือกคำตอบ ระบบเฉลยพร้อมเหตุผลทันที</div>' + items.map((q, qi) => '<div class="qq" data-q="' + qi + '"><p>' + (qi + 1) + '. ' + q.q + '</p><div class="opts">' + q.o.map((o, oi) => '<button type="button" data-o="' + oi + '">' + 'กขคงจ'[oi] + '. ' + o + '</button>').join('') + '</div></div>').join('') + '<div class="qs"><span class="sc">ตอบแล้ว 0/' + items.length + '</span><button class="btn ghost rq" type="button">ทำใหม่</button></div>';
  box.onclick = ev => { if (ev.target.closest('.rq')) { quiz(box, key === 'exam' ? shuffle(pool()).slice(0, 20) : items, key, title); return }
    const b = ev.target.closest('.opts button'); if (!b) return; const qd = b.closest('.qq'), q = items[+qd.dataset.q]; if (qd.dataset.done) return; qd.dataset.done = 1; const oi = +b.dataset.o, ok = oi === q.a;
    $$('button', qd).forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); else if (j === oi) x.classList.add('wrong') });
    const fb = document.createElement('div'); fb.className = 'fb ' + (ok ? 'y' : 'n'); fb.innerHTML = q.e; qd.appendChild(fb);
    done++; if (ok) score++; const sc = $('.sc', box); sc.textContent = 'ตอบแล้ว ' + done + '/' + items.length + ' · ถูก ' + score;
    if (done === items.length) { const p = score / items.length; sc.textContent += ' · ' + Math.round(p * 100) + '% ' + (p >= 0.8 ? 'ผ่าน' : 'ลองทบทวนอีกรอบ'); if (key) { prog[key] = Math.max(prog[key] || 0, p); store.set(PK, prog); marks() } } };
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const pool = () => Object.keys(QD).flatMap(k => QD[k].map(q => Object.assign({}, q, { q: q.q + ' <span class="tag">บท ' + k.replace(/\D/g, '') + '</span>' })));
$$('.quiz[data-q]').forEach(b => { const k = b.dataset.q; if (QD[k]) quiz(b, QD[k], k) });
{ const g = $('#examGo'); if (g) g.addEventListener('click', () => { const box = document.createElement('div'); box.className = 'quiz'; $('#examBox').replaceChildren(box); quiz(box, shuffle(pool()).slice(0, 20), 'exam', 'สอบรวม 20 ข้อ') }) }

/* ---------- picture exercises ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('.ex .choices button'); if (!b) return; const ex = b.closest('.ex'); if (ex.dataset.done) return; ex.dataset.done = 1;
  const a = +ex.dataset.a, i = +b.dataset.i; $$('.choices button', ex).forEach((x, j) => { x.disabled = true; if (j === a) x.classList.add('right'); else if (j === i) x.classList.add('wrong') });
  const fb = $('.fb', ex); fb.hidden = false; fb.className = 'fb ' + (i === a ? 'y' : 'n');
  const set = ex.closest('.exset'); if (set) { const all = $$('.ex', set), d = all.filter(x => x.dataset.done), ok = d.filter(x => $('.fb.y', x)); const sc = $('.exscore', set); if (sc) sc.textContent = 'ทำแล้ว ' + d.length + '/' + all.length + ' · ถูก ' + ok.length; if (d.length === all.length && set.dataset.k) { prog[set.dataset.k] = Math.max(prog[set.dataset.k] || 0, ok.length / all.length); store.set(PK, prog); marks() } }
});
document.addEventListener('click', ev => { const b = ev.target.closest('.exreset'); if (!b) return; const set = b.closest('.exset'); $$('.ex', set).forEach(ex => { delete ex.dataset.done; $$('.choices button', ex).forEach(x => { x.disabled = false; x.classList.remove('right', 'wrong') }); const fb = $('.fb', ex); fb.hidden = true }); const sc = $('.exscore', set); if (sc) sc.textContent = '' });
/* reveal answers */
document.addEventListener('click', ev => { const b = ev.target.closest('[data-reveal]'); if (!b) return; const t = document.getElementById(b.dataset.reveal); if (!t) return; t.hidden = !t.hidden; b.setAttribute('aria-expanded', !t.hidden); b.textContent = t.hidden ? b.dataset.show : b.dataset.hide });
/* steppers */
$$('.stepper').forEach(s => { const st = $$('.st', s); let i = 0; const lab = $('.stn', s); const show = () => { st.forEach((x, j) => x.classList.toggle('on', j === i)); if (lab) lab.textContent = 'ขั้นที่ ' + (i + 1) + '/' + st.length; $('.prev', s).disabled = i === 0; $('.next', s).disabled = i === st.length - 1 }; $('.prev', s).onclick = () => { i = Math.max(0, i - 1); show() }; $('.next', s).onclick = () => { i = Math.min(st.length - 1, i + 1); show() }; show() });
/* print one worksheet */
document.addEventListener('click', ev => { const b = ev.target.closest('[data-print]'); if (!b) return; const t = document.getElementById(b.dataset.print); if (!t) return; const w = window.open('', '_blank'); if (!w) return; const css = [...document.styleSheets].map(ss => { try { return [...ss.cssRules].map(r => r.cssText).join('\n') } catch (e) { return '' } }).join('\n');
  const defs = $('#sprite') ? $('#sprite').outerHTML : ''; w.document.write('<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(document.title) + '</title><style>' + css + ' body{padding:16px} .noprint,button{display:none!important} .reveal-body{display:none!important}</style></head><body data-theme="light">' + defs + t.outerHTML + '<p style="font-size:12px;color:#666">' + esc(location.href) + '</p></body></html>'); w.document.close(); w.document.documentElement.dataset.theme = 'light'; setTimeout(() => w.print(), 400) });

/* ---------- 3D viewer (lazy) ---------- */
let MV = null, MODELS = null;
async function ensureViewer(needModels) { if (!MV) MV = await import(ROOT + 'viewer.js'); if (needModels && !MODELS) MODELS = await fetch(ROOT + 'models.json').then(r => r.json()) }
document.addEventListener('click', async ev => { const go = ev.target.closest('.mvgo'); if (!go) return; const mv = go.closest('.mv'); go.disabled = true; go.textContent = 'กำลังโหลดโมเดล…';
  try { const src = mv.dataset.src; await ensureViewer(!src); const id = mv.dataset.m, md = src ? await fetch(src).then(r => r.json()) : MODELS.m[id]; const opt = { view: mv.dataset.view || 'I', spin: mv.dataset.spin === '1' }; if (mv.dataset.box) { const bd = MODELS.box[id]; const sys = +mv.dataset.box; opt.box = { sys, F: bd.F, T: bd.T, S: sys === 3 ? bd.R : bd.L } } MV.mount(mv, md, opt); }
  catch (e) { go.disabled = false; go.textContent = 'โหลดโมเดลไม่สำเร็จ ลองอีกครั้ง'; console.error(e) } });
document.addEventListener('click', ev => { const b = ev.target.closest('[data-show3d]'); if (!b) return; const mv = document.getElementById(b.dataset.show3d); if (!mv) return; mv.hidden = false; const go = $('.mvgo', mv); if (go && !mv.classList.contains('live')) go.click(); b.hidden = true });
document.addEventListener('click', ev => { const b = ev.target.closest('.mvsys'); if (!b) return; const mv = b.closest('.mv'); mv.dataset.box = b.dataset.sys; $$('.mvsys', mv).forEach(x => x.setAttribute('aria-pressed', x === b)); const f = $('[data-a=fold]', mv); if (f) f.textContent = 'คลี่กล่องออกเป็นแผ่นแบบ'; if (mv.classList.contains('live')) { mv.classList.remove('live'); const go = document.createElement('button'); go.className = 'btn mvgo'; go.type = 'button'; $('.mvstage', mv).replaceChildren(go); go.click() } });

/* ---------- ads + consent (PDPA) ---------- */
const CL = /^ca-pub-\d{10,20}$/.test(SITE.adsenseClient || '') ? SITE.adsenseClient : '';
const GA = /^G-[A-Z0-9]{4,14}$/.test(SITE.gaId || '') ? SITE.gaId : '';
const CK = 'mds-consent-v1'; let consent = store.get(CK, null); let adsOn = false, gaOn = false;
function placeholders() { $$('.ad').forEach(d => { if (!d.dataset.live) d.innerHTML = SITE.showAdPlaceholders ? '<div class="ph">โฆษณา</div>' : '' }) }
function loadAds() { if (adsOn || !CL) return; adsOn = true; const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CL; document.head.appendChild(s);
  $$('.ad').forEach(d => { const id = ((SITE.adSlots || {})[d.dataset.slot] || '').replace(/\D/g, ''); if (!id) { d.innerHTML = ''; return } d.dataset.live = 1; d.innerHTML = ''; const ins = document.createElement('ins'); ins.className = 'adsbygoogle'; ins.style.display = 'block'; ins.dataset.adClient = CL; ins.dataset.adSlot = id; ins.dataset.adFormat = 'auto'; ins.dataset.fullWidthResponsive = 'true'; d.appendChild(ins); try { (window.adsbygoogle = window.adsbygoogle || []).push({}) } catch (e) { } }) }
function loadGA() { if (gaOn || !GA) return; gaOn = true; const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments) }; gtag('js', new Date()); gtag('config', GA, { anonymize_ip: true }) }
function apply() { if (consent && consent.ads) loadAds(); if (consent && consent.an) loadGA(); placeholders() }
const needBanner = !!(CL || GA || SITE.showAdPlaceholders); const cc = $('#cc');
if (cc) {
  const showCC = settings => { $('#ccA').checked = !!(consent && consent.an); $('#ccAd').checked = !!(consent && consent.ads); $('#ccOpt').hidden = !settings; $('#ccSave').hidden = !settings; $('#ccSet').hidden = !!settings; cc.hidden = false };
  const save = (an, ads) => { const prev = consent; consent = { an: !!an, ads: !!ads, t: new Date().toISOString(), v: 1 }; store.set(CK, consent); cc.hidden = true; if (prev && ((prev.ads && !consent.ads) || (prev.an && !consent.an))) { location.reload(); return } apply() };
  $('#ccYes').addEventListener('click', () => save(true, true)); $('#ccNo').addEventListener('click', () => save(false, false)); $('#ccSet').addEventListener('click', () => showCC(true)); $('#ccSave').addEventListener('click', () => save($('#ccA').checked, $('#ccAd').checked));
  const o = $('#ccOpen'); if (o) o.addEventListener('click', e => { e.preventDefault(); showCC(true) });
  if (needBanner && !consent) showCC(false);
}
apply();

/* ---------- retention: progress, continue, certificate, share ---------- */
const lessonsDone = p => Object.keys(p).filter(k => /^L\d+$/.test(k) && p[k] >= 0.8).length;
const progOf = k => store.get(k === 'symbols' ? 'mds-progress-v1' : 'prog-' + k, {});
const CN = { c1: 'ภาพ 3 มิติ', c2: 'ภาพฉาย', c3: 'เทคนิคอ่าน-เขียนแบบ' };
/* hub + "other courses" cards: progress bar */
$$('.ccard[data-k]').forEach(c => { const n = +c.dataset.n, d = Math.min(n, lessonsDone(progOf(c.dataset.k))); const b = $('.cprog', c); if (!b || !d) return; b.hidden = false; $('i', b).style.width = Math.round(d / n * 100) + '%'; $('em', b).textContent = (d === n ? 'ผ่านครบ ' : 'ผ่านแล้ว ') + d + '/' + n + ' บท' });
/* remember last lesson seen in a course */
if (CN[COURSE] && 'IntersectionObserver' in window) { const io2 = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const h = $('h2', e.target); store.set('last-lesson', { c: COURSE, id: e.target.id, t: h ? h.textContent.trim().slice(0, 60) : '', at: Date.now() }) } }, { rootMargin: '-45% 0px -50% 0px' }); $$('.lesson').forEach(s => io2.observe(s)) }
/* continue banner on hub and on returning to a course */
{ const L = store.get('last-lesson', null); const hero = $('.hero .cta');
  if (L && hero && L.id && CN[L.c] && (COURSE === 'home' || COURSE === L.c) && Date.now() - L.at < 90 * 864e5 && /^L\d+$/.test(L.id)) { const a = document.createElement('a'); a.className = 'go cont'; a.href = (COURSE === L.c ? '' : { c1: '/isometric/', c2: '/orthographic/', c3: '/drawing-tips/' }[L.c]) + '#' + L.id; a.textContent = 'เรียนต่อ: ' + (COURSE === 'home' ? CN[L.c] + ' · ' : '') + (L.t || L.id); hero.prepend(a) } }
/* course hero: personal progress meter */
if (CN[COURSE]) { const st = $('.hero .stats'); const n = $$('.lesson').filter(s => /^L\d+$/.test(s.id)).length; const d = Math.min(n, lessonsDone(prog)); if (st && n) { const m = document.createElement('div'); m.className = 'myprog'; m.innerHTML = '<span class="bar"><i style="width:' + Math.round(d / n * 100) + '%"></i></span><span>' + (d ? 'คุณผ่านแล้ว ' + d + '/' + n + ' บท' + (d === n ? ((prog.exam || 0) >= 0.8 ? ' เก่งมาก! <a href="#cert" style="color:#5fd3ff">พิมพ์ใบประกาศ</a>' : ' เก่งมาก! ลอง<a href="#exam" style="color:#5fd3ff">สอบรวม</a>เพื่อรับใบประกาศ') : '') : 'ความคืบหน้าของคุณจะถูกบันทึกในเครื่องนี้ ทำแบบทดสอบท้ายบทให้ได้ 80% เพื่อนับว่าผ่าน') + '</span>'; st.after(m) } }
/* certificate */
function certState() { const c = $('#cert'); if (!c) return; const n = +c.dataset.n, d = Math.min(n, lessonsDone(prog)), ex = prog.exam || 0, ok = d >= n && ex >= 0.8; $('#certGo').hidden = !ok;
  $('#certSt').textContent = ok ? 'ยินดีด้วย! คุณผ่านครบ ' + n + ' บท และสอบรวมได้ ' + Math.round(ex * 100) + '% พิมพ์ชื่อแล้วกดพิมพ์ใบประกาศได้เลย' : 'ความคืบหน้า: ผ่านแบบทดสอบท้ายบท ' + d + '/' + n + ' บท · สอบรวมสูงสุด ' + Math.round(ex * 100) + '% (ต้องผ่านครบทุกบท และสอบรวม 80% ขึ้นไป จึงพิมพ์ใบประกาศได้)';
  const nm = $('#certName'); if (nm && !nm.value) nm.value = store.get('cert-name', '') }
certState();
document.addEventListener('click', () => setTimeout(certState, 0));
{ const b = $('#certPrint'); if (b) b.addEventListener('click', () => { const name = ($('#certName').value || '').trim(); if (!name) { $('#certName').focus(); return } store.set('cert-name', name); const c = $('#cert'); const w = window.open('', '_blank'); if (!w) return; const d = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
  w.document.write('<!doctype html><html lang="th"><head><meta charset="utf-8"><title>ใบประกาศ - ' + esc(name) + '</title><link href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;600&family=Sarabun:wght@400;600&display=swap" rel="stylesheet"><style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Sarabun,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.c{box-sizing:border-box;width:297mm;height:209mm;padding:14mm;background:#0d3b8e;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:10mm 10mm;color:#fff}.in{height:100%;box-sizing:border-box;border:2px solid #5fd3ff;outline:1px solid rgba(255,255,255,.5);outline-offset:-6mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10mm}h1{font-family:Kanit;font-weight:600;font-size:34pt;margin:0;color:#5fd3ff}.en{letter-spacing:.3em;font-size:11pt;opacity:.8;margin:2mm 0 10mm}.nm{font-family:Kanit;font-size:30pt;border-bottom:2px solid #ff4d3d;padding:0 12mm 2mm;margin:4mm 0 6mm}.t{font-size:15pt;line-height:1.6}.co{font-family:Kanit;font-size:20pt;color:#fff;margin:3mm 0}.f{margin-top:12mm;display:flex;gap:30mm;font-size:12pt}.f b{display:block;font-family:Kanit;font-size:15pt;border-top:1px solid #5fd3ff;padding-top:2mm;min-width:60mm}.s{margin-top:8mm;font-size:9pt;opacity:.75}</style></head><body><div class="c"><div class="in"><h1>ใบประกาศนียบัตรการเรียน</h1><div class="en">CERTIFICATE OF COMPLETION</div><div class="t">ขอมอบให้ไว้เพื่อแสดงว่า</div><div class="nm">' + esc(name) + '</div><div class="t">ได้เรียนครบและผ่านแบบทดสอบทุกบทของคอร์ส</div><div class="co">' + esc(c.dataset.cname) + '</div><div class="t">คะแนนสอบรวม ' + Math.round((prog.exam || 0) * 100) + '%</div><div class="f"><span><b>' + esc(SITE.author || '') + '</b>ผู้สอน</span><span><b>' + esc(d) + '</b>วันที่</span></div><div class="s">' + esc(location.host + location.pathname) + ' · เรียนด้วยตนเองออนไลน์ ไม่ใช่วุฒิการศึกษาหรือการรับรองจากหน่วยงานใด</div></div></div></body></html>');
  w.document.close(); setTimeout(() => w.print(), 900) }) }
/* share */
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-copy]'); if (!b) return; const url = b.dataset.copy; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: document.title, url }); return } catch (e) { } } try { await navigator.clipboard.writeText(url); b.textContent = 'คัดลอกแล้ว ✓' } catch (e) { b.textContent = url } });
})();
