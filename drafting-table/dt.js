/* โต๊ะเขียนแบบเสมือน (Virtual drafting table) — trains manual drafting instruments before CAD.
   Geometry of every task comes from the 90-exercise models (same answer as the worksheets). Units: mm on paper, y up. */
const DT_BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : location.href;
(function () {
'use strict';
const PARTS = window.DT_PARTS || [];
const ASG = (() => { try { const q = new URLSearchParams(location.search); const n = parseInt(q.get('n'), 10); if (!(n >= 1 && n <= 999) || q.get('a') !== '1') return null; return { n, nm: (q.get('nm') || '').slice(0, 60), cls: (q.get('c') || '').slice(0, 40), tl: Math.max(0, Math.min(600, parseInt(q.get('tl'), 10) || 0)) }; } catch (e) { return null; } })();
const stuTxt = () => ASG ? `${ASG.cls ? ASG.cls + ' ' : ''}เลขที่ ${ASG.n}${ASG.nm ? ' ' + ASG.nm : ''}` : '';
const asgQS = () => ASG ? `&n=${ASG.n}&a=1${ASG.cls ? '&c=' + encodeURIComponent(ASG.cls) : ''}${ASG.nm ? '&nm=' + encodeURIComponent(ASG.nm) : ''}${ASG.tl ? '&tl=' + ASG.tl : ''}` : '';
const ROOT = document.getElementById('dtApp');
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const D2R = Math.PI / 180;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f2 = n => (Math.round(n * 100) / 100).toString();
const fmt = n => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };

/* ---------------- configuration (teacher can change) ---------------- */
const CFG = {
  gap: 30,                                       // space between orthographic views (mm)
  pencil: { vis: 'HB', hid: 'H', cen: '2H', cons: '2H', dim: '2H', thin: '2H' },
  sq45: 150, sq30s: 100, sq30l: 100 * Math.sqrt(3),          // set square leg lengths (mm)
  board: { x0: -70, x1: 367, y0: -50, y1: 262 }, // drawing board in paper coords
  paper: { w: 297, h: 210 },
  tsqW: 14,                                      // T-square blade width
};
const LT = { // line types
  cons: { th: 'เส้นร่าง', en: 'Construction line', d: 'เส้นบางจางมาก ใช้ร่างโครงและเส้นฉาย' },
  vis: { th: 'เส้นเต็มหนา', en: 'Visible line', d: 'ขอบรูปที่มองเห็น' },
  hid: { th: 'เส้นประ', en: 'Hidden line', d: 'ขอบที่ถูกบัง' },
  cen: { th: 'เส้นศูนย์กลาง', en: 'Centre line', d: 'แกนของรู/ทรงกระบอก เส้นสมมาตร' },
  thin: { th: 'เส้นเต็มบาง', en: 'Thin line', d: 'เส้นโคนเกลียว ลายตัด เส้นชี้' },
};
const PEN = { HB: 'เข้ม-หนา', H: 'ปานกลาง', '2H': 'แข็ง-บาง' };
const RANK = { vis: 3, hid: 2, cen: 1, thin: 1 };
const TOOLS = {
  hatch: { th: 'ลายตัด', en: 'Hatching' }, lib: { th: 'ชิ้นส่วนสำเร็จรูป', en: 'Standard parts' }, bal: { th: 'บอลลูน', en: 'Balloon' },
  tsq: { th: 'ไม้ที', en: 'T-square' }, sq45: { th: 'ฉาก 45°', en: '45° set square' }, sq30: { th: 'ฉาก 30°/60°', en: '30°/60° set square' },
  comp: { th: 'วงเวียน', en: 'Compass' }, prot: { th: 'โปรแทรกเตอร์', en: 'Protractor' }, scale: { th: 'บรรทัดสเกล', en: 'Scale ruler' },
  conn: { th: 'ขอบตรงต่อจุด', en: 'Straightedge' }, erase: { th: 'ยางลบ', en: 'Eraser' }, shield: { th: 'แผ่นกันลบ', en: 'Erasing shield' }, sel: { th: 'เลือกเส้น', en: 'Select' }, line: { th: 'คำสั่งเส้น', en: 'LINE' }, match: { th: 'แปรงสี', en: 'Match properties' }, ldr: { th: 'เส้นชี้', en: 'Leader' }, proj: { th: 'เส้นฉาย', en: 'Projection lines' }, ell: { th: 'วงรี', en: 'Ellipse' }, fil: { th: 'ลบมุมมน/ตัดมุม', en: 'Fillet/Chamfer' }, text: { th: 'ตัวหนังสือ', en: 'Lettering' }, dim: { th: 'บอกขนาด', en: 'Dimension' },
};
const ICON = {
  match: '<svg viewBox="0 0 30 24"><rect x="4" y="3" width="15" height="7" rx="1.5" fill="#ffd54f" stroke="#7a5b00"/><path d="M19 6.5h4v6h-9v3" fill="none" stroke="#555" stroke-width="1.4"/><rect x="12.5" y="15" width="3" height="7" rx="1" fill="#8d6e63"/></svg>',
  ldr: '<svg viewBox="0 0 30 24"><path d="M4 20L14 8H26" fill="none" stroke="#222" stroke-width="1.3"/><path d="M4 20l1.2-4.2 2.4 2z" fill="#222"/><text x="15" y="6.5" font-size="6.5" font-family="sans-serif" fill="#0a6ec2">4×Ø8</text></svg>',
  proj: '<svg viewBox="0 0 30 24"><rect x="3" y="3" width="9" height="7" fill="none" stroke="#222"/><rect x="3" y="14" width="9" height="7" fill="none" stroke="#222"/><rect x="18" y="3" width="9" height="7" fill="none" stroke="#222"/><path d="M12 6H18M7.5 10V14M12 17.5H22L16 11" fill="none" stroke="#0aa5d8" stroke-width=".9" stroke-dasharray="2 1"/></svg>',
  line: '<svg viewBox="0 0 30 24"><path d="M4 20L13 8L26 8" fill="none" stroke="#222" stroke-width="2"/><circle cx="4" cy="20" r="2.2" fill="#ff8a00"/><text x="17" y="21" font-size="8" font-family="sans-serif" fill="#0a7cc2">40</text></svg>',
  ell: '<svg viewBox="0 0 30 24"><ellipse cx="15" cy="12" rx="12" ry="7" fill="none" stroke="#222" stroke-width="1.8" transform="rotate(-15 15 12)"/><path d="M3 12h24" stroke="#0a7cc2" stroke-width=".8" stroke-dasharray="3 1 1 1"/></svg>',
  fil: '<svg viewBox="0 0 30 24"><path d="M4 4V12A8 8 0 0 0 12 20H26" fill="none" stroke="#222" stroke-width="2"/><path d="M4 12V20H12" fill="none" stroke="#ff4d3d" stroke-width=".9" stroke-dasharray="2 1.5"/></svg>',
  hatch: '<svg viewBox="0 0 30 24"><rect x="4" y="3" width="22" height="18" fill="none" stroke="#222" stroke-width="1.8"/><path d="M4 13L14 3M4 21L22 3M12 21L26 7M20 21l6-6" stroke="#555" stroke-width=".9"/></svg>',
  lib: '<svg viewBox="0 0 30 24"><path d="M3 7h6v10H3zM9 10h18v4H9z" fill="#e8eef8" stroke="#222" stroke-width="1.3"/><path d="M1 12h28" stroke="#0a7cc2" stroke-width=".8" stroke-dasharray="4 1 1 1"/></svg>',
  bal: '<svg viewBox="0 0 30 24"><circle cx="20" cy="8" r="6.5" fill="#fff" stroke="#222" stroke-width="1.3"/><text x="20" y="11" font-size="9" text-anchor="middle" font-family="sans-serif" fill="#222">1</text><path d="M15.5 12.5L5 21" stroke="#222" stroke-width="1"/><circle cx="5" cy="21" r="1.5" fill="#222"/></svg>',
  plist: '<svg viewBox="0 0 30 24"><rect x="3" y="3" width="24" height="18" fill="#fff" stroke="#222" stroke-width="1.2"/><path d="M3 9h24M3 15h24M9 3v18M21 3v18" stroke="#555" stroke-width=".8"/></svg>',
  text: '<svg viewBox="0 0 30 24"><text x="15" y="18" text-anchor="middle" font-size="16" font-weight="700" font-family="sans-serif" fill="#0d3b8e">Aก</text><path d="M4 21h22" stroke="#999" stroke-width=".8"/></svg>',
  sel: '<svg viewBox="0 0 30 24"><path d="M3 18h24" stroke="#222" stroke-width="2.4" stroke-dasharray="4 2"/><path d="M9 3l0 13 3-3 2.5 5 2-1-2.5-5h4z" fill="#fff" stroke="#0a7cc2" stroke-width="1.2"/></svg>',
  tsq: '<svg viewBox="0 0 30 24"><rect x="2" y="2" width="5" height="20" rx="1" fill="#b5402a"/><rect x="7" y="9" width="21" height="5" fill="#f3d98b" stroke="#6b5313" stroke-width=".8"/></svg>',
  sq45: '<svg viewBox="0 0 30 24"><path d="M5 22V4l18 18z" fill="rgba(120,200,190,.5)" stroke="#1e7a6e" stroke-width="1.3"/><circle cx="10" cy="16" r="2" fill="none" stroke="#1e7a6e"/></svg>',
  sq30: '<svg viewBox="0 0 30 24"><path d="M6 22V2l12 20z" fill="rgba(255,170,120,.45)" stroke="#b2541c" stroke-width="1.3"/><circle cx="10" cy="17" r="1.8" fill="none" stroke="#b2541c"/></svg>',
  comp: '<svg viewBox="0 0 30 24"><circle cx="15" cy="3" r="2" fill="#444"/><path d="M15 4L8 22M15 4l7 18" stroke="#444" stroke-width="1.6" fill="none"/><path d="M5 20a11 11 0 0 1 20 0" fill="none" stroke="#0a7cc2" stroke-dasharray="2 1.5"/></svg>',
  prot: '<svg viewBox="0 0 30 24"><path d="M3 21a12 12 0 0 1 24 0z" fill="#e8f0ff" stroke="#3a5a8a" stroke-width="1.2"/><path d="M15 21L22 12" stroke="#ff4d3d" stroke-width="1.3"/></svg>',
  scale: '<svg viewBox="0 0 30 24"><path d="M2 8h26v8H2z" fill="#fff9e6" stroke="#8c7a3a"/><path d="M5 8v3M8 8v2M11 8v3M14 8v2M17 8v3M20 8v2M23 8v3M26 8v2" stroke="#5b4a10"/></svg>',
  conn: '<svg viewBox="0 0 30 24"><path d="M5 19L25 5" stroke="#222" stroke-width="1.6"/><circle cx="5" cy="19" r="2.6" fill="#0a7cc2"/><circle cx="25" cy="5" r="2.6" fill="#0a7cc2"/></svg>',
  erase: '<svg viewBox="0 0 30 24"><path d="M6 15l9-9 9 9-6 6h-6z" fill="#ffb3c1" stroke="#a33" stroke-width="1.2"/><path d="M10 11l9 9" stroke="#a33"/></svg>',
  shield: '<svg viewBox="0 0 30 24"><rect x="3" y="2" width="24" height="20" rx="2" fill="#dfe6ee" stroke="#556"/><rect x="7" y="6" width="10" height="2" rx="1" fill="#fff" stroke="#556" stroke-width=".6"/><circle cx="21" cy="8" r="2" fill="#fff" stroke="#556" stroke-width=".6"/><rect x="7" y="13" width="16" height="2" rx="1" fill="#fff" stroke="#556" stroke-width=".6"/></svg>',
  dim: '<svg viewBox="0 0 30 24"><path d="M4 4v16M26 4v16" stroke="#555"/><path d="M5 14h20" stroke="#555"/><path d="M5 14l4-2v4zM25 14l-4-2v4z" fill="#555"/><text x="15" y="11" font-size="7" text-anchor="middle" fill="#222">40</text></svg>',
};
const LTICON = t => `<svg viewBox="0 0 28 10"><line x1="1" y1="5" x2="27" y2="5" stroke="${t === 'cons' ? '#7d93b0' : '#222'}" stroke-width="${t === 'vis' ? 2.6 : t === 'cons' || t === 'thin' ? .9 : 1.3}" ${t === 'hid' ? 'stroke-dasharray="4 2"' : t === 'cen' ? 'stroke-dasharray="9 2 2 2"' : ''}/></svg>`;

/* ---------------- number input with arithmetic (AutoCAD-style: 60/2+5, (40-12)/2, 3*7.5) ---------------- */
function calcExpr(src) { let t = String(src == null ? '' : src).replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/,/g, '.').replace(/mm|°|deg|\s/g, ''); if (!t) return NaN;
  let i = 0; const peek = () => t[i]; const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') { const o = t[i++]; const w = term(); v = o === '+' ? v + w : v - w; } return v; };
  const term = () => { let v = fac(); while (peek() === '*' || peek() === '/') { const o = t[i++]; const w = fac(); v = o === '*' ? v * w : v / w; } return v; };
  const fac = () => { if (peek() === '-') { i++; return -fac(); } if (peek() === '+') { i++; return fac(); } if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw 0; i++; return v; } const m = /^(\d+\.?\d*|\.\d+)/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  try { const v = expr(); return i === t.length && isFinite(v) ? v : NaN; } catch (e) { return NaN; } }
function calcBadge(inp) { let bd = document.getElementById('dtCalc'); if (!bd) { bd = document.createElement('div'); bd.id = 'dtCalc'; bd.className = 'dt-calc'; document.body.appendChild(bd); }
  const v = inp && inp.value; if (!inp || !isExpr(v)) { bd.hidden = true; return; } const x = calcExpr(v); const r = inp.getBoundingClientRect(); bd.textContent = isNaN(x) ? '⚠ สูตรไม่ถูกต้อง' : '= ' + (Math.round(x * 1000) / 1000); bd.classList.toggle('bad', isNaN(x)); bd.style.left = r.left + 'px'; bd.style.top = (r.bottom + 3) + 'px'; bd.hidden = false; }
function num(v) { if (typeof v === 'number') return v; if (v == null) return NaN; const s = String(v).trim(); if (/^[-+]?\d*\.?\d+$/.test(s)) return +s; return calcExpr(s); }
const isExpr = v => /\d\s*[-+*/×÷xX]\s*[\d(.]|\(/.test(String(v || ''));

/* ---------------- vector helpers ---------------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], crs = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segPt(p, a, b) { const ab = sub(b, a), L2 = dot(ab, ab) || 1e-12; let t = dot(sub(p, a), ab) / L2; t = Math.max(0, Math.min(1, t)); return dist(p, add(a, mul(ab, t))); }
function segInter(a, b, c, d) { const r = sub(b, a), s = sub(d, c), den = crs(r, s); if (Math.abs(den) < 1e-9) return null; const t = crs(sub(c, a), s) / den, u = crs(sub(c, a), r) / den; if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) return null; return add(a, mul(r, t)); }
function segSeg(a, b, c, d) { if (segInter(a, b, c, d)) return 0; return Math.min(segPt(a, c, d), segPt(b, c, d), segPt(c, a, b), segPt(d, a, b)); }
const angOf = u => { let a = Math.atan2(u[1], u[0]) / D2R; a = ((a % 180) + 180) % 180; if (a > 179.95) a = 0; return a; };
const nang = a => ((a % 360) + 360) % 360;
function mergeIv(iv) { iv = iv.filter(x => x[1] > x[0]).sort((a, b) => a[0] - b[0]); const o = []; for (const x of iv) { if (o.length && x[0] <= o.at(-1)[1] + 1e-6) o.at(-1)[1] = Math.max(o.at(-1)[1], x[1]); else o.push(x.slice()); } return o; }
const insideU = (s, iv) => mergeIv(iv).some(x => s[0] >= x[0] - 1e-6 && s[1] <= x[1] + 1e-6);
const overlapU = (s, iv) => iv.some(x => Math.min(s[1], x[1]) - Math.max(s[0], x[0]) > 0.05);
function outsideLen(s, iv) { const m = mergeIv(iv); let inside = 0; for (const x of m) inside += Math.max(0, Math.min(s[1], x[1]) - Math.max(s[0], x[0])); return (s[1] - s[0]) - inside; }

/* ---------------- task building ---------------- */
let TK = null; // current task (derived, not saved)
function vbox(v) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const P = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const s of [...v.v, ...v.h]) { P(s[0], s[1]); P(s[2], s[3]); } for (const a of [...v.va, ...v.ha]) { P(a[0] - a[2], a[1] - a[2]); P(a[0] + a[2], a[1] + a[2]); } return { x0, y0, x1, y1 }; }
function normLine(a, b) { // A = the end where drawing should start (left / bottom)
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (Math.abs(dy) < 1e-6 ? dx < 0 : dy < 0) [a, b] = [b, a];
  const u = nrm(sub(b, a)); return { a, b, u, L: dist(a, b), ang: angOf(u) };
}
function buildTask(code, kind, off) {
  applyPaper((S && S.paper) || 'A4L'); const PW = CFG.paper.w, PH = CFG.paper.h, AW = PW - 47, AH = PH - 50;
  if (code === 'FREE') { const p = { code: 'FREE', th: (S && S.tb && S.tb.title) || 'งานเขียนอิสระ', en: 'Free drawing', views: {}, dims: [], rad: [], goals: [], refIso: '', refViews: '' }; return { code, kind, p, free: true, lines: [], arcs: [], ells: [], views: {}, starts: [{ p: [30, 70], lab: 'S' }], tf: {}, req: [] }; }
  const p = PARTS.find(q => q.code === code); if (!p) return null;
  const T = { code, kind, p, lines: [], arcs: [], ells: [], views: {}, starts: [], tf: {}, req: [] };
  let id = 0;
  const addL = (view, type, s, o) => { const a = [s[0] + o[0], s[1] + o[1]], b = [s[2] + o[0], s[3] + o[1]]; T.lines.push(Object.assign({ id: 'e' + (id++), view, type }, normLine(a, b))); };
  const addA = (view, type, a, o) => { let a0 = nang(a[3]), sw = a[4] - a[3]; if (sw >= 359.5) { a0 = 0; sw = 360; } T.arcs.push({ id: 'e' + (id++), view, type, c: [a[0] + o[0], a[1] + o[1]], r: a[2], a0, a1: a0 + sw }); };
  if (kind === 'ortho') {
    // first angle: top view BELOW the front view, left view on the RIGHT. third angle: top view ABOVE, right view on the RIGHT.
    const third = !!(S && S.proj === 'third') && !!p.views.R && !p.asm; T.third = third; const SV = third ? p.views.R : p.views.L;
    const hasL = !!SV, G = CFG.gap, F = vbox(p.views.F), Tv = vbox(p.views.T), L = hasL ? vbox(SV) : { x0: 0, x1: 0, y0: 0, y1: 0 };
    const fw = F.x1 - F.x0, fh = F.y1 - F.y0, th = Tv.y1 - Tv.y0, lw = L.x1 - L.x0;
    const gw = fw + (hasL ? G + lw : 0), gh = fh + G + th;
    let ox = Math.round(22 + (AW - gw) / 2); const topF = Math.round(PH - 12 - (AH - gh) / 2), oyF = third ? topF - th - G - fh : topF - fh;
    if (p.asm) { const lt = plTop(p.asm.comps.length); const tx1 = ox + fw + 16, ty0 = oyF - G - th - 16; if (tx1 > TBLK.x0 - 2 && ty0 < lt) ox = Math.max(28, Math.round(ox - (tx1 - TBLK.x0 + 2))); }
    T.tf.F = [ox - F.x0, oyF - F.y0]; T.tf.T = third ? [ox - F.x0, oyF + fh + G - Tv.y0] : [ox - F.x0, oyF - G - Tv.y1]; if (hasL) T.tf.L = [ox + fw + G - L.x0, oyF - F.y0];
    const VN = { F: p.asm ? 'ภาพตัดด้านหน้า (Sectional front view)' : 'ภาพด้านหน้า (Front view)', T: 'ภาพด้านบน (Top view)', L: third ? 'ภาพด้านขวา (Right view)' : 'ภาพด้านซ้าย (Left view)' };
    for (const k of ['F', 'T', 'L'].filter(k => k === 'L' ? hasL : p.views[k])) {
      const v = k === 'L' ? SV : p.views[k], o = T.tf[k], bb = vbox(v);
      T.views[k] = { name: VN[k], box: [bb.x0 + o[0], bb.y0 + o[1], bb.x1 + o[0], bb.y1 + o[1]] };
      v.v.forEach(s => addL(k, 'vis', s, o)); v.h.forEach(s => addL(k, 'hid', s, o)); v.c.forEach(s => addL(k, 'cen', s, o));
      v.va.forEach(a => addA(k, 'vis', a, o)); v.ha.forEach(a => addA(k, 'hid', a, o));
      (v.t || []).forEach(s => addL(k, 'thin', s, o)); (v.ta || []).forEach(a => addA(k, 'thin', a, o));
    }
    if (p.asm) T.asm = asmBuild(p.asm, T.tf.F);
    T.starts.push({ p: [ox, oyF], lab: 'S' });
    // required dimensions
    const AXV = { x: ['F', 'T'], y: ['T', 'L'], z: ['F', 'L'] };
    const seen = new Set();
    for (const d of p.dims) { const a = Math.min(d[2], d[3]), b = Math.max(d[2], d[3]); const key = d[1] + a + ',' + b; if (seen.has(key)) continue; seen.add(key); T.req.push({ k: 'lin', ax: d[1], a, b, v: d[0], views: AXV[d[1]], txt: fmt(b - a) }); }
    const MAP3 = { F: q => [q[0], q[2]], T: q => [q[0], q[1]], L: third ? q => [q[1], q[2]] : q => [-q[1], q[2]] };
    for (const a of p.angs || []) { const q = MAP3[a.v](a.o), o = T.tf[a.v]; T.req.push({ k: 'ang', v: a.v, o: [Math.round((q[0] + o[0]) * 1000) / 1000, Math.round((q[1] + o[1]) * 1000) / 1000], val: a.val, txt: fmt(a.val) + '°' }); }
    for (const n of p.nts || []) { const q = MAP3[n.v](n.p), o = T.tf[n.v]; T.req.push({ k: 'note', v: n.v, p: [q[0] + o[0], q[1] + o[1]], txt: n.txt }); }
    for (const r of p.rad) T.req.push({ k: r.t === 'R' ? 'R' : 'D', r: r.r, v: r.v, txt: (r.t === 'R' ? 'R' : 'Ø') + fmt(r.t === 'R' ? r.r : 2 * r.r) + (r.n > 1 ? ' (' + r.n + ' ตำแหน่ง)' : '') });
  } else {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of p.iso) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
    const EL = (p.isoE || []).map(([cx, cy, R, rot, t0, t1]) => ({ c: [cx, cy], R, rx: R * Math.sqrt(1.5), ry: R * Math.SQRT1_2, rot, t0, t1 }));
    for (const e of EL) for (let t = e.t0; t <= e.t1 + .01; t += 5) { const q = ellPt(e, t); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const o = [Math.round(22 + (AW - (x1 - x0)) / 2 - x0), Math.round(36 + (AH - (y1 - y0)) / 2 - y0)];
    T.tf.I = o; p.iso.forEach(s => addL('I', 'vis', s, o)); EL.forEach((e, i) => T.ells.push({ ...e, id: 'E' + i, view: 'I', type: 'vis', c: [Math.round((e.c[0] + o[0]) * 1000) / 1000, Math.round((e.c[1] + o[1]) * 1000) / 1000] }));
    T.views.I = { name: 'ภาพไอโซเมตริก (Isometric)', box: [x0 + o[0], y0 + o[1], x1 + o[0], y1 + o[1]] };
    let best = null; for (const e of T.lines) for (const q of [e.a, e.b]) if (!best || q[0] < best[0] - 1e-6 || (Math.abs(q[0] - best[0]) < 1e-6 && q[1] < best[1])) best = q;
    T.starts.push({ p: best.slice(), lab: 'S' });
  }
  if (off && (off[0] || off[1])) shiftTask(T, off);
  return T;
}
function shiftTask(T, d) {
  const sh = q => { q[0] += d[0]; q[1] += d[1]; };
  for (const l of T.lines) { l.a = [l.a[0] + d[0], l.a[1] + d[1]]; l.b = [l.b[0] + d[0], l.b[1] + d[1]]; } for (const a of T.arcs) a.c = [a.c[0] + d[0], a.c[1] + d[1]]; for (const e of T.ells || []) e.c = [e.c[0] + d[0], e.c[1] + d[1]];
  for (const k in T.views) { const b = T.views[k].box; T.views[k].box = [b[0] + d[0], b[1] + d[1], b[2] + d[0], b[3] + d[1]]; } for (const k in T.tf) T.tf[k] = [T.tf[k][0] + d[0], T.tf[k][1] + d[1]]; if (T.asm) shiftAsm(T.asm, d); for (const st of T.starts) st.p = [st.p[0] + d[0], st.p[1] + d[1]]; for (const q of T.req || []) { if (q.o) q.o = [q.o[0] + d[0], q.o[1] + d[1]]; if (q.p) q.p = [q.p[0] + d[0], q.p[1] + d[1]]; }
}
/* layout box (views + room for dimensions) and whether it fits in the frame */
const FRAME = { x0: 10, y0: 10, x1: 287, y1: 200 }, TBLK = { x0: 177, y0: 10, x1: 287, y1: 52 };
const PAPERS = { A4L: { w: 297, h: 210, n: 'A4 แนวนอน' }, A4P: { w: 210, h: 297, n: 'A4 แนวตั้ง' }, A3L: { w: 420, h: 297, n: 'A3 แนวนอน' }, A3P: { w: 297, h: 420, n: 'A3 แนวตั้ง' }, A2L: { w: 594, h: 420, n: 'A2 แนวนอน' }, A2P: { w: 420, h: 594, n: 'A2 แนวตั้ง' } };
let PAPERK = 'A4L';
function applyPaper(k) { if (!PAPERS[k]) k = 'A4L'; PAPERK = k; const P = PAPERS[k], W = P.w, H = P.h; // ISO 5457: frame 10 mm, title block 110 mm wide at the bottom right
  CFG.paper.w = W; CFG.paper.h = H; Object.assign(CFG.board, { x0: -70, x1: W + 70, y0: -50, y1: H + 52 });
  Object.assign(FRAME, { x0: 10, y0: 10, x1: W - 10, y1: H - 10 }); Object.assign(TBLK, { x0: W - 120, y0: 10, x1: W - 10, y1: 52 });
  if (typeof CELL !== 'undefined') { CELL.name = [W - 120, 34, W - 50, 43]; CELL.date = [W - 50, 34, W - 10, 43]; TB_CELLS.name = [W - 118.5, 35.6]; TB_CELLS.date = [W - 48.5, 35.6]; } }
function layoutBox(T, d = [0, 0]) { const m = T.kind === 'ortho' ? 16 : 14; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k in T.views) { const b = T.views[k].box; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } return [x0 - m + d[0], y0 - m + d[1], x1 + m + d[0], y1 + m + d[1]]; }
function fitsFrame(B) { const why = []; if (B[0] < FRAME.x0 + 1) why.push('ล้นกรอบด้านซ้าย ' + fmt(Math.ceil(FRAME.x0 + 1 - B[0])) + ' mm'); if (B[2] > FRAME.x1 - 1) why.push('ล้นกรอบด้านขวา ' + fmt(Math.ceil(B[2] - FRAME.x1 + 1)) + ' mm'); if (B[1] < FRAME.y0 + 1) why.push('ล้นกรอบด้านล่าง ' + fmt(Math.ceil(FRAME.y0 + 1 - B[1])) + ' mm'); if (B[3] > FRAME.y1 - 1) why.push('ล้นกรอบด้านบน ' + fmt(Math.ceil(B[3] - FRAME.y1 + 1)) + ' mm'); if (!why.length && B[2] > TBLK.x0 && B[1] < TBLK.y1) why.push('ทับตารางรายการ (Title block) มุมขวาล่าง'); if (!why.length && TK && TK.asm && B[2] > TBLK.x0 && B[1] < plTop(plRows())) why.push('ทับตารางรายการชิ้นส่วน (Parts list) เหนือตารางรายการ'); return why; }
function moveOrigin(d, quiet) {
  d = [Math.round(d[0]), Math.round(d[1])]; if (!d[0] && !d[1]) return true;
  const why = fitsFrame(layoutBox(TK, d)); if (why.length) { info('วางตรงนี้ไม่ได้ รูปจะออกนอกกรอบ', why.join(' · ') + ' (คิดเผื่อที่บอกขนาดรอบรูปแล้ว)'); return false; }
  const mv = q => q && [q[0] + d[0], q[1] + d[1]];
  for (const x of S.texts || []) { const b = textBox(x); if (!(b[0] >= TBLK.x0 - .5 && b[3] <= TBLK.y1 + 1)) x.p = mv(x.p); }
  for (const l of S.lines) { l.a = mv(l.a); l.b = mv(l.b); } for (const a of S.arcs) a.c = mv(a.c); for (const e of S.ells || []) e.c = mv(e.c); for (const m of S.marks) m.p = mv(m.p); for (const x of S.dims) { if (x.p1) { x.p1 = mv(x.p1); x.p2 = mv(x.p2); } if (x.c) x.c = mv(x.c); if (x.q) { x.p = mv(x.p); x.q = mv(x.q); } } for (const b of S.bal || []) { b.p = mv(b.p); b.bc = mv(b.bc); b.tp = mv(b.tp); } for (const h of S.hatch || []) h.tp = mv(h.tp);
  S.off = [(S.off ? S.off[0] : 0) + d[0], (S.off ? S.off[1] : 0) + d[1]]; shiftTask(TK, d);
  if (S.tsq.att) S.tsq.y += d[1]; S.sq.x += d[0];
  if (U.lastEnd) U.lastEnd = mv(U.lastEnd);
  Object.assign(U, { start: null, connA: null, dimPts: [], dimArc: null, dimBase: null, scaleRef: null, protRef: null, moved: null });
  SNAPV = -1; bump(); renderStatic(); renderAll(); if (!quiet) good('ย้ายจุดเริ่ม S แล้ว', 'เส้นที่เขียนไว้ย้ายตามไปด้วยทั้งหมด'); return true;
}
function centreOrigin() { const B = layoutBox(TK); const cx = (B[0] + B[2]) / 2, cy = (B[1] + B[3]) / 2; const w = B[2] - B[0], h = B[3] - B[1];
  // usable area: frame minus a strip above the title block when the layout is wide
  let tx = (FRAME.x0 + FRAME.x1) / 2, ty = (FRAME.y0 + FRAME.y1) / 2; if (w > TBLK.x0 - FRAME.x0 - 2) ty = (TBLK.y1 + FRAME.y1) / 2; else if (h > FRAME.y1 - TBLK.y1 - 2) tx = (FRAME.x0 + TBLK.x0) / 2;
  if (!moveOrigin([tx - cx, ty - cy], true)) { if (!moveOrigin([tx - cx, (TBLK.y1 + FRAME.y1) / 2 - cy], true)) return; } good('จัดรูปไว้กลางกระดาษแล้ว', 'เผื่อที่บอกขนาดรอบรูปและไม่ทับตารางรายการ'); }

/* ---------------- session state ---------------- */
let S = null; // saved
const U = { view: null, start: null, dir: 1, len: '', back: '', comp: null, scaleRef: null, scaleDir: 0, protRef: null, connA: null, dimKind: 'A', dimPts: [], dimArc: null, dimSide: 1, hover: null, sel: null, side: 'ref', toasts: [], toolVis: 'show' };
function newSession(o) {
  S = { v: 1, code: o.code, kind: o.kind, mode: o.mode, hand: o.hand || 'R', limit: o.limit || 0, used: 0, t0: Date.now(), pencil: null, lt: null, tool: null, shield: false, scale: '1:1', proj: o.proj === 'third' ? 'third' : 'first',
    stu: ASG ? { ...ASG } : null, tsq: { att: null, y: 150, free: true, dx: 0 }, sq: { x: 120, o45: 0, o30: 1 }, paper: o.paper || LS.get('dt-paper', 'A4L'), lines: [], arcs: [], ells: [], marks: [], dims: [], texts: [], guides: [], hatch: [], bal: [], plist: [], libs: [], err: { tool: 0, tech: 0, line: 0, acc: 0, dim: 0, asm: 0 }, log: [], once: {}, n: 0, order: [], finished: null };
  TK = buildTask(S.code, S.kind, S.off);
  Object.assign(U, { start: null, comp: null, scaleRef: null, protRef: null, connA: null, dimPts: [], dimArc: null, len: '', back: '', dimKind: 'A', dimBase: null, moveS: false, lastEnd: null, pickStart: false, noAuto: false, balP: null, libP: null });
  if (o.demo) S.demo = true;
  fitView(); renderAll(); save(); if (o.demo) return;
  info('เริ่มงาน ' + TK.p.code + ' ' + TK.p.th, S.mode === 'tut' ? 'ทำตามขั้นตอนในแท็บ "ผู้ช่วย" ทางขวา เส้นสีฟ้ากะพริบคือเส้นที่ควรเขียนต่อไป' : 'โหมดทดสอบ: ไม่มีผู้ช่วยแนะนำ แต่ระบบยังเตือนทันทีเมื่อใช้เครื่องมือผิด');
}
function save() { if (S && !S.demo) { if (S.code === 'FREE') { const r = S.ref; if (r) S.ref = { ...r, src: null }; LS.set('dt-free-v1', S); if (r) S.ref = r; } else LS.set('dt-cur-v1', S); } }

/* ---------------- logging & warnings ---------------- */
const CATN = { tool: 'การเลือกใช้เครื่องมือ', tech: 'เทคนิคและลำดับการเขียน', line: 'ชนิดเส้นและดินสอ', acc: 'ความถูกต้องของขนาด', dim: 'การบอกขนาด', asm: 'ภาพประกอบ (ลายตัด/บอลลูน/รายการ)' };

/* small "correct way" pictures for explanations */
const PIC = (() => {
  const st = '<style>.pl{fill:none;stroke:#0d3b8e;stroke-width:1.6}.pd{fill:none;stroke:#2a9d4b;stroke-width:1}.pt{font:bold 11px sans-serif;fill:#2a9d4b}.px{fill:none;stroke:#c62828;stroke-width:1.2}.pc{font:11px sans-serif;fill:#333}</style>';
  const ah = (x, y, a) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); const b = [x - 7 * c, y - 7 * s], n = [-s * 2.2, c * 2.2]; return `<path d="M${x} ${y}L${b[0] + n[0]} ${b[1] + n[1]}L${b[0] - n[0]} ${b[1] - n[1]}Z" fill="#2a9d4b"/>`; };
  // isometric: box edge along 30deg, dim parallel to edge, extension lines along the other axis
  const c30 = Math.cos(Math.PI / 6), s30 = 0.5;
  const O = [40, 110], X = [O[0] + 80 * c30, O[1] - 80 * s30], Y = [O[0] - 0, O[1]], Z = [O[0], O[1] - 45];
  const L = 60, A = [40, 110], B = [40 + L * c30, 110 - L * s30], ex = [-c30, -s30]; // extension toward the other horizontal axis (150deg, pointing out/left-down)
  const e1 = [A[0] + 22 * ex[0] * -1, 0];
  const iso = (() => { const O = [62, 112], X = [.866, -.5], Y = [-.866, -.5], Z = [0, -1]; const pt = (x, y, z) => [O[0] + X[0] * x + Y[0] * y, O[1] + X[1] * x + Y[1] * y - z]; const L = (...q) => 'M' + q.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
    const a = 70, b = 35, h = 40; let g = `<path class="pl" d="${L(pt(0, 0, 0), pt(a, 0, 0), pt(a, 0, h), pt(0, 0, h), pt(0, 0, 0))} ${L(pt(0, 0, 0), pt(0, b, 0), pt(0, b, h), pt(0, 0, h))} ${L(pt(0, b, h), pt(a, b, h), pt(a, 0, h))}"/>`;
    const ex = [.866, .5]; const P0 = pt(0, 0, 0), P1 = pt(a, 0, 0); const o = (p, k) => [p[0] + ex[0] * k, p[1] + ex[1] * k];
    g += `<path class="pd" d="${L(o(P0, 2), o(P0, 14))} ${L(o(P1, 2), o(P1, 14))} ${L(o(P0, 11), o(P1, 11))}"/>${ah(o(P1, 11)[0], o(P1, 11)[1], -30)}${ah(o(P0, 11)[0], o(P0, 11)[1], 150)}`; const m = o(pt(a / 2, 0, 0), 11); g += `<text class="pt" x="${m[0] - 2}" y="${m[1] + 12}" transform="rotate(-30 ${m[0]} ${m[1]})">70</text>`;
    const Q0 = pt(a, 0, 0), Q1 = pt(a, 0, h), xe = [.866, -.5]; const q = (p, k) => [p[0] + xe[0] * k, p[1] + xe[1] * k];
    g += `<path class="pd" d="${L(q(Q0, 2), q(Q0, 14))} ${L(q(Q1, 2), q(Q1, 14))} ${L(q(Q0, 11), q(Q1, 11))}"/>${ah(q(Q1, 11)[0], q(Q1, 11)[1], -90)}${ah(q(Q0, 11)[0], q(Q0, 11)[1], 90)}`; const n = q(pt(a, 0, h / 2), 11); g += `<text class="pt" x="${n[0] + 3}" y="${n[1] + 4}">40</text>`;
    return `<svg viewBox="0 0 330 130" width="330" height="130">${st}${g}<text class="pc" x="150" y="20">✓ เส้นบอกขนาดขนานกับขอบที่วัด</text><text class="pc" x="162" y="35">(แนว 30° หรือแนวตั้ง)</text><text class="pc" x="150" y="54">✓ เส้นช่วยขนานกับแกนอีกแกน</text><text class="pc" x="150" y="73">✓ ตัวเลขเอียงตามเส้นบอกขนาด</text><text class="pc" x="150" y="94">✗ ห้ามใช้เส้นนอน-ตั้งแบบภาพฉาย</text><text class="pc" x="162" y="109">ระยะแนวนอนบนภาพ 3 มิติ</text><text class="pc" x="162" y="124">ไม่ใช่ความยาวจริง</text></svg>`; })();
  const ortho = `<svg viewBox="0 0 330 120" width="330" height="120">${st}
<path class="pl" d="M40 30H120V80H40Z"/><path class="pd" d="M40 84V102 M120 84V102 M42 98H118"/>${ah(118, 98, 0)}${ah(42, 98, 180)}<text class="pt" x="72" y="95">80</text>
<path class="pd" d="M36 30H18 M36 80H18 M22 32V78"/>${ah(22, 32, -90)}${ah(22, 78, 90)}<text class="pt" x="8" y="60" transform="rotate(-90 14 58)">50</text>
<text class="pc" x="132" y="36">① แตะจุดที่ 1</text><text class="pc" x="132" y="54">② แตะจุดที่ 2</text><text class="pc" x="132" y="72">③ ระบบวางเส้นให้ (ห่าง 10 mm)</text><text class="pc" x="132" y="90">④ พิมพ์ตัวเลข = ขนาดจริง</text></svg>`;
  const val = `<svg viewBox="0 0 300 90" width="300" height="90">${st}
<path class="pl" d="M30 60H150"/><path class="pd" d="M30 56V30 M150 56V30 M32 36H148"/>${ah(148, 36, 0)}${ah(32, 36, 180)}<text class="pt" x="80" y="32">60</text>
<text class="pc" x="160" y="34">ตัวเลข = ระยะจริง</text><text class="pc" x="160" y="52">ระหว่างจุดที่แตะ</text><text class="pc" x="160" y="70">(มาตราส่วน 1:1)</text></svg>`;
  return { iso, ortho, val };
})();
function warn(cat, title, msg, opt = {}) {
  if (opt.once) { if (S.once[opt.once]) { toast('warn', title, msg, opt.pic); return; } S.once[opt.once] = 1; }
  if (cat && !opt.free) S.err[cat]++;
  S.log.unshift({ k: 'warn', cat, title, msg, t: Date.now() }); if (S.log.length > 200) S.log.length = 200;
  toast('warn', title, msg, opt.pic); save(); renderSide();
}
function info(title, msg, pic) { toast('info', title, msg, pic); }
function good(title, msg) { toast('good', title, msg); S.log.unshift({ k: 'ok', title, msg, t: Date.now() }); }
function toast(kind, title, msg, pic) {
  const box = ROOT.querySelector('.dt-toast'); if (!box) return;
  for (const o of [...box.children]) if (o.dataset.k === title) o.remove();
  const el = document.createElement('div'); el.className = 't ' + (kind === 'warn' ? '' : kind); el.setAttribute('role', kind === 'warn' ? 'alert' : 'status');
  el.innerHTML = `<span class="ic" aria-hidden="true">${kind === 'warn' ? warnIcon(22) : kind === 'good' ? '✅' : 'ℹ️'}</span><div><b>${esc(title)}</b>${esc(msg || '')}${pic && PIC[pic] ? `<div class="pic">${PIC[pic]}</div>` : ''}</div><button class="x" aria-label="ปิด">×</button>`; el.dataset.k = title;
  el.querySelector('.x').onclick = () => el.remove();
  box.prepend(el); while (box.children.length > 2) box.lastChild.remove();
  setTimeout(() => el.remove(), pic ? 14000 : kind === 'warn' ? 8000 : 4500);
}
const warnIcon = (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 2L23 21H1z" fill="#ffcc00" stroke="#c62828" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9v6" stroke="#c62828" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18" r="1.4" fill="#c62828"/></svg>`;

/* ---------------- snapping ---------------- */
let SNAPV = -1, SNAPC = [];
function live(a) { return a.filter(x => !x.del); }
function snapPoints() {
  if (SNAPV === S.n) return SNAPC;
  const P = []; const push = (p, k) => { if (!P.some(q => dist(q.p, p) < 0.02)) P.push({ p, k }); };
  for (const s of TK.starts) push(s.p, 'start');
  for (const m of live(S.marks)) push(m.p, 'mark');
  const L = live(S.lines);
  for (const l of L) { push(l.a, 'end'); push(l.b, 'end'); }
  for (const a of live(S.arcs)) { push(a.c, 'cen'); if (a.a1 - a.a0 < 359.9) { push(arcPt(a, a.a0), 'end'); push(arcPt(a, a.a1), 'end'); } }
  for (const e of live(S.ells || [])) { push(e.c, 'cen'); for (const d of [0, 90, 180, 270]) if (inERange(e, d, .01)) push(ellPt(e, d).map(v => Math.round(v * 1000) / 1000), 'end'); if (!eFull(e)) { push(ellPt(e, eT0(e)).map(v => Math.round(v * 1000) / 1000), 'end'); push(ellPt(e, eT1(e)).map(v => Math.round(v * 1000) / 1000), 'end'); } for (const q of ellTanPts(e)) push(q, 'tan'); }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const x = segInter(L[i].a, L[i].b, L[j].a, L[j].b); if (x) push([Math.round(x[0] * 1000) / 1000, Math.round(x[1] * 1000) / 1000], 'int'); }
  SNAPV = S.n; SNAPC = P; return P;
}
const ellPt = (e, deg) => { const t = deg * D2R, r = e.rot * D2R, x = e.rx * Math.cos(t), y = e.ry * Math.sin(t); return [e.c[0] + x * Math.cos(r) - y * Math.sin(r), e.c[1] + x * Math.sin(r) + y * Math.cos(r)]; };
const eT0 = e => e.t0 == null ? 0 : e.t0, eT1 = e => e.t1 == null ? 360 : e.t1, eFull = e => eT1(e) - eT0(e) >= 359.5;
function ellParam(e, p) { const r = -e.rot * D2R, d = sub(p, e.c); const x = d[0] * Math.cos(r) - d[1] * Math.sin(r), y = d[0] * Math.sin(r) + d[1] * Math.cos(r); return nang(Math.atan2(y / e.ry, x / e.rx) / D2R); }
const inERange = (e, t, tol = 1) => eFull(e) || [t, t + 360, t - 360].some(x => x >= eT0(e) - tol && x <= eT1(e) + tol);
function ellPath(e) { if (eFull(e)) return null; const n = Math.max(8, Math.ceil((eT1(e) - eT0(e)) / 4)); let d = ''; for (let i = 0; i <= n; i++) { const q = ellPt(e, eT0(e) + (eT1(e) - eT0(e)) * i / n); d += (i ? 'L' : 'M') + P(q); } return d; }
function ellTanPts(e) { const out = []; for (const a of [0, 30, 90, 150]) { const u = [Math.cos(a * D2R), Math.sin(a * D2R)]; const r = -e.rot * D2R; const ul = [u[0] * Math.cos(r) - u[1] * Math.sin(r), u[0] * Math.sin(r) + u[1] * Math.cos(r)]; const t = Math.atan2(ul[1] * e.ry, ul[0] * e.rx) / D2R + 90; for (const tt of [t, t + 180]) { const n = nang(tt); if (inERange(e, n, .01)) out.push(ellPt(e, n).map(v => Math.round(v * 1000) / 1000)); } } return out; }
function ellDist(e, p) { if (!inERange(e, ellParam(e, p), 2)) return 1e9; const r = -e.rot * D2R, d = sub(p, e.c); const x = d[0] * Math.cos(r) - d[1] * Math.sin(r), y = d[0] * Math.sin(r) + d[1] * Math.cos(r); const k = Math.hypot(x / e.rx, y / e.ry); return Math.abs(k - 1) * Math.min(e.rx, e.ry); }
const arcPt = (a, deg) => [a.c[0] + a.r * Math.cos(deg * D2R), a.c[1] + a.r * Math.sin(deg * D2R)];
const isSnap = p => snapPoints().some(q => dist(q.p, p) < 0.03);



/* ---------------- free drawing mode (own worksheet, no answer key) ---------------- */
function startFree(saved) {
  if (saved) { S = saved; S.t0 = Date.now(); ensureS(); const img = LS.get('dt-free-img', null); if (S.ref && img && img.v === S.ref.v) S.ref.src = img.src; TK = buildTask('FREE', S.kind, S.off); }
  else { newSession({ paper: ST.paper, code: 'FREE', kind: ST.kind, mode: 'tut', hand: ST.hand, limit: 0, demo: true }); S.demo = false; S.free = true; S.tb = { title: 'งานเขียนอิสระ', code: '', scale: '1:1' }; S.ref = null; }
  ROOT.classList.add('free'); U.side = 'ref'; SNAPV = -1; fitView(); renderStatic(); renderAll(); startTimer(); save();
  try { history.replaceState(null, '', location.pathname + '?free=1' + (S.kind === 'iso' ? '&k=iso' : '')); } catch (e) { }
  if (!saved) info('เขียนอิสระ (Free drawing)', 'กดแท็บ "แบบงาน" ทางขวาเพื่อนำเข้ารูปภาพหรือ PDF ของแบบงาน แล้วเขียนด้วยเครื่องมือทั้งหมดได้ตามต้องการ ระบบบันทึกงานในเครื่องนี้ให้อัตโนมัติ');
}
function freePanel() {
  const R = S.ref;
  let h = `<div class="task"><b>เขียนอิสระ:</b> กระดาษเปล่า ${PAPERS[S.paper] ? PAPERS[S.paper].n : ''} ใช้เครื่องมือได้ทุกอย่าง ไม่มีเฉลยจึงไม่ตรวจตำแหน่งและไม่ให้คะแนน แต่ยังเตือนวิธีใช้เครื่องมือ ดินสอ และชนิดเส้น</div>
  <div class="fp"><h4>1. นำเข้าแบบงาน</h4><label class="fbtn">📂 เลือกรูปภาพหรือ PDF<input type="file" id="dtRefF" accept="image/*,application/pdf,.pdf" hidden></label>`;
  if (R && R.src) { h += `<div class="ref zoomable" data-fsheet="1" title="แตะเพื่อเปิดหน้าต่างแบบงาน"><img src="${R.src}" alt="แบบงาน"><span class="zhint">🔍 แตะเพื่อขยาย</span></div><p class="en" style="margin:2px 0">${esc(R.name || '')}${R.pages > 1 ? ` · หน้า <input type="number" id="dtRefPg" min="1" max="${R.pages}" value="${R.page || 1}" style="width:52px"> / ${R.pages}` : ''}</p>
    <label class="fchk"><input type="checkbox" id="dtRefU" ${R.under ? 'checked' : ''}> วางรองใต้กระดาษ (ลอกลาย) <small>ไม่พิมพ์ลง PDF</small></label>
    ${R.under ? `<div class="fgrid"><label>ความจาง <input type="range" id="dtRefO" min="10" max="80" value="${R.op || 35}"></label><label>ขนาด % <input type="text" data-calc id="dtRefS" value="${R.sc || 100}" style="width:60px"></label><label>X mm <input type="text" data-calc id="dtRefX" value="${fmt(R.x)}" style="width:60px"></label><label>Y mm <input type="text" data-calc id="dtRefY" value="${fmt(R.y)}" style="width:60px"></label></div><p class="en" style="margin:0">ขนาด 100% = กว้างเท่ากรอบกระดาษ · ถ้าแบบระบุมาตราส่วน ให้ปรับ % จนระยะบนรูปตรงกับบรรทัดสเกล</p>` : ''}
    <button class="b" data-fact="refdel">ลบแบบงานที่นำเข้า</button>`; }
  else h += `<p class="en" style="margin:4px 0">รองรับ JPG, PNG และ PDF (เลือกหน้าได้) รูปจะย่อให้เหมาะและเก็บในเครื่องนี้เท่านั้น</p>`;
  h += `<h4>2. ตั้งค่างาน</h4><div class="fgrid"><label>ชื่องาน <input type="text" id="dtFT" value="${esc((S.tb && S.tb.title) || '')}" maxlength="40"></label><label>ประเภท <select id="dtFK"><option value="ortho" ${S.kind === 'ortho' ? 'selected' : ''}>ภาพฉาย</option><option value="iso" ${S.kind === 'iso' ? 'selected' : ''}>ไอโซเมตริก</option></select></label></div><p class="en" style="margin:0">เปลี่ยนขนาดกระดาษได้ที่ช่องกระดาษบนแถบมุมมอง · แก้ตารางรายการโดยแตะที่ตาราง</p>
  <h4>3. บันทึก / เปิด / พิมพ์</h4><div class="frow"><button class="b go" data-fact="save">💾 บันทึกเป็นไฟล์</button><label class="fbtn">📂 เปิดไฟล์งาน<input type="file" id="dtFOpen" accept=".json,.dtw,application/json" hidden></label><button class="b" data-fact="pdf">🖨 พิมพ์ / PDF</button><button class="b" data-fact="new">🗒 เริ่มแผ่นใหม่</button></div>
  <p class="en">งานบันทึกอัตโนมัติในเบราว์เซอร์นี้ (เปิดหน้าเว็บใหม่จะทำต่อได้) ใช้ "บันทึกเป็นไฟล์" เพื่อเก็บไว้ในเครื่องหรือย้ายไปทำต่อที่เครื่องอื่น</p></div>`;
  return h;
}
async function loadRef(file) {
  if (!file) return; const name = file.name || 'แบบงาน';
  try {
    if (/pdf$/i.test(file.type) || /\.pdf$/i.test(name)) {
      info('กำลังเปิด PDF…', ''); const lib = await import(new URL('vendor/pdf.min.mjs', DT_BASE).href); lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', DT_BASE).href;
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; U.pdfDoc = doc; U.pdfName = name; await refFromPdf(1); return;
    }
    const url = URL.createObjectURL(file); const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    setRef(img, img.naturalWidth, img.naturalHeight, name, 1, 1); URL.revokeObjectURL(url);
  } catch (e) { warn(null, 'เปิดไฟล์ไม่ได้', (/pdf/i.test(name) ? 'เปิด PDF ไม่สำเร็จ (ใช้ได้บนเว็บไซต์จริง) ลองแปลงหน้าเป็นรูปภาพ (ภาพหน้าจอ) แล้วนำเข้าแทน · ' : '') + String(e && e.message || e).slice(0, 120), { free: true }); }
}
async function refFromPdf(pg) {
  const doc = U.pdfDoc; if (!doc) return; pg = Math.max(1, Math.min(doc.numPages, pg | 0)); const page = await doc.getPage(pg); const v0 = page.getViewport({ scale: 1 }); const sc = Math.min(3, 2000 / Math.max(v0.width, v0.height)); const vp = page.getViewport({ scale: sc });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: g, viewport: vp }).promise;
  setRef(c, c.width, c.height, U.pdfName, pg, doc.numPages);
}
function setRef(srcEl, w, h, name, page, pages) {
  const k = Math.min(1, 1800 / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(srcEl, 0, 0, c.width, c.height);
  const src = c.toDataURL('image/jpeg', .85); const old = S.ref || {}; const fw = FRAME.x1 - FRAME.x0;
  S.ref = { v: Date.now().toString(36), src, w: c.width, h: c.height, name, page, pages, under: !!old.under, op: old.op || 35, sc: old.sc || 100, fw, x: old.x != null ? old.x : FRAME.x0, y: old.y != null ? old.y : FRAME.y0 };
  try { LS.set('dt-free-img', { v: S.ref.v, src }); } catch (e) { } save(); renderStatic(); renderAll(); openSheet(true); good('นำเข้าแบบงานแล้ว', 'ดูแบบในหน้าต่างลอย (ลาก ย่อ ขยายได้) หรือติ๊ก "วางรองใต้กระดาษ" เพื่อลอกลาย');
}
function freeSaveFile() {
  const r = S.ref; const data = { app: 'drafting-table', type: 'free', v: 1, saved: new Date().toISOString(), S: { ...S, ref: r ? { ...r } : null } };
  const nm = String((S.tb && S.tb.title) || 'งานเขียนอิสระ').replace(/[\\/:*?"<>|]/g, '-').slice(0, 40);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = nm + '.dtw.json'; document.body.appendChild(a); a.click(); a.remove(); good('บันทึกไฟล์แล้ว', nm + '.dtw.json · เปิดต่อได้ด้วยปุ่ม "เปิดไฟล์งาน"');
}
async function freeOpenFile(file) {
  try { const d = JSON.parse(await file.text()); if (!d || d.app !== 'drafting-table' || !d.S || d.S.code !== 'FREE') throw new Error('ไม่ใช่ไฟล์งานเขียนอิสระของโต๊ะเขียนแบบ');
    const s2 = d.S; if (s2.ref && s2.ref.src) { try { LS.set('dt-free-img', { v: s2.ref.v, src: s2.ref.src }); } catch (e) { } } ST.kind = s2.kind; S = s2; S.t0 = Date.now(); ensureS(); TK = buildTask('FREE', S.kind, S.off); SNAPV = -1; fitView(); save(); renderStatic(); renderAll(); good('เปิดงานแล้ว', file.name);
  } catch (e) { warn(null, 'เปิดไฟล์ไม่ได้', String(e.message || e), { free: true }); }
}
function setupFree() {
  const side = ROOT.querySelector('.dt-side');
  side.addEventListener('change', e => { if (!S || !TK || !TK.free) return; const t = e.target; const R = S.ref;
    if (t.id === 'dtRefF') { loadRef(t.files[0]); t.value = ''; return; }
    if (t.id === 'dtFOpen') { if (t.files[0]) freeOpenFile(t.files[0]); t.value = ''; return; }
    if (t.id === 'dtRefPg') { refFromPdf(+t.value); return; }
    if (t.id === 'dtRefU' && R) { R.under = t.checked; }
    else if (t.id === 'dtRefS' && R) R.sc = Math.max(5, Math.min(1000, num(t.value) || 100));
    else if (t.id === 'dtRefX' && R) R.x = num(t.value) || 0; else if (t.id === 'dtRefY' && R) R.y = num(t.value) || 0;
    else if (t.id === 'dtFT') { S.tb = S.tb || {}; S.tb.title = t.value.trim().slice(0, 40); TK.p.th = S.tb.title || 'งานเขียนอิสระ'; }
    else if (t.id === 'dtFK') { S.kind = t.value; ST.kind = t.value; TK = buildTask('FREE', S.kind, S.off); }
    else return; save(); renderStatic(); renderAll(); });
  side.addEventListener('input', e => { const R = S && S.ref; if (e.target.id === 'dtRefO' && R) { R.op = +e.target.value; renderStatic(); } });
  side.addEventListener('click', e => { if (!S || !TK || !TK.free) return; const b = e.target.closest('[data-fact],[data-fsheet]'); if (!b) return; const k = b.dataset.fact;
    if (b.dataset.fsheet) { openSheet(true); return; }
    if (k === 'save') freeSaveFile(); else if (k === 'pdf') printDrawing(); else if (k === 'refdel') { S.ref = null; LS.del('dt-free-img'); save(); renderStatic(); renderAll(); openSheet(false); }
    else if (k === 'new') { if (U.newAsk && Date.now() - U.newAsk < 8000) { U.newAsk = 0; LS.del('dt-free-v1'); LS.del('dt-free-img'); startFree(null); } else { U.newAsk = Date.now(); warn(null, 'เริ่มแผ่นใหม่?', 'งานที่เขียนอยู่จะถูกล้าง (บันทึกเป็นไฟล์ก่อนถ้าต้องการเก็บ) กด "เริ่มแผ่นใหม่" อีกครั้งภายใน 8 วินาทีเพื่อยืนยัน', { free: true }); } } });
}

/* ---------------- AutoCAD-style ribbon + command line ---------------- */
const QI = k => (QUICK.find(x => x[0] === k) || [])[2] || '';
const RI = {
  circle: '<svg viewBox="0 0 30 24"><circle cx="15" cy="12" r="9.5" fill="none" stroke="#222" stroke-width="1.8"/><path d="M15 12l7-6" stroke="#0a7cc2" stroke-width="1.2"/><circle cx="15" cy="12" r="1.6" fill="#ff8a00"/></svg>',
  arc: '<svg viewBox="0 0 30 24"><path d="M4 20A13 13 0 0 1 26 12" fill="none" stroke="#222" stroke-width="1.9"/><circle cx="4" cy="20" r="1.7" fill="#ff8a00"/><circle cx="13" cy="7.6" r="1.7" fill="#ff8a00"/><circle cx="26" cy="12" r="1.7" fill="#ff8a00"/></svg>',
  size: '<svg viewBox="0 0 30 24"><circle cx="11" cy="12" r="7" fill="none" stroke="#222" stroke-width="1.6"/><path d="M18 5l8 0M22 1v8" stroke="#0a7cc2" stroke-width="1.6"/><text x="22" y="22" font-size="7" text-anchor="middle" fill="#0a7cc2" font-family="sans-serif">R</text></svg>',
  layers: '<svg viewBox="0 0 30 24"><path d="M15 3l11 5-11 5-11-5z" fill="#ffd54f" stroke="#7a5b00"/><path d="M4 12l11 5 11-5" fill="none" stroke="#0a7cc2" stroke-width="1.3"/><path d="M4 16l11 5 11-5" fill="none" stroke="#18a058" stroke-width="1.3"/></svg>',
  guide: '<svg viewBox="0 0 30 24"><path d="M5 4h9a3 3 0 0 1 1 2v15a3 3 0 0 0-3-2H5zM25 4h-9a3 3 0 0 0-1 2v15a3 3 0 0 1 3-2h7z" fill="#e8f0ff" stroke="#0d3b8e" stroke-width="1.2"/></svg>',
  rec: '<svg viewBox="0 0 30 24"><rect x="4" y="5" width="22" height="14" fill="none" stroke="#222" stroke-width="1.9"/><circle cx="4" cy="19" r="1.7" fill="#ff8a00"/><circle cx="26" cy="5" r="1.7" fill="#ff8a00"/></svg>',
  pol: '<svg viewBox="0 0 30 24"><path d="M15 2.5l9 5.2v10.6l-9 5.2-9-5.2V7.7z" fill="none" stroke="#222" stroke-width="1.8"/><circle cx="15" cy="13" r="1.5" fill="#ff8a00"/></svg>',
  move: '<svg viewBox="0 0 30 24"><path d="M15 2v20M5 12h20" stroke="#0a7cc2" stroke-width="1.6"/><path d="M12 5l3-3 3 3M12 19l3 3 3-3M8 9l-3 3 3 3M22 9l3 3-3 3" fill="none" stroke="#0a7cc2" stroke-width="1.6"/></svg>',
  copy: '<svg viewBox="0 0 30 24"><rect x="4" y="3" width="13" height="11" fill="none" stroke="#222" stroke-width="1.6"/><rect x="12" y="10" width="13" height="11" fill="#e8f3ff" stroke="#0a7cc2" stroke-width="1.6"/></svg>',
  mirror: '<svg viewBox="0 0 30 24"><path d="M15 1v22" stroke="#7b3fe4" stroke-width="1.2" stroke-dasharray="4 1.5 1 1.5"/><path d="M12 5L4 19h8z" fill="none" stroke="#222" stroke-width="1.6"/><path d="M18 5l8 14h-8z" fill="#e8f3ff" stroke="#0a7cc2" stroke-width="1.6"/></svg>',
  scl: '<svg viewBox="0 0 30 24"><rect x="3" y="12" width="9" height="9" fill="none" stroke="#222" stroke-width="1.6"/><rect x="3" y="3" width="18" height="18" fill="none" stroke="#0a7cc2" stroke-width="1.4" stroke-dasharray="3 1.5"/><path d="M12 12l12-10M19 2h5v5" fill="none" stroke="#555" stroke-width="1.4"/></svg>',
  array: '<svg viewBox="0 0 30 24"><g fill="none" stroke-width="1.5"><rect x="3" y="3" width="6" height="6" stroke="#222"/><rect x="12" y="3" width="6" height="6" stroke="#0a7cc2"/><rect x="21" y="3" width="6" height="6" stroke="#0a7cc2"/><rect x="3" y="14" width="6" height="6" stroke="#0a7cc2"/><rect x="12" y="14" width="6" height="6" stroke="#0a7cc2"/><rect x="21" y="14" width="6" height="6" stroke="#0a7cc2"/></g></svg>',
  brk: '<svg viewBox="0 0 30 24"><path d="M2 12h9M19 12h9" stroke="#222" stroke-width="2.2"/><path d="M11 12h8" stroke="#ff4d3d" stroke-width="1.2" stroke-dasharray="1.5 1.5"/><circle cx="11" cy="12" r="1.8" fill="#ff8a00"/><circle cx="19" cy="12" r="1.8" fill="#ff8a00"/></svg>',
  join: '<svg viewBox="0 0 30 24"><path d="M2 9h11M17 9h11" stroke="#222" stroke-width="2"/><path d="M2 17h26" stroke="#0a7cc2" stroke-width="2.2"/><path d="M15 10.5v4M13 13l2 2 2-2" fill="none" stroke="#555" stroke-width="1.2"/></svg>',
  dist: '<svg viewBox="0 0 30 24"><path d="M4 18L26 6" stroke="#0a7cc2" stroke-width="1.6"/><circle cx="4" cy="18" r="2" fill="#ff8a00"/><circle cx="26" cy="6" r="2" fill="#ff8a00"/><text x="9" y="9" font-size="7" fill="#222" font-family="sans-serif">mm</text></svg>',
  list: '<svg viewBox="0 0 30 24"><rect x="5" y="2" width="20" height="20" rx="2" fill="#fff" stroke="#0d3b8e" stroke-width="1.3"/><path d="M9 8h12M9 12h12M9 16h8" stroke="#555" stroke-width="1.4"/></svg>',
  idp: '<svg viewBox="0 0 30 24"><path d="M15 3v18M6 12h18" stroke="#999" stroke-width="1"/><circle cx="15" cy="12" r="2.4" fill="#ff8a00"/><text x="18" y="8" font-size="6.5" fill="#0d3b8e" font-family="sans-serif">x,y</text></svg>',
  div: '<svg viewBox="0 0 30 24"><path d="M3 14h24" stroke="#222" stroke-width="1.8"/><path d="M9 10v8M15 10v8M21 10v8" stroke="#ff4d3d" stroke-width="1.4"/></svg>',
  mea: '<svg viewBox="0 0 30 24"><path d="M3 14h24" stroke="#222" stroke-width="1.8"/><path d="M3 9v10M11 10v8M19 10v8M27 10v8" stroke="#0a7cc2" stroke-width="1.3"/><path d="M3 6h8" stroke="#555"/></svg>',
  undo: '<svg viewBox="0 0 30 24"><path d="M9 9h11a6 6 0 0 1 0 12h-8" fill="none" stroke="#0d3b8e" stroke-width="2"/><path d="M12 4L6 9l6 5" fill="none" stroke="#0d3b8e" stroke-width="2"/></svg>',
  redo: '<svg viewBox="0 0 30 24"><path d="M21 9H10a6 6 0 0 0 0 12h8" fill="none" stroke="#0d3b8e" stroke-width="2"/><path d="M18 4l6 5-6 5" fill="none" stroke="#0d3b8e" stroke-width="2"/></svg>',
  iso3d: '<svg viewBox="0 0 30 24"><path d="M15 3l10 5.8v11.5L15 26 5 20.3V8.8z" transform="scale(.9) translate(1.7 -1)" fill="#e8f3ff" stroke="#0d3b8e" stroke-width="1.5"/><path d="M15 13.5l9-5.2M15 13.5v10M15 13.5L6 8.3" stroke="#0d3b8e" stroke-width="1.3"/></svg>',
  ipT: '<svg viewBox="0 0 30 24"><path d="M15 4l11 6.3-11 6.4-11-6.4z" fill="#ffd54f" stroke="#7a5b00" stroke-width="1.2"/><path d="M4 10.3v7l11 6.4 11-6.4v-7" fill="none" stroke="#999"/></svg>',
  ipL: '<svg viewBox="0 0 30 24"><path d="M4 7l11 6.4V23L4 16.6z" fill="#81d4fa" stroke="#01579b" stroke-width="1.2"/><path d="M4 7l11-6 11 6-11 6.4M26 7v9.6L15 23" fill="none" stroke="#999"/></svg>',
  ipR: '<svg viewBox="0 0 30 24"><path d="M26 7L15 13.4V23l11-6.4z" fill="#a5d6a7" stroke="#1b5e20" stroke-width="1.2"/><path d="M26 7L15 1 4 7l11 6.4M4 7v9.6L15 23" fill="none" stroke="#999"/></svg>',
  isobox: '<svg viewBox="0 0 30 24"><path d="M15 2l11 6.3v10L15 22.7 4 18.3v-10z" fill="none" stroke="#222" stroke-width="1.6"/><path d="M4 8.3l11 6.4 11-6.4M15 14.7v8" fill="none" stroke="#222" stroke-width="1.6"/></svg>',
  bhatch: '<svg viewBox="0 0 30 24"><defs><clipPath id="rbhc"><rect x="4" y="4" width="22" height="16"/></clipPath></defs><g clip-path="url(#rbhc)" stroke="#0a7cc2" stroke-width="1"><path d="M-4 20L12 4M2 20L18 4M8 20L24 4M14 20L30 4M20 20L36 4"/></g><rect x="4" y="4" width="22" height="16" fill="none" stroke="#222" stroke-width="1.6"/></svg>',
  fill: '<svg viewBox="0 0 30 24"><rect x="4" y="4" width="22" height="16" fill="#90caf9" stroke="#222" stroke-width="1.6"/><path d="M20 2l5 5-7 7-5-5z" fill="#ffb74d" stroke="#6d4c41" stroke-width="1"/></svg>',
  propw: '<svg viewBox="0 0 30 24"><rect x="5" y="2" width="20" height="20" rx="2" fill="#fff" stroke="#0d3b8e" stroke-width="1.3"/><path d="M8 7h5M8 12h5M8 17h5" stroke="#555" stroke-width="1.4"/><rect x="15" y="5" width="7" height="4" fill="#e8f3ff" stroke="#0a7cc2"/><rect x="15" y="10" width="7" height="4" fill="#e8f3ff" stroke="#0a7cc2"/><rect x="15" y="15" width="7" height="4" fill="#e8f3ff" stroke="#0a7cc2"/></svg>',
  classic: '<svg viewBox="0 0 30 24"><rect x="3" y="3" width="7" height="18" rx="1.5" fill="#dfe8f7" stroke="#0d3b8e"/><rect x="12" y="3" width="15" height="18" rx="1.5" fill="#fff" stroke="#0d3b8e"/></svg>',
};
// [id, EN, TH, icon, size(b=big), alias, flags]
const RTABS = [['home', 'หน้าหลัก', 'Home'], ['annot', 'บอกขนาด/ข้อความ', 'Annotate'], ['inst', 'เครื่องมือเขียนแบบ', 'Instruments'], ['iso', '3 มิติ', '3D Isometric'], ['tools', 'วัด/อื่น ๆ', 'Tools']];
const RGTAB = { Draw: 'home', Modify: 'home', Layers: 'home', Properties: 'home', Annotation: 'annot', Instruments: 'inst', '3D Isometric': 'iso', Inquiry: 'tools', Utilities: 'tools' };
const RIB = () => [
  { g: 'Draw', th: 'เขียน', it: [['line', 'Line', 'เส้น', ICON.line, 'b', 'L'], ['circle', 'Circle', 'วงกลม', RI.circle, 'b', 'C', { dd: [['cr', 'Center, Radius', 'ศูนย์กลาง + รัศมี'], ['cd', 'Center, Diameter', 'ศูนย์กลาง + Ø'], ['2p', '2-Point', '2 จุด'], ['3p', '3-Point', '3 จุด']] }], ['arc', 'Arc', 'ส่วนโค้ง', RI.arc, 'b', 'A', { dd: [['a3', '3-Point', 'ผ่าน 3 จุด'], ['cse', 'Center, Start, End', 'ศูนย์กลาง เริ่ม จบ'], ['cra', 'Center, Radius, Angle', 'ศูนย์กลาง รัศมี มุม']] }], ['rec', 'Rectangle', 'สี่เหลี่ยม', RI.rec, 's', 'REC'], ['pol', 'Polygon', 'หลายเหลี่ยม', RI.pol, 's', 'POL'], ['ell', 'Ellipse', 'วงรี', ICON.ell, 's', 'EL'], ['xline', 'Xline', 'เส้นฉาย', ICON.proj, 's', 'XL'], ['conn', '2 Points', 'ต่อ 2 จุด', ICON.conn, 's', ''], ['hatch', 'Hatch', 'ลายตัด', ICON.hatch, 's', 'H', { asm: 1 }], ['bhatch', 'Hatch', 'ลายวัสดุ', RI.bhatch, 's', 'H'], ['fill', 'Fill', 'ลงสี', RI.fill, 's', 'FILL']] },
  { g: 'Modify', th: 'แก้ไข', it: [['sel', 'Select', 'เลือก', ICON.sel, 's', 'SEL'], ['erase', 'Erase', 'ลบ', ICON.erase, 's', 'E'], ['move', 'Move', 'ย้าย', RI.move, 's', 'M'], ['copy', 'Copy', 'คัดลอก', RI.copy, 's', 'CO'], ['mirror', 'Mirror', 'สะท้อน', RI.mirror, 's', 'MI'], ['scl', 'Scale', 'ย่อ/ขยาย', RI.scl, 's', 'SC'], ['array', 'Array', 'ทำซ้ำเป็นชุด', RI.array, 's', 'AR', { dd: [['R', 'Rectangular', 'แถว-คอลัมน์'], ['P', 'Polar', 'รอบจุดศูนย์กลาง']] }], ['brk', 'Break', 'ตัดแยก', RI.brk, 's', 'BR'], ['join', 'Join', 'รวมเส้น', RI.join, 's', 'J'], ['trim', 'Trim', 'ตัดเส้นเกิน', QI('trim'), 's', 'TR'], ['extend', 'Extend', 'ยืด/หด', QI('extend'), 's', 'EX'], ['offset', 'Offset', 'เส้นขนาน', QI('offset'), 's', 'O'], ['rotate', 'Rotate', 'หมุน', QI('rotate'), 's', 'RO'], ['fillet', 'Fillet', 'มุมมน', ICON.fil, 's', 'F'], ['chamfer', 'Chamfer', 'ตัดมุม', QI('chamfer'), 's', 'CHA'], ['size', 'Edit size', 'แก้ขนาด', RI.size, 's', '']] },
  { g: 'Annotation', th: 'บอกขนาด/ข้อความ', it: [['dim', 'Dimension', 'บอกขนาด', ICON.dim, 'b', 'DIM', { dd: [['A', 'Linear / Aligned', 'เส้นตรง (แตะ 2 จุด)'], ['H', 'Horizontal', 'แนวนอน ↔'], ['V', 'Vertical', 'แนวตั้ง ↕'], ['D', 'Radius / Diameter', 'รัศมี / Ø'], ['G', 'Angular', 'มุม ∠'], ['LA', 'Arc length', 'ความยาวโค้ง ⌒']] }], ['text', 'Text', 'ตัวหนังสือ', ICON.text, 'b', 'T'], ['ldr', 'Leader', 'เส้นชี้', ICON.ldr, 's', 'LE'], ['bal', 'Balloon', 'บอลลูน', ICON.bal, 's', '', { asm: 1 }], ['plist', 'Parts list', 'ตารางชิ้นส่วน', ICON.plist, 's', '', { asm: 1 }], ['lib', 'Std. parts', 'ชิ้นส่วนสำเร็จรูป', ICON.lib, 's', '', { asm: 1 }]] },
  { g: 'Layers', th: 'เลเยอร์', it: [['layers', 'Layer Properties', 'เลเยอร์', RI.layers, 'b', 'LA'], ['curlay', '', '', '', 'w']] },
  { g: 'Properties', th: 'คุณสมบัติเส้น', it: [['propw', 'Properties', 'คุณสมบัติ', RI.propw, 'b', 'Ctrl+1'], ['match', 'Match Properties', 'แปรงสี', ICON.match, 'b', 'MA'], ['props', '', '', '', 'w']] },
  { g: 'Instruments', th: 'เครื่องมือเขียนแบบ', it: [['tsq', 'T-square', 'ไม้ที', ICON.tsq, 's', ''], ['sq45', '45° square', 'ฉาก 45°', ICON.sq45, 's', ''], ['sq30', '30/60° square', 'ฉาก 30°/60°', ICON.sq30, 's', ''], ['comp', 'Compass', 'วงเวียน', ICON.comp, 's', ''], ['scale', 'Scale', 'บรรทัดสเกล', ICON.scale, 's', 'DI'], ['prot', 'Protractor', 'โปรแทรกเตอร์', ICON.prot, 's', ''], ['shield', 'Shield', 'แผ่นกันลบ', ICON.shield, 's', ''], ['qline', 'Quick lines', 'เส้นด้วยไม้ที/ฉาก', QI('h'), 's', '', { tut: 1, dd: QUICK.filter(x => /^(h|v|d\d+)$/.test(x[0])).map(x => [x[0], x[1], '']) }]] },
  { g: '3D Isometric', th: 'เขียนภาพ 3 มิติ (ไอโซเมตริก)', it: [['iso3d', 'Isodraft', 'เปิด/ปิด 3D', RI.iso3d, 'b', 'F5'], ['ipT', 'Top plane', 'ระนาบบน', RI.ipT, 's', ''], ['ipL', 'Left plane', 'ระนาบซ้าย', RI.ipL, 's', ''], ['ipR', 'Right plane', 'ระนาบขวา', RI.ipR, 's', ''], ['isobox', 'Box', 'กล่องไอโซ', RI.isobox, 'b', 'BOX'], ['isoc', 'Isocircle', 'วงกลมไอโซ', ICON.ell, 'b', 'C'], ['line', 'Line', 'เส้นตามแกน', ICON.line, 's', 'L'], ['xline', 'Xline', 'เส้นฉาย', ICON.proj, 's', 'XL']] },
  { g: 'Inquiry', th: 'วัด/ตรวจสอบ', it: [['dist', 'Distance', 'วัดระยะ', RI.dist, 's', 'DI'], ['list', 'List', 'ข้อมูลวัตถุ', RI.list, 's', 'LI'], ['idp', 'ID Point', 'พิกัดจุด', RI.idp, 's', 'ID'], ['div', 'Divide', 'แบ่งเท่า ๆ กัน', RI.div, 's', 'DIV'], ['mea', 'Measure', 'แบ่งตามระยะ', RI.mea, 's', 'ME']] },
  { g: 'Utilities', th: 'อื่น ๆ', it: [['undo', 'Undo', 'ย้อนกลับ', RI.undo, 's', 'U / Ctrl+Z'], ['redo', 'Redo', 'ทำซ้ำ', RI.redo, 's', 'Ctrl+Y'], ['guide', 'Guide', 'คู่มือ', RI.guide, 's', ''], ['free', 'Free draw', 'เขียนอิสระ', ICON.line, 's', ''], ['classic', 'Classic UI', 'หน้าจอแบบเดิม', RI.classic, 's', '']] },
];
function rbBtn([id, en, th, ic, sz, al, o]) {
  o = o || {}; const tt = `${th} (${en})${al ? ' · คำสั่ง ' + al : ''}`;
  return `<span class="rbi ${sz === 'b' ? 'big' : 'sm'}${o.dd ? ' hasdd' : ''}" data-rbw="${id}"${o.asm ? ' data-asm="1"' : ''}${o.tut ? ' data-tut="1"' : ''}><button data-rb="${id}" aria-pressed="false" title="${esc(tt)}">${ic}<span><b>${en}</b><small>${th}</small></span></button>${o.dd ? `<button class="dd" data-rbdd="${id}" aria-label="ตัวเลือก ${esc(th)}" title="ตัวเลือก">▾</button><div class="ddm" hidden>${o.dd.map(([k, a, b]) => `<button data-rb="${id}" data-sub="${k}">${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</button>`).join('')}</div>` : ''}</span>`;
}
function buildRibbon() {
  const R = ROOT.querySelector('.dt-ribbon'); if (!R) return;
  U.rtab = U.rtab || LS.get('dt-rtab', 'home'); const qa = `<span class="qa" title="แถบด่วน (Quick access)"><button data-rb="undo" title="ย้อนกลับ (Undo) Ctrl+Z">${RI.undo}</button><button data-rb="redo" title="ทำซ้ำ (Redo) Ctrl+Y">${RI.redo}</button><button data-rb="guide" title="คู่มือ">${RI.guide}</button></span>`;
  R.innerHTML = `<div class="rtabs">${qa}${RTABS.map(([k, th, en]) => `<button data-rtab="${k}" aria-pressed="${U.rtab === k}">${th}<small>${en}</small></button>`).join('')}</div><div class="rgw"><div class="rgs">` + RIB().map(G => `<div class="rg${RGTAB[G.g] === U.rtab ? ' on' : ''}" data-g="${G.g}"><div class="rb">${G.it.map(x => x[4] === 'w' ? (x[0] === 'curlay' ? '<div class="rbw"><label>เลเยอร์ปัจจุบัน<select data-rbs="lay"></select></label><label><input type="checkbox" data-rbs="colors"> แสดงสีตามเลเยอร์</label></div>' : `<div class="rbw"><div class="pens">ดินสอ ${['2H', 'H', 'HB'].map(p => `<button data-rbpen="${p}" aria-pressed="false" title="${PEN[p]}">${p}</button>`).join('')}</div><label>ชนิดเส้น<select data-rbs="lt">${['cons', 'vis', 'hid', 'cen', 'thin'].map(t => `<option value="${t}">${LT[t].th}</option>`).join('')}</select></label></div>`) : rbBtn(x)).join('')}</div><div class="rgt">${G.g} · ${G.th}</div></div>`).join('') + '</div><button class="rsc l" data-rsc="-1" title="เลื่อนดูเครื่องมือทางซ้าย" hidden>‹</button><button class="rsc r" data-rsc="1" title="เลื่อนดูเครื่องมือทางขวา" hidden>›</button></div>';
  { const G = R.querySelector('.rgs'); U.rscUpd = () => { const l = R.querySelector('.rsc.l'), r = R.querySelector('.rsc.r'); if (!l) return; const over = G.scrollWidth > G.clientWidth + 2; l.hidden = !over || G.scrollLeft < 4; r.hidden = !over || G.scrollLeft + G.clientWidth > G.scrollWidth - 4; };
    G.addEventListener('scroll', U.rscUpd, { passive: true }); G.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && G.scrollWidth > G.clientWidth + 2) { G.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    if (!U.rscRO && window.ResizeObserver) { U.rscRO = new ResizeObserver(() => U.rscUpd && U.rscUpd()); } if (U.rscRO) { U.rscRO.disconnect(); U.rscRO.observe(G); } setTimeout(U.rscUpd, 0); }
  R.onclick = e => {
    const dd = e.target.closest('[data-rbdd]'); if (dd) { const m = dd.parentNode.querySelector('.ddm'); const was = m.hidden; R.querySelectorAll('.ddm').forEach(x => x.hidden = true); m.hidden = !was; if (was) { const r = dd.parentNode.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 200) + 'px'; m.style.top = r.bottom + 'px'; } return; }
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.rsc) { const G = R.querySelector('.rgs'); G.scrollBy({ left: +b.dataset.rsc * G.clientWidth * .7, behavior: 'smooth' }); return; } R.querySelectorAll('.ddm').forEach(x => x.hidden = true);
    if (b.dataset.rtab) { setTimeout(() => { const G = R.querySelector('.rgs'); G.scrollLeft = 0; U.rscUpd && U.rscUpd(); }, 0); U.rtab = b.dataset.rtab; LS.set('dt-rtab', U.rtab); R.querySelectorAll('[data-rtab]').forEach(x => x.setAttribute('aria-pressed', x.dataset.rtab === U.rtab)); R.querySelectorAll('.rg').forEach(g => g.classList.toggle('on', RGTAB[g.dataset.g] === U.rtab)); return; }
    if (b.dataset.rbpen) { if (!S || S.finished) return; S.pencil = b.dataset.rbpen; save(); renderAll(); return; }
    if (b.dataset.rb) rbDo(b.dataset.rb, b.dataset.sub);
  };
  R.onchange = e => { const t = e.target; if (!S || S.finished) return; if (t.dataset.rbs === 'lt') { if (selObj() && (S.tool === 'sel' || !S.tool)) { changeType(selObj(), t.value); return; } setLt(t.value); save(); renderAll(); } else if (t.dataset.rbs === 'lay') { ensureLayers(); S.curLayer = t.value; save(); renderAll(); } else if (t.dataset.rbs === 'colors') { U.colors = t.checked; LS.set('dt-colors', U.colors ? 1 : 0); renderAll(); } };
  document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('.dt-ribbon .rbi')) ROOT.querySelectorAll('.dt-ribbon .ddm').forEach(x => x.hidden = true); });
}
const RBTOOL = { line: 'line', circle: 'comp', arc: 'comp', ell: 'ell', xline: 'proj', conn: 'conn', hatch: 'hatch', erase: 'erase', fillet: 'fil', chamfer: 'fil', dim: 'dim', text: 'text', ldr: 'ldr', bal: 'bal', lib: 'lib', match: 'match', tsq: 'tsq', sq45: 'sq45', sq30: 'sq30', comp: 'comp', scale: 'scale', prot: 'prot' };
function rbActive(id) {
  if (!S) return false; const t = S.tool;
  if (CCI[id]) return t === 'cc' && !!U.cc && U.cc.c === CCI[id]; if (id === 'iso3d') return isoOn(); if (id === 'propw') return !!U.propOn; if (/^ip[TLR]$/.test(id)) return isoOn() && (aid().ipl || 'T') === id[2]; if (id === 'isoc') return t === 'ell' && isoOn(); if (id === 'rotate' && t === 'cc') return !!U.cc && U.cc.c === 'ROTATE';
  if (id === 'circle') return t === 'comp' && U.comp && ['cr', 'cd', '2p', '3p', undefined].includes(U.comp.mode) && U.comp.full !== false && U.rbLast === 'circle';
  if (id === 'arc') return t === 'comp' && U.rbLast === 'arc'; if (id === 'comp') return t === 'comp' && !['circle', 'arc'].includes(U.rbLast);
  if (id === 'erase') return t === 'erase' && U.eraseMode !== 'trim'; if (id === 'trim') return t === 'erase' && U.eraseMode === 'trim';
  if (id === 'fillet') return t === 'fil' && U.fil && U.fil.mode === 'f'; if (id === 'chamfer') return t === 'fil' && U.fil && U.fil.mode === 'c';
  if (['offset', 'rotate', 'extend', 'size'].includes(id)) return t === 'sel' && U.selOp === { offset: 'off', rotate: 'rot', extend: 'ext', size: 'size' }[id];
  if (id === 'sel') return t === 'sel' && !U.selOp; if (id === 'shield') return !!S.shield; if (id === 'layers') { const m = ROOT.querySelector('#dtLay'); return !!(m && !m.hidden); }
  if (id === 'qline') return ['tsq', 'sq45', 'sq30'].includes(t) && !!U.q && /^(h|v|d\d+)$/.test(U.q);
  return RBTOOL[id] === t && !(id === 'tsq' && U.q && /^(h|v|d\d+)$/.test(U.q));
}
function updateRibbon() {
  const R = ROOT.querySelector('.dt-ribbon'); if (!R || !S || U.ui !== 'cad') return;
  R.querySelectorAll('.rbi').forEach(w => { w.hidden = (w.dataset.asm && !TK.asm) || (w.dataset.tut && !easy()) || (S.kind === 'iso' && ['hatch'].includes(w.dataset.rbw)); const b = w.querySelector('[data-rb]'); if (b) b.setAttribute('aria-pressed', rbActive(w.dataset.rbw)); });
  R.querySelectorAll('[data-rbpen]').forEach(b => b.setAttribute('aria-pressed', S.pencil === b.dataset.rbpen));
  const lt = R.querySelector('[data-rbs=lt]'); if (lt && document.activeElement !== lt) { lt.value = S.lt || 'vis'; lt.querySelector('[value=thin]').hidden = !TK.asm; }
  const ly = R.querySelector('[data-rbs=lay]'); if (ly && document.activeElement !== ly) { ensureLayers(); ly.innerHTML = `<option value="auto">อัตโนมัติตามชนิดเส้น</option>` + S.layers.map(L => `<option value="${esc(L.id)}">${esc(L.name)}</option>`).join(''); ly.value = S.curLayer || 'auto'; }
  const co = R.querySelector('[data-rbs=colors]'); if (co) co.checked = !!U.colors;
}
function setUI(u) { U.ui = u; LS.set('dt-ui', u); ROOT.classList.toggle('cad', u === 'cad'); if (S) { renderAll(); setTimeout(() => { fitPaper(); renderAll(); }, 30); } info(u === 'cad' ? 'หน้าจอแบบ AutoCAD' : 'หน้าจอแบบเดิม', u === 'cad' ? 'คำสั่งอยู่ในริบบอนด้านบน (Draw, Modify, Annotation ...) พิมพ์คำสั่งได้ที่บรรทัดคำสั่งด้านล่าง กลับไปแบบเดิมได้ที่ "หน้าจอแบบเดิม" ในกลุ่มอื่น ๆ' : 'เครื่องมืออยู่แถบซ้าย กลับไปแบบ AutoCAD ได้ที่ปุ่มบนสุดของแถบซ้าย'); }
function rbDo(id, sub) {
  if (id === 'guide') { openGuide(); return; } if (id === 'free') { const fs = LS.get('dt-free-v1', null); if (fs) ST.kind = fs.kind; startFree(fs && !fs.finished ? fs : null); return; } if (id === 'classic') { setUI('classic'); return; } if (id === 'layers') { toggleLayers(); updateRibbon(); return; }
  if (!S || S.finished) return; if (id === 'undo' || id === 'redo') { histGo(id === 'undo' ? -1 : 1); return; } U.lastRb = [id, sub]; U.rbLast = id; U.start = null;
  if (id === 'ipcycle') { if (!aid().iso) setIso(true); else isoPlane(); return; }
  if (CCI[id]) { ccStart(CCI[id], id === 'array' ? sub : undefined); return; }
  if (id === 'erase' && ssObjs().length) { eraseSS(); return; } if (id === 'rotate') { ccStart('ROTATE'); return; }
  if (id === 'plist') { openPL(); return; }
  if (id === 'qline') { quick(sub || 'h'); cmdEcho(''); return; }
  if (id === 'hatch' && !TK.asm) { ccStart('HATCH'); return; } if (id === 'propw') { propToggle(); return; }
  if (id === 'circle' && isoOn() && !sub) { selectTool('ell'); Object.assign(U.ell, { mode: 'iso', plane: aid().ipl || 'T' }); if (!S.lt) { S.lt = 'vis'; S.pencil = CFG.pencil.vis; } save(); renderAll(); cmdEcho('CIRCLE → ELLIPSE Isocircle (' + ISOPL[aid().ipl || 'T'][0] + ')', 'แตะจุดศูนย์กลาง แล้วพิมพ์รัศมี'); return; }
  if (id === 'iso3d') { setIso(!aid().iso); return; } if (id === 'ipT' || id === 'ipL' || id === 'ipR') { if (!aid().iso) setIso(true, id.slice(2)); else isoPlane(id.slice(2)); return; } if (id === 'isoc') { if (!aid().iso) setIso(true); rbDo('circle'); return; }
  if (id === 'circle' || id === 'arc' || id === 'comp') { selectTool('comp'); const C = U.comp; C.pts = []; if (id === 'circle') { C.mode = sub || (['cr', 'cd', '2p', '3p'].includes(C.mode) ? C.mode : 'cr'); C.full = true; C.a0 = '0'; C.a1 = '360'; } else if (id === 'arc') { const m = sub || (U.arcSub || 'a3'); U.arcSub = m; if (m === 'cra') { C.mode = 'cr'; C.full = false; if (C.a1 === '360') { C.a0 = '0'; C.a1 = '90'; } } else C.mode = m; } if (!S.lt) { S.lt = 'vis'; S.pencil = CFG.pencil.vis; } }
  else if (id === 'size') { selectTool('sel'); U.selOp = 'size'; if (!selObj()) { U.sel = null; info('แก้ขนาด: แตะวงกลม ส่วนโค้ง เส้น หรือวงรี', 'แล้วพิมพ์ค่าใหม่ (R, Ø, ความยาว)'); } }
  else if (id === 'xline') quick('proj');
  else if (id === 'dim') { quick('dim'); if (sub && !(S.kind === 'iso' && sub !== 'A')) { U.dimG = { l: [] }; U.dimKind = sub; U.dimBase = null; U.dimAuto = null; U.dimFlip = null; U.dimAx = null; U.dimPts = []; U.chainOff = null; U.dimArc = null; U.dimSide = sub === 'V' ? -1 : 1; } }
  else if (['tsq', 'sq45', 'sq30', 'scale', 'prot', 'shield'].includes(id)) { U.q = null; selectTool(id); }
  else quick(id);
  save(); renderAll(); cmdEcho(`${(RIB().flatMap(G => G.it).find(x => x[0] === id) || [])[1] || id}${sub ? ' (' + sub + ')' : ''}`.toUpperCase(), cmdPrompt());
}
const CMDS = { L: 'line', LINE: 'line', PL: 'line', PLINE: 'line', C: 'circle', CIRCLE: 'circle', A: 'arc', ARC: 'arc', EL: 'ell', ELLIPSE: 'ell', XL: 'xline', XLINE: 'xline', H: 'hatch', HATCH: 'hatch', E: 'erase', ERASE: 'erase', TR: 'trim', TRIM: 'trim', EX: 'extend', EXTEND: 'extend', O: 'offset', OFFSET: 'offset', RO: 'rotate', ROTATE: 'rotate', F: 'fillet', FILLET: 'fillet', CHA: 'chamfer', CHAMFER: 'chamfer', MA: 'match', MATCHPROP: 'match', DIM: 'dim', DLI: ['dim', 'A'], DIMLINEAR: ['dim', 'A'], DAL: ['dim', 'A'], DIMALIGNED: ['dim', 'A'], DAN: ['dim', 'G'], DIMANGULAR: ['dim', 'G'], DRA: ['dim', 'D'], DIMRADIUS: ['dim', 'D'], DDI: ['dim', 'D'], DIMDIAMETER: ['dim', 'D'], DAR: ['dim', 'LA'], DIMARC: ['dim', 'LA'], LE: 'ldr', LEADER: 'ldr', MLD: 'ldr', MLEADER: 'ldr', T: 'text', TEXT: 'text', DT: 'text', MT: 'text', MTEXT: 'text', LA: 'layers', LAYER: 'layers', SEL: 'sel', SELECT: 'sel', DI: 'dist', DIST: 'dist', BAL: 'bal', REC: 'rec', RECTANG: 'rec', RECTANGLE: 'rec', POL: 'pol', POLYGON: 'pol', M: 'move', MOVE: 'move', CO: 'copy', CP: 'copy', COPY: 'copy', MI: 'mirror', MIRROR: 'mirror', SC: 'scl', SCALE: 'scl', AR: 'array', ARRAY: 'array', ARRAYRECT: ['array', 'R'], ARRAYPOLAR: ['array', 'P'], BR: 'brk', BREAK: 'brk', J: 'join', JOIN: 'join', LI: 'list', LIST: 'list', ID: 'idp', DIV: 'div', DIVIDE: 'div', ME: 'mea', MEASURE: 'mea', REDO: 'redo', MREDO: 'redo', BOX: 'isobox', ISOBOX: 'isobox', ISODRAFT: 'iso3d', ISO: 'iso3d', ISOPLANE: 'ipcycle', BH: 'hatch', BHATCH: 'hatch', FILL: 'fill', SOLIDFILL: 'fill', GD: 'fill', GRADIENT: 'fill', PR: 'propw', PROPS: 'propw', PROPERTIES: 'propw', CH: 'propw' };
const CMDTOG = { GRID: 'grid', SNAP: 'snap', SN: 'snap', ORTHO: 'ortho', POLAR: 'polar', OSNAP: 'osnap', OTRACK: 'otrack', HINT: 'hint' };
function cmdPrompt() {
  if (!S) return ''; const t = S.tool;
  if (t === 'cc') return ccPrompt();
  if (t === 'line') return U.ln && U.ln.p ? 'ระบุจุดถัดไป หรือพิมพ์ความยาว / @dx,dy / @L<มุม [C ปิดรูป / U ย้อน / Enter จบ]' : 'ระบุจุดแรก: แตะ หรือพิมพ์ X,Y นับจากจุด S เช่น 20,15 (Specify first point)';
  if (t === 'comp') return ({ cr: 'แตะจุดศูนย์กลาง แล้วพิมพ์รัศมี', cd: 'แตะจุดศูนย์กลาง แล้วพิมพ์เส้นผ่านศูนย์กลาง', '2p': 'แตะ 2 จุดปลายเส้นผ่านศูนย์กลาง', '3p': 'แตะ 3 จุดบนวงกลม', a3: 'แตะจุดเริ่ม จุดผ่าน จุดจบ', cse: 'แตะศูนย์กลาง จุดเริ่ม จุดจบ' })[U.comp && U.comp.mode] || 'แตะจุดศูนย์กลาง';
  if (t === 'erase') return U.eraseMode === 'trim' ? 'แตะส่วนที่จะตัดออก หรือลากเส้นผ่านหลายส่วน = Power Trim (Select object to trim or drag a fence)' : 'แตะเส้นที่จะลบ (Select objects)';
  if (t === 'fil') return 'แตะเส้นที่ 1 แล้วเส้นที่ 2 (Select first object)'; if (t === 'dim') return 'แตะจุดที่ 1 และจุดที่ 2 (Specify extension line origins)';
  if (t === 'sel') return U.selOp ? 'แตะวัตถุที่จะแก้ไข (Select object)' : 'แตะวัตถุ (Select objects)'; if (t === 'text') return 'แตะตำแหน่งข้อความ'; if (t === 'ldr') return 'แตะจุดหัวลูกศร แล้วจุดวางข้อความ';
  return '';
}
function cmdEcho(a, b) { const H = U.hist || (U.hist = []); if (a) H.push(a); if (b) H.push(b); while (H.length > 40) H.shift(); const el = ROOT.querySelector('.dt-cmd .hist'); if (el) el.innerHTML = H.slice(-3).map(x => `<div>${esc(x)}</div>`).join(''); }
function cmdRun(raw) {
  const v = String(raw || '').trim(); const V = v.toUpperCase();
  if (S && U.cc && S.tool === 'cc' && !CMDTOG[V] && ccInput(v)) return;
  if (!v) { if (S && S.tool === 'line' && U.ln && U.ln.p) { lnEnd(); cmdEcho('Command: (Enter) จบคำสั่ง'); return; } if (S && S.tool && S.tool !== 'sel') { enterEnd(); return; } if (U.lastRb) { cmdEcho('Command: (Enter) ซ้ำคำสั่ง'); ccRepeat(); return; } if (U.lastCmd) { cmdRun(U.lastCmd); return; } return; }
  if (CMDTOG[V]) { aidToggle(CMDTOG[V]); cmdEcho('Command: ' + V); return; }
  if (V === 'OS' || V === 'DS' || V === 'DSETTINGS') { U.aidSet = true; renderAidBar(); cmdEcho('Command: ' + V); return; }
  if (V === 'U' || V === 'UNDO') { if (S && S.tool === 'line' && U.ln && U.ln.p) { lnUndo(); cmdEcho('Command: U'); } else histGo(-1); return; }
  if (V === 'C' && S && S.tool === 'line' && U.ln && U.ln.p) { lnClose(); cmdEcho('Command: C (Close)'); return; }
  const c = CMDS[V];
  if (c) { U.lastCmd = V; cmdEcho('Command: ' + V); const [id, sub] = Array.isArray(c) ? c : [c]; rbDo(id, sub); return; }
  if (S && S.tool === 'line' && U.ln && (U.ln.p || /[,<]/.test(v))) { lnEnter(v); cmdEcho('» ' + v, cmdPrompt()); return; }
  const cx = ROOT.querySelector('.dt-ctx'); const inp = cx && [...cx.querySelectorAll('input[type=text]')].find(i => !i.disabled && i.offsetParent); const go = cx && cx.querySelector('.b.go');
  if (inp && go && /^[-+0-9.(@]/.test(v)) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); go.click(); cmdEcho('» ' + v); return; }
  cmdEcho('Command: ' + V, `ไม่รู้จักคำสั่ง "${V}" ลองพิมพ์ L, REC, POL, C, A, EL, M, CO, MI, RO, SC, AR, TR, EX, O, F, CHA, BR, J, E, DIM, DAN, DRA, LE, T, DI, LI, U, REDO, MA, LA, GRID, ORTHO, POLAR, OSNAP`);
}
function setupCmd() {
  const i = ROOT.querySelector('#dtCmd'); if (!i) return; cmdEcho('Command:', 'พิมพ์คำสั่งแบบ AutoCAD ได้ เช่น L = เส้น, C = วงกลม, TR = ตัดเส้น แล้วกด Enter');
  i.addEventListener('keydown', e => { if (e.key === 'Enter' || (e.key === ' ' && /^[A-Za-z]+$/.test(i.value))) { e.preventDefault(); const v = i.value; i.value = ''; cmdRun(v); } else if (e.key === 'Escape') { i.value = ''; if (S && U.cc) ccCancel(); if (S && U.ln && U.ln.p) lnEnd(); U.trk = []; cmdEcho('*Cancel*'); i.blur(); } });
  document.addEventListener('keydown', e => { if (U.ui !== 'cad' || !S || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || !/[A-Za-z]/.test(e.key)) return; const t = e.target; if (t && (t.matches('input,textarea,select') || t.isContentEditable)) return; if (ROOT.querySelector('.dt-modal:not([hidden])')) return; i.focus(); });
}


/* ---------------- CAD commands (v24): REC POL MOVE COPY MIRROR SCALE ROTATE ARRAY BREAK JOIN DIST LIST ID DIVIDE MEASURE, selection set, undo/redo ---------------- */
const CCN = { HATCH: ['ลายวัสดุ', 'HATCH'], FILL: ['ลงสี', 'FILL'], BOX: ['กล่องไอโซเมตริก', 'ISOBOX'], REC: ['สี่เหลี่ยม', 'RECTANG'], POL: ['รูปหลายเหลี่ยม', 'POLYGON'], MOVE: ['ย้าย', 'MOVE'], COPY: ['คัดลอก', 'COPY'], MIRROR: ['สะท้อนกลับด้าน', 'MIRROR'], SCALE: ['ย่อ/ขยาย', 'SCALE'], ROTATE: ['หมุน', 'ROTATE'], ARRAY: ['ทำซ้ำเป็นชุด', 'ARRAY'], BREAK: ['ตัดแยกเส้น', 'BREAK'], JOIN: ['รวมเส้น', 'JOIN'], DIST: ['วัดระยะ', 'DIST'], LIST: ['ดูข้อมูลวัตถุ', 'LIST'], ID: ['ดูพิกัดจุด', 'ID'], DIV: ['แบ่งเท่า ๆ กัน', 'DIVIDE'], MEA: ['แบ่งตามระยะ', 'MEASURE'] };
const CCI = { bhatch: 'HATCH', fill: 'FILL', isobox: 'BOX', rec: 'REC', pol: 'POL', move: 'MOVE', copy: 'COPY', mirror: 'MIRROR', scl: 'SCALE', rot2: 'ROTATE', array: 'ARRAY', brk: 'BREAK', join: 'JOIN', dist: 'DIST', list: 'LIST', idp: 'ID', div: 'DIV', mea: 'MEA' };
const CC_SEL = ['MOVE', 'COPY', 'MIRROR', 'SCALE', 'ROTATE', 'ARRAY', 'JOIN'];
const ccId = k => k + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const f3 = v => String(Math.round(v * 100) / 100);
function allObjs() { return [...S.lines, ...S.arcs, ...(S.ells || []), ...(S.texts || [])]; }
function ssObjs() { const ids = new Set(U.ss || []); return ids.size ? allObjs().filter(o => ids.has(o.id) && !o.del && layEd(o)) : []; }
function ssAdd(o, rem) { const s = U.ss || (U.ss = []); const i = s.indexOf(o.id); if (rem) { if (i >= 0) s.splice(i, 1); } else if (i < 0) s.push(o.id); }
function objPts(o) {
  if (o.a) return [o.a, o.b];
  if (o.txt != null) { const b = textBox(o); return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]; }
  if (o.rx != null) { const t0 = eT0(o), t1 = eT1(o), n = Math.max(8, Math.ceil((t1 - t0) / 10)); const P = []; for (let i = 0; i <= n; i++) P.push(ellPt(o, t0 + (t1 - t0) * i / n)); return P; }
  const n = Math.max(4, Math.ceil((o.a1 - o.a0) / 10)); const P = []; for (let i = 0; i <= n; i++) P.push(arcPt(o, o.a0 + (o.a1 - o.a0) * i / n)); return P;
}
function winSel(a, b, rem) {
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); const cross = b[0] < a[0];
  const ins = q => q[0] >= x0 - 1e-6 && q[0] <= x1 + 1e-6 && q[1] >= y0 - 1e-6 && q[1] <= y1 + 1e-6; const E = [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]; let n = 0;
  for (const o of allObjs()) { if (o.del || !layEd(o)) continue; const P = objPts(o); const hit = cross ? P.some(ins) || P.some((q, i) => i && E.some(([c, d]) => segInter(P[i - 1], q, c, d))) : P.every(ins); if (hit) { ssAdd(o, rem); n++; } }
  return n;
}
/* undo / redo (drawing content only; penalties already given stay) */
const HK = ['fills', 'lines', 'arcs', 'ells', 'marks', 'dims', 'texts', 'guides', 'hatch', 'bal', 'plist', 'libs', 'order'];
function histSnap() { const o = {}; for (const k of HK) o[k] = S[k]; return JSON.stringify(o); }
function histInit() { if (!S || S.demo || U.hS === S) return; U.hS = S; U.hs = [histSnap()]; U.hi = 0; }
function histPush() { if (!S || S.demo) return; histInit(); const s = histSnap(); if (s === U.hs[U.hi]) return; U.hs.length = U.hi + 1; U.hs.push(s); if (U.hs.length > 100) U.hs.shift(); U.hi = U.hs.length - 1; }
function histGo(d) {
  if (!S || S.finished) return; histInit(); const i = U.hi + d;
  if (i < 0 || i >= U.hs.length) { info(d < 0 ? 'ย้อนกลับไม่ได้แล้ว (Nothing to undo)' : 'ไม่มีขั้นตอนให้ทำซ้ำ (Nothing to redo)', ''); return; }
  U.hi = i; const o = JSON.parse(U.hs[i]); for (const k of HK) if (o[k]) S[k] = o[k];
  U.sel = null; U.ss = []; if (U.ln) U.ln.p = null; if (U.cc) U.cc.pts = []; XV = -1; tagLayers(); S.n++; save(); renderAll(); renderLayers();
  cmdEcho(d < 0 ? 'Command: UNDO (Ctrl+Z)' : 'Command: REDO (Ctrl+Y)'); toast('info', d < 0 ? '↶ ย้อนกลับ (Undo)' : '↷ ทำซ้ำ (Redo)', `ขั้นที่ ${U.hi} จาก ${U.hs.length - 1} · คะแนนที่ถูกหักแล้วจะไม่คืน`);
}
function batch(fn) { U.batch = 1; let r; try { r = fn(); } finally { U.batch = 0; } bump(); return r; }
/* geometric transforms */
const XF = {
  mv: d => ({ f: p => add(p, d), s: 1, rot: 0, det: 1 }),
  rot: (c, th) => ({ f: p => rotP(p, c, th), s: 1, rot: th, det: 1 }),
  sc: (c, k) => ({ f: p => add(c, mul(sub(p, c), k)), s: k, rot: 0, det: 1 }),
  mir: (a, b) => { const u = nrm(sub(b, a)); return { f: p => { const v = sub(p, a); return add(a, sub(mul(u, 2 * dot(v, u)), v)); }, s: 1, rot: 0, det: -1, mir: Math.atan2(u[1], u[0]) / D2R }; },
};
function mkArcFrom(o, c, r, a0, a1) {
  const a = { id: ccId('a'), c: rd3(c), r: Math.round(r * 1000) / 1000, a0, a1, t: o.t, pen: o.pen, at: S.n, err: null };
  if (o.t !== 'cons') { const r2 = checkArc(a.c, a.r, a.a0, a.a1, o.t); if (r2) { a.err = geomMsg(r2, o.t); warn(a.err.cat, a.err.title, a.err.msg); } }
  if (o.layer) a.layer = o.layer; S.arcs.push(a); S.order.push(a.id); return a;
}
function xfApply(objs, T, copy) {
  const made = []; const g = (c, q) => nang(Math.atan2(q[1] - c[1], q[0] - c[0]) / D2R);
  for (const o of objs) { let n = null;
    if (o.a) n = remakeLine(o, rd3(T.f(o.a)), rd3(T.f(o.b)), copy);
    else if (o.txt != null) { const p = rd3(T.f(o.p)); if (copy) { n = { ...o, id: ccId('x'), p }; S.texts.push(n); } else { o.p = p; n = o; } if (T.s !== 1) n.h = Math.max(1.8, Math.round(n.h * T.s * 2) / 2); }
    else if (o.rx != null) { let rot = o.rot, t0 = eT0(o), t1 = eT1(o); if (T.det < 0) { rot = 2 * T.mir - rot; [t0, t1] = [-t1, -t0]; } else rot += T.rot || 0; rot = nang(rot); if (rot >= 180 - 1e-9) { rot -= 180; t0 += 180; t1 += 180; } const sp = t1 - t0;
      n = makeEll({ c: T.f(o.c), rx: o.rx * T.s, ry: o.ry * T.s, rot, R: o.iso ? o.iso * T.s : null, t0: sp >= 359.5 ? 0 : Math.round(nang(t0) * 1000) / 1000, t1: sp >= 359.5 ? 360 : Math.round(nang(t0) * 1000) / 1000 + sp }, o.t, o.pen); if (!copy) o.del = true; }
    else if (o.c && o.r != null) { const full = o.a1 - o.a0 >= 359.5; const c = T.f(o.c); let a0 = 0, a1 = 360; if (!full) { const sp = o.a1 - o.a0; a0 = Math.round((T.det < 0 ? g(c, T.f(arcPt(o, o.a1))) : g(c, T.f(arcPt(o, o.a0)))) * 1000) / 1000; a1 = a0 + sp; } n = mkArcFrom(o, c, o.r * T.s, a0, a1); if (!copy) o.del = true; }
    if (n) { if (o.layer) n.layer = o.layer; made.push(n); } }
  return made;
}
function ccObjs() { return ssObjs().length ? ssObjs() : []; }
function ccRun(fn, msg) { const objs = ccObjs(); if (!objs.length) { info('ยังไม่ได้เลือกวัตถุ', 'แตะวัตถุหรือลากกรอบเลือกก่อน'); return null; } const made = batch(() => fn(objs)); const bad = made.filter(x => x.err && !x.err.soft).length; if (msg) { if (!bad) good(msg, `${made.length} รายการ`); else info(msg, `${bad} รายการไม่ตรงแบบ (สีแดง)`); } return made; }
/* rectangle and polygon */
function makeRect(a, b) {
  if (Math.abs(a[0] - b[0]) < .05 || Math.abs(a[1] - b[1]) < .05) { info('สี่เหลี่ยมต้องมีทั้งความกว้างและความสูง', 'แตะมุมตรงข้าม หรือพิมพ์ @กว้าง,สูง เช่น @60,40'); return false; }
  if (!needPen()) return false; const P = [a, [b[0], a[1]], b, [a[0], b[1]]].map(rd3);
  const made = batch(() => P.map((q, i) => lnAdd(q, P[(i + 1) % 4])).filter(Boolean)); if (!made.some(l => l.err && !l.err.soft)) good('เขียนสี่เหลี่ยมแล้ว ✓ (Rectangle)', `กว้าง ${f3(Math.abs(b[0] - a[0]))} × สูง ${f3(Math.abs(b[1] - a[1]))} mm · เป็นเส้นตรง 4 เส้น แก้ไขทีละเส้นได้`); return true;
}
function boxPts(p, L, W, H) { const c = Math.cos(30 * D2R); const X = [c, .5], Y = [-c, .5], Z = [0, 1]; const A = add(p, mul(X, L)), B = add(p, mul(Y, W)), C = add(A, mul(Y, W)); const t = q => add(q, mul(Z, H)); return [[p, A], [p, B], [p, t(p)], [A, t(A)], [B, t(B)], [t(p), t(A)], [t(p), t(B)], [t(A), t(C)], [t(B), t(C)]].map(e => e.map(rd3)); }
function makeBox(p, L, W, H) { if (!needPen()) return false; const E = boxPts(p, L, W, H); const made = batch(() => E.map(e => lnAdd(e[0], e[1])).filter(Boolean)); if (!made.some(l => l.err && !l.err.soft)) good('เขียนกล่องไอโซเมตริกแล้ว ✓ (Isometric box)', `ยาว ${f3(L)} ลึก ${f3(W)} สูง ${f3(H)} mm · เส้นที่มองเห็น 9 เส้น`); return true; }
function polyPts(c, n, R, phi0) { const P = []; for (let i = 0; i < n; i++) { const a = (phi0 + i * 360 / n) * D2R; P.push(rd3([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)])); } return P; }
function polyGeom(C, q, R) {
  const n = C.o.n, h = 180 / n, ins = (C.o.ic || 'I') === 'I';
  if (C.e1) { const e2 = q; const L = dist(C.e1, e2); if (L < .05) return null; const u = nrm(sub(e2, C.e1)); const ap = L / (2 * Math.tan(h * D2R)); const c = add(mul(add(C.e1, e2), .5), mul([-u[1], u[0]], ap)); return polyPts(c, n, L / (2 * Math.sin(h * D2R)), Math.atan2(C.e1[1] - c[1], C.e1[0] - c[0]) / D2R); }
  const Z = C.ctr; if (!Z) return null;
  if (q) { const d = dist(Z, q); if (d < .05) return null; const g = Math.atan2(q[1] - Z[1], q[0] - Z[0]) / D2R; return ins ? polyPts(Z, n, d, g) : polyPts(Z, n, d / Math.cos(h * D2R), g - h); }
  if (!(R > 0)) return null; return polyPts(Z, n, ins ? R : R / Math.cos(h * D2R), -90 + h + (num(C.o.rot || '0') || 0));
}
function makePoly(P) { if (!P || P.length < 3) return false; if (!needPen()) return false; const made = batch(() => P.map((q, i) => lnAdd(q, P[(i + 1) % P.length])).filter(Boolean)); if (!made.some(l => l.err && !l.err.soft)) good(`เขียนรูป ${P.length} เหลี่ยมแล้ว ✓ (Polygon)`, `ด้านยาว ${f3(dist(P[0], P[1]))} mm`); return true; }
/* break / join / divide */
function doBreak(o, p1, p2) {
  if (o.a) { const u = nrm(sub(o.b, o.a)), L = dist(o.a, o.b); let t1 = Math.max(0, Math.min(L, dot(sub(p1, o.a), u))), t2 = p2 ? Math.max(0, Math.min(L, dot(sub(p2, o.a), u))) : t1; if (t1 > t2) [t1, t2] = [t2, t1];
    const at = t => rd3(add(o.a, mul(u, t))); const parts = []; if (t1 > .05) parts.push([o.a, at(t1)]); if (L - t2 > .05) parts.push([at(t2), o.b]);
    if (!parts.length || (parts.length === 1 && t2 - t1 < .05)) { info('ตัดตรงปลายเส้นไม่ได้', 'เลือกจุดที่อยู่ระหว่างปลายเส้นทั้งสอง'); return false; }
    batch(() => parts.forEach((q, i) => { const n = remakeLine(o, q[0], q[1], i > 0); if (o.layer) n.layer = o.layer; })); good(t2 - t1 < .05 ? 'แยกเส้นเป็น 2 ท่อนแล้ว ✓ (Break at point)' : `ตัดเส้นออก ${f3(t2 - t1)} mm ✓ (Break)`, 'แต่ละท่อนเปลี่ยนชนิดเส้นได้อิสระ'); return true; }
  if (o.c && o.r != null) { const g = q => nang(Math.atan2(q[1] - o.c[1], q[0] - o.c[0]) / D2R); const full = o.a1 - o.a0 >= 359.5; let b1 = g(p1), b2 = p2 ? g(p2) : b1;
    if (full) { if (Math.abs(b1 - b2) < .1) { info('วงกลมต้องตัดที่ 2 จุด', 'แตะจุดที่ 2 บนวงกลม (ส่วนที่ถูกตัดออกคือส่วนที่วิ่งทวนเข็มจากจุดแรกไปจุดที่สอง)'); return false; } let e = b1; while (e <= b2) e += 360; batch(() => { o.del = true; mkArcFrom(o, o.c, o.r, Math.round(b2 * 1000) / 1000, Math.round(e * 1000) / 1000); }); good('ตัดวงกลมแล้ว ✓ (Break)', 'ตัดส่วนที่วิ่งทวนเข็มจากจุดแรกไปจุดที่สองออก'); return true; }
    const inA = b => { let x = b; while (x < o.a0 - 1e-6) x += 360; return Math.min(x, o.a1); }; let s1 = inA(b1), s2 = inA(b2); if (s1 > s2) [s1, s2] = [s2, s1]; const parts = []; if (s1 - o.a0 > .2) parts.push([o.a0, s1]); if (o.a1 - s2 > .2) parts.push([s2, o.a1]);
    if (!parts.length || (parts.length === 1 && s2 - s1 < .1)) { info('ตัดตรงปลายส่วนโค้งไม่ได้', ''); return false; }
    batch(() => { o.del = true; parts.forEach(q => mkArcFrom(o, o.c, o.r, Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000)); }); good('ตัดส่วนโค้งแล้ว ✓ (Break)', ''); return true; }
  info('BREAK ใช้กับเส้นตรง ส่วนโค้ง และวงกลม', ''); return false;
}
function doJoin(objs) {
  let L = objs.filter(o => o.a && !o.del); let joined = 0, groups = 0;
  batch(() => { let again = true; while (again) { again = false;
    for (let i = 0; i < L.length && !again; i++) for (let j = i + 1; j < L.length && !again; j++) { const A = L[i], B = L[j]; if (A.t !== B.t) continue; const u = nrm(sub(A.b, A.a)); const v = nrm(sub(B.b, B.a)); if (Math.abs(crs(u, v)) > 2e-4) continue; const dl = q => Math.abs(crs(u, sub(q, A.a))); if (dl(B.a) > .02 || dl(B.b) > .02) continue;
      const ts = [0, dist(A.a, A.b)], tb = [dot(sub(B.a, A.a), u), dot(sub(B.b, A.a), u)].sort((x, y) => x - y); if (tb[0] > ts[1] + .02 || tb[1] < ts[0] - .02) continue;
      const t0 = Math.min(ts[0], tb[0]), t1 = Math.max(ts[1], tb[1]); const n = remakeLine(A, rd3(add(A.a, mul(u, t0))), rd3(add(A.a, mul(u, t1))), false); if (A.layer) n.layer = A.layer; B.del = true; L = L.filter(x => x !== A && x !== B); L.push(n); joined++; again = true; } } });
  groups = joined; if (joined) good(`รวมเส้นแล้ว ✓ (Join)`, `รวม ${joined + 1} ส่วนที่อยู่แนวเดียวกันเป็นเส้นเดียว`); else info('ไม่มีเส้นที่รวมกันได้', 'JOIN รวมเส้นตรงชนิดเดียวกันที่อยู่แนวเดียวกันและต่อกันหรือซ้อนกัน'); return groups;
}
function objLen(o) { return o.a ? dist(o.a, o.b) : o.r != null ? o.r * (o.a1 - o.a0) * D2R : 0; }
function objAt(o, s) { if (o.a) return rd3(add(o.a, mul(nrm(sub(o.b, o.a)), s))); return rd3(arcPt(o, o.a0 + s / o.r / D2R)); }
function doDivide(o, v, mea, pick) {
  const L = objLen(o); if (!(L > 0)) { info('แตะเส้นตรงหรือส่วนโค้ง', ''); return false; } const P = [];
  if (!mea) { const n = Math.round(v); if (!(n >= 2 && n <= 100)) { info('พิมพ์จำนวนส่วน 2–100', ''); return false; } const full = o.r != null && o.a1 - o.a0 >= 359.5; for (let i = 1; i < (full ? n + 1 : n); i++) P.push(objAt(o, L * (i - (full ? 1 : 0)) / n)); }
  else { if (!(v > 0) || L / v > 200) { info('พิมพ์ระยะที่ถูกต้อง', ''); return false; } const fromB = o.a && pick && dist(pick, o.b) < dist(pick, o.a); for (let s = v; s < L - 1e-6; s += v) P.push(objAt(o, fromB ? L - s : s)); }
  if (!P.length) { info('ระยะยาวกว่าเส้น', ''); return false; }
  batch(() => P.forEach(q => S.marks.push({ id: ccId('m'), p: q, how: 'div' }))); good(`ทำเครื่องหมาย ${P.length} จุดแล้ว ✓ (${mea ? 'Measure' : 'Divide'})`, 'ใช้จุดเหล่านี้เป็นจุดดูด (snap) สำหรับเขียนเส้นต่อ'); return true;
}
function listObj(o) {
  const S0 = TK.starts && TK.starts[0] ? TK.starts[0].p : [0, 0]; const fromS = q => `(${f3(q[0] - S0[0])}, ${f3(q[1] - S0[1])})`;
  const ty = LT[o.t] ? LT[o.t].th : o.t || ''; const ly = (() => { try { return layOf(o).name; } catch (e) { return ''; } })();
  let m = '';
  if (o.a) { const d = sub(o.b, o.a); m = `ยาว ${f3(dist(o.a, o.b))} mm · มุม ${f3(nang(Math.atan2(d[1], d[0]) / D2R))}° · ΔX ${f3(d[0])} ΔY ${f3(d[1])} · ปลาย A ${fromS(o.a)} B ${fromS(o.b)} (นับจากจุด S)`; }
  else if (o.txt != null) m = `ข้อความ "${o.txt}" สูง ${o.h} mm`;
  else if (o.rx != null) m = `วงรี แกนยาว ${f3(o.rx * 2)} แกนสั้น ${f3(o.ry * 2)} mm · หมุน ${f3(o.rot)}°${o.iso ? ' · isocircle R' + f3(o.iso) : ''}`;
  else { const full = o.a1 - o.a0 >= 359.5; m = full ? `วงกลม R${f3(o.r)} (Ø${f3(o.r * 2)}) · เส้นรอบวง ${f3(2 * Math.PI * o.r)} mm · พื้นที่ ${f3(Math.PI * o.r * o.r)} mm² · ศูนย์กลาง ${fromS(o.c)}` : `ส่วนโค้ง R${f3(o.r)} · มุม ${f3(o.a0)}° ถึง ${f3(nang(o.a1))}° (กวาด ${f3(o.a1 - o.a0)}°) · ยาวตามโค้ง ${f3(objLen(o))} mm · ศูนย์กลาง ${fromS(o.c)}`; }
  toast('info', `LIST: ${ty}${o.pen ? ' · ดินสอ ' + o.pen : ''}${ly ? ' · เลเยอร์ ' + ly : ''}`, m); cmdEcho('LIST: ' + ty, m);
}
/* command engine */
const ccU = () => U.cc;
function ccFirst(c) { if (c === 'HATCH' || c === 'FILL') return 'pick'; if (c === 'REC' || c === 'BOX') return 'p1'; if (c === 'POL') return 'n'; if (c === 'BREAK' || c === 'LIST' || c === 'DIV' || c === 'MEA') return 'obj'; if (c === 'DIST' || c === 'ID') return 'p1'; return ssObjs().length ? ccAfterSel(c) : 'sel'; }
function ccAfterSel(c) { return c === 'MIRROR' ? 'm1' : c === 'ARRAY' ? (U.cc && U.cc.want ? (U.cc.want === 'P' ? 'pc' : 'rp') : 'typ') : c === 'JOIN' ? 'join' : 'base'; }
function ccStart(c, want) {
  if (!S || S.finished) return; const one = selObj(); if (CC_SEL.includes(c) && !ssObjs().length && one) U.ss = [one.id];
  if ((c === 'REC' || c === 'POL' || c === 'BOX') && !S.lt) { S.lt = 'vis'; S.pencil = S.pencil || CFG.pencil.vis; }
  const keep = U.ss ? U.ss.slice() : []; selectTool('cc'); U.ss = keep; U.sel = null; U.selOp = null;
  U.cco = U.cco || { POL: { n: 6, ic: 'I', rot: '0' }, ARRAY: { r: '2', c: '3', dy: '20', dx: '20', pn: '6', pf: '360', prot: 1 }, ROTATE: {}, SCALE: {}, MIRROR: {} }; U.cco.HATCH = U.cco.HATCH || { pat: 'gen', ang: '0', sc: '3', hcol: '#000000' }; U.cco.FILL = U.cco.FILL || { col: '#90caf9', op: '60' };
  U.cc = { c, want, st: '', pts: [], o: U.cco[c] || (U.cco[c] = {}) }; U.cc.st = ccFirst(c); U.ccM = null; U.win = null;
  if (U.cc.st === 'join') { ccRunJoin(); return; }
  cmdEcho(`Command: ${CCN[c][1]}`, ccPrompt()); renderAll(); ccFocus();
}
function ccFocus() { setTimeout(() => { const i = ROOT.querySelector('#dtCC'); if (i && matchMedia('(pointer:fine)').matches && document.activeElement !== ROOT.querySelector('#dtCmd')) i.focus(); }, 30); }
function ccEnd(keepSel) { U.cc = null; U.ccM = null; U.win = null; if (S.tool === 'cc') S.tool = null; if (!keepSel) U.ss = []; U.hover = null; U.hoverK = null; U.hoverL = null; renderAll(); }
function ccCancel() { if (U.cc) { cmdEcho('*Cancel*'); ccEnd(); } }
function ccRunJoin() { const objs = ssObjs(); if (objs.length < 2) { U.cc.st = 'sel'; renderAll(); info('JOIN: เลือกเส้นอย่างน้อย 2 เส้น', 'แตะหรือลากกรอบเลือกเส้นที่อยู่แนวเดียวกัน แล้วกด Enter'); return; } doJoin(objs); ccEnd(); }
function ccBase() { const C = U.cc; if (!C) return null; return ({ p2: C.p1, dest: C.base, ang: C.base, fac: C.base, m2: C.m1, r: C.ctr, e2: C.e1 })[C.st] || null; }
function ccPrompt() {
  const C = U.cc; if (!C) return ''; const o = C.o;
  return ({
    pick: C.c === 'FILL' ? 'แตะข้างในพื้นที่ปิดที่จะลงสี (Pick internal point) · แตะได้หลายพื้นที่ · Enter = จบ' : 'แตะข้างในพื้นที่ปิดที่จะใส่ลายวัสดุ (Pick internal point) · แตะได้หลายพื้นที่ · Enter = จบ',
    sel: `เลือกวัตถุ (Select objects): แตะทีละชิ้น หรือลากกรอบ · เลือกแล้ว ${ssObjs().length} ชิ้น · Enter = เลือกเสร็จ`,
    bx: 'พิมพ์ ยาว,ลึก,สูง เช่น 60,40,30 (ยาวตามแกน 30° ขวา · ลึกตามแกน 150° ซ้าย · สูงตามแนวตั้ง)',
    p1: C.c === 'BOX' ? 'แตะมุมล่างด้านหน้าของกล่อง (Specify front-bottom corner)' : C.c === 'REC' ? 'ระบุมุมแรก (Specify first corner point)' : C.c === 'ID' ? 'แตะจุดที่ต้องการดูพิกัด (Specify point)' : 'ระบุจุดแรก (Specify first point)',
    p2: C.c === 'REC' ? 'ระบุมุมตรงข้าม หรือพิมพ์ @กว้าง,สูง เช่น @60,40 (Specify other corner)' : C.c === 'BREAK' ? 'แตะจุดที่ 2 หรือกด Enter = ตัดแยกที่จุดแรก' : 'ระบุจุดที่สอง (Specify second point)',
    n: `จำนวนด้าน (Enter number of sides) <${o.n}>`,
    c: 'ระบุจุดศูนย์กลาง หรือพิมพ์ E = กำหนดจากความยาวด้าน (Specify center of polygon or [Edge])',
    r: `พิมพ์รัศมี หรือแตะจุด · ${(o.ic || 'I') === 'I' ? 'I = แนบในวงกลม (รัศมีถึงมุม)' : 'C = แนบนอกวงกลม (รัศมีถึงกึ่งกลางด้าน = ครึ่งระยะข้ามแบน)'} · พิมพ์ I หรือ C เพื่อสลับ`,
    e1: 'ระบุจุดปลายแรกของด้าน (Specify first endpoint of edge)', e2: 'ระบุจุดปลายที่สองของด้าน หรือพิมพ์ความยาว',
    base: 'ระบุจุดฐาน (Specify base point) หรือพิมพ์ @dx,dy', dest: C.c === 'COPY' ? 'ระบุจุดปลายทาง หรือพิมพ์ระยะ / @dx,dy · คัดลอกได้หลายครั้ง · Enter = จบ' : 'ระบุจุดปลายทาง หรือพิมพ์ระยะ / @dx,dy (Specify second point)',
    ang: `พิมพ์มุมหมุน (องศา บวก = ทวนเข็ม) หรือแตะจุด${o.copy ? ' · โหมดคัดลอก' : ''}`, fac: `พิมพ์ตัวคูณขนาด เช่น 2 = ขยาย 2 เท่า, 0.5 = ย่อครึ่ง${o.copy ? ' · โหมดคัดลอก' : ''}`,
    m1: 'ระบุจุดแรกของเส้นแกนสะท้อน (Specify first point of mirror line)', m2: 'ระบุจุดที่สองของเส้นแกนสะท้อน', yn: 'ลบวัตถุต้นฉบับไหม? (Erase source objects?) [Y = ลบ / N = เก็บไว้] <N>',
    typ: 'ชนิดการทำซ้ำ [R = เรียงแถว-คอลัมน์ / P = รอบจุดศูนย์กลาง] <R>', rp: 'กำหนดจำนวนแถว คอลัมน์ และระยะห่าง แล้วกด Enter', pc: 'ระบุจุดศูนย์กลางของการทำซ้ำ (Specify center point of array)', pp: 'กำหนดจำนวนชิ้นและมุมรวม แล้วกด Enter',
    obj: C.c === 'BREAK' ? 'แตะเส้นที่จะตัด ตรงจุดตัดแรก (Select object)' : C.c === 'LIST' ? 'แตะวัตถุที่ต้องการดูข้อมูล' : 'แตะเส้นตรงหรือส่วนโค้งที่จะแบ่ง',
    dv: C.c === 'DIV' ? 'พิมพ์จำนวนส่วนที่จะแบ่ง (Enter the number of segments)' : 'พิมพ์ความยาวแต่ละช่วง (Specify length of segment)',
  })[C.st] || '';
}
function ccParsePt(v, base) {
  const s = v.replace(/\s+/g, '').replace(/×/g, '*'); let m;
  if ((m = /^(@?)([^,<]+),([^,<]+)$/.exec(s))) { const x = num(m[2]), y = num(m[3]); if (isNaN(x) || isNaN(y)) return null; const b = base || (m[1] ? (U.ccLast || [0, 0]) : null); return b ? rd3([b[0] + x, b[1] + y]) : rd3([x, y]); }
  if ((m = /^@?([^,<]+)<([^,<]+)$/.exec(s))) { const d = num(m[1]), a = num(m[2]); const b = base || U.ccLast; if (!b || isNaN(d) || isNaN(a)) return null; return rd3([b[0] + d * Math.cos(a * D2R), b[1] + d * Math.sin(a * D2R)]); }
  const d = num(s); if (base && !isNaN(d) && d !== 0) { const M = U.ccM && dist(U.ccM, base) > .01 ? U.ccM : add(base, [1, 0]); const u = nrm(sub(M, base)); return rd3(add(base, mul(u, d))); }
  return null;
}
function ccPt(p, r) {
  const b = ccBase(); const q = aim(p, r, b || undefined); let P = q.p;
  const al = b && angList(); if (al && (!q.k || q.k === 'grid')) { const g = nang(Math.atan2(p[1] - b[1], p[0] - b[0]) / D2R); let best = al[0], bd = 1e9; for (const a of al) { const d = Math.abs(((g - a + 540) % 360) - 180); if (d < bd) { bd = d; best = a; } } const u = [Math.cos(best * D2R), Math.sin(best * D2R)]; P = rd3(add(b, mul(u, rStep(dot(sub(p, b), u))))); }
  return { p: P, k: q.k, L: q.L };
}
function ccTap(p, e) {
  const C = U.cc; if (!C) return; const r = snapR(e);
  if (C.st === 'pick') { doFillAt(p, C); renderAll(); return; }
  if (C.st === 'sel') { const o = pickObj(p, r * 1.1) || hitText(p); if (o) { ssAdd(o, e && e.shiftKey); cmdEcho('', ccPrompt()); } else info('แตะบนวัตถุ หรือลากกรอบเลือก', 'ลากจากซ้ายไปขวา = เลือกเฉพาะชิ้นที่อยู่ในกรอบทั้งชิ้น (Window) · ลากจากขวาไปซ้าย = เลือกทุกชิ้นที่กรอบแตะโดน (Crossing)'); renderAll(); return; }
  if (C.st === 'obj') { const o = pickObj(p, r * 1.1) || (C.c === 'LIST' ? hitText(p) : null); if (!o) { info('แตะบนเส้นหรือวัตถุ', ''); return; }
    if (C.c === 'LIST') { listObj(o); U.ss = [o.id]; renderAll(); return; }
    if (o.rx != null || o.txt != null) { info(C.c === 'BREAK' ? 'BREAK ใช้กับเส้นตรง ส่วนโค้ง และวงกลม' : 'ใช้กับเส้นตรงหรือส่วนโค้ง', ''); return; }
    C.obj = o.id; C.pick = p; if (C.c === 'BREAK') { C.p1 = o.a ? rd3(add(o.a, mul(nrm(sub(o.b, o.a)), dot(sub(p, o.a), nrm(sub(o.b, o.a)))))) : rd3(add(o.c, mul(nrm(sub(p, o.c)), o.r))); const s = nearestSnap(p, r); if (s && (o.a ? segPt(s.p, o.a, o.b) < .02 : Math.abs(dist(s.p, o.c) - o.r) < .02)) C.p1 = s.p; C.st = 'p2'; } else C.st = 'dv';
    U.ss = [o.id]; cmdEcho('', ccPrompt()); renderAll(); ccFocus(); return; }
  const q = ccPt(p, r); ccPoint(q.p);
}
function ccObj() { const C = U.cc; return C && C.obj ? allObjs().find(x => x.id === C.obj && !x.del) : null; }
function ccPoint(q) {
  const C = U.cc; if (!C) return; U.ccIn = ''; U.ccLast = q; const st = C.st;
  if (C.c === 'BOX') { if (st === 'p1') { if (!needPen()) return; C.p1 = q; C.st = 'bx'; } }
  else if (C.c === 'REC') { if (st === 'p1') { if (!needPen()) return; C.p1 = q; C.st = 'p2'; } else if (makeRect(C.p1, q)) { ccEnd(); return; } }
  else if (C.c === 'POL') { if (st === 'n') { C.st = 'c'; return ccPoint(q); } if (st === 'c') { if (!needPen()) return; C.ctr = q; C.st = 'r'; } else if (st === 'r') { if (makePoly(polyGeom(C, q))) { ccEnd(); return; } } else if (st === 'e1') { if (!needPen()) return; C.e1 = q; C.st = 'e2'; } else if (st === 'e2') { if (makePoly(polyGeom(C, q))) { ccEnd(); return; } } }
  else if (st === 'base') { C.base = q; C.st = C.c === 'ROTATE' ? 'ang' : C.c === 'SCALE' ? 'fac' : 'dest'; }
  else if (st === 'dest') { const d = sub(q, C.base); if (Math.hypot(d[0], d[1]) < 1e-4) return; const cp = C.c === 'COPY'; ccRun(objs => xfApply(objs, XF.mv(d), cp), `${cp ? 'คัดลอก' : 'ย้าย'}แล้ว ✓ (${cp ? 'Copy' : 'Move'})`); if (!cp) { ccEnd(); return; } }
  else if (st === 'ang') { const th = Math.round(nang(Math.atan2(q[1] - C.base[1], q[0] - C.base[0]) / D2R) * 1000) / 1000; ccInput(String(th)); return; }
  else if (st === 'fac') { info('พิมพ์ตัวคูณขนาด', 'เช่น 2 = ขยาย 2 เท่า, 0.5 = ย่อครึ่ง แล้วกด Enter'); return; }
  else if (st === 'm1') { C.m1 = q; C.st = 'm2'; }
  else if (st === 'm2') { if (dist(q, C.m1) < .05) return; C.m2 = q; C.st = 'yn'; }
  else if (st === 'pc') { C.base = q; C.st = 'pp'; }
  else if (st === 'p2' && C.c === 'BREAK') { const o = ccObj(); if (o && doBreak(o, C.p1, q)) { ccEnd(); return; } }
  else if (C.c === 'DIST') { if (st === 'p1') { C.p1 = q; C.st = 'p2'; } else { const d = sub(q, C.p1); const m = `ระยะ ${f3(Math.hypot(d[0], d[1]))} mm · ΔX ${f3(d[0])} · ΔY ${f3(d[1])} · มุม ${f3(nang(Math.atan2(d[1], d[0]) / D2R))}°`; toast('info', 'DIST: วัดระยะ', m); cmdEcho('DIST', m); C.last = [C.p1, q]; C.p1 = null; C.st = 'p1'; } }
  else if (C.c === 'ID') { const S0 = TK.starts && TK.starts[0] ? TK.starts[0].p : [0, 0]; const m = `X ${f3(q[0] - S0[0])}, Y ${f3(q[1] - S0[1])} (นับจากจุด S) · บนกระดาษ ${ptxt(q)}`; toast('info', 'ID: พิกัดจุด', m); cmdEcho('ID', m); C.last = [q]; }
  cmdEcho('', ccPrompt()); renderAll(); ccFocus();
}
function ccDoArray() {
  const C = U.cc, o = C.o; const objs = ssObjs(); if (!objs.length) return;
  if (C.st === 'rp') { const R = Math.round(num(o.r)), K = Math.round(num(o.c)), dy = num(o.dy), dx = num(o.dx); if (!(R >= 1 && K >= 1) || R * K < 2 || isNaN(dx) || isNaN(dy)) { info('กรอกจำนวนแถว/คอลัมน์และระยะห่าง', 'แถว × คอลัมน์ ต้องมากกว่า 1 ชิ้น'); return; } if ((R * K - 1) * objs.length > 600) { info('จำนวนมากเกินไป', 'ทำซ้ำได้สูงสุดประมาณ 600 ชิ้น'); return; }
    ccRun(ob => { const m = []; for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) if (i || j) m.push(...xfApply(ob, XF.mv([j * dx, i * dy]), true)); return m; }, `ทำซ้ำ ${R}×${K} แล้ว ✓ (Rectangular array)`); ccEnd(); return; }
  if (C.st === 'pp') { const N = Math.round(num(o.pn)), F = num(o.pf) || 360; if (!(N >= 2 && N <= 360) || (N - 1) * objs.length > 600) { info('จำนวนชิ้นต้องเป็น 2–360', ''); return; } const step = Math.abs(F) >= 359.99 ? 360 / N : F / (N - 1);
    const pts = objs.flatMap(objPts); const ref = [(Math.min(...pts.map(q => q[0])) + Math.max(...pts.map(q => q[0]))) / 2, (Math.min(...pts.map(q => q[1])) + Math.max(...pts.map(q => q[1]))) / 2];
    ccRun(ob => { const m = []; for (let k = 1; k < N; k++) { const th = step * k; m.push(...xfApply(ob, o.prot ? XF.rot(C.base, th) : XF.mv(sub(rotP(ref, C.base, th), ref)), true)); } return m; }, `ทำซ้ำรอบจุด ${N} ชิ้นแล้ว ✓ (Polar array)`); ccEnd(); }
}
function ccEnter() {
  const C = U.cc; if (!C) return false;
  if (C.st === 'sel') { if (!ssObjs().length) { ccCancel(); return true; } C.st = ccAfterSel(C.c); if (C.st === 'join') { ccRunJoin(); return true; } }
  else if (C.st === 'n') C.st = 'c';
  else if (C.st === 'yn') return ccInput('N');
  else if (C.st === 'typ') return ccInput('R');
  else if (C.st === 'rp' || C.st === 'pp') { ccDoArray(); return true; }
  else if (C.st === 'p2' && C.c === 'BREAK') { const o = ccObj(); if (o && doBreak(o, C.p1, null)) ccEnd(); return true; }
  else { ccEnd(C.c === 'COPY'); if (C.c !== 'COPY') cmdEcho('', ''); return true; }
  cmdEcho('', ccPrompt()); renderAll(); ccFocus(); return true;
}
function ccInput(raw) {
  const C = U.cc; if (!C) return false; U.ccIn = ''; const v = String(raw == null ? '' : raw).trim(); const V = v.toUpperCase(); const st = C.st, o = C.o;
  if (v === '__esc') { ccCancel(); return true; }
  if (/^(pat|col|hcol|ang):/.test(v)) { const i = v.indexOf(':'); C.o[v.slice(0, i)] = v.slice(i + 1); renderAll(); return true; }
  if (!v) return ccEnter();
  if (V === 'U' || V === 'UNDO') { histGo(-1); return true; }
  if (st === 'bx') { const m = v.split(/[,\s]+/).map(num); if (m.length !== 3 || m.some(x => !(x > 0))) { info('พิมพ์ 3 ค่า ยาว,ลึก,สูง', 'เช่น 60,40,30'); return true; } if (makeBox(C.p1, m[0], m[1], m[2])) { ccEnd(); return true; } return true; }
  if (st === 'n') { const n = Math.round(num(v)); if (!(n >= 3 && n <= 64)) { info('จำนวนด้าน 3–64', ''); return true; } o.n = n; C.st = 'c'; }
  else if (st === 'c' && (V === 'E' || V === 'EDGE')) C.st = 'e1';
  else if (C.c === 'POL' && (V === 'I' || V === 'C')) { o.ic = V; }
  else if (st === 'r') { const R = num(v); if (/[,<]/.test(v)) { const q = ccParsePt(v, C.ctr); if (q) return ccPoint(q), true; } if (!(R > 0)) { info('พิมพ์รัศมี', 'ตัวเลขหรือสูตร เช่น 20 หรือ 41/2'); return true; } if (makePoly(polyGeom(C, null, R))) { ccEnd(); return true; } }
  else if (st === 'e2' && !/[,<]/.test(v)) { const d = num(v); if (!(d > 0)) return true; const M = U.ccM && dist(U.ccM, C.e1) > .01 ? U.ccM : add(C.e1, [1, 0]); return ccPoint(rd3(add(C.e1, mul(nrm(sub(M, C.e1)), d)))), true; }
  else if (st === 'base' && /[,<]/.test(v) && v[0] === '@') { const q = ccParsePt(v.slice(1), null); if (!q) return true; C.base = [0, 0]; C.st = C.c === 'ROTATE' ? 'ang' : C.c === 'SCALE' ? 'fac' : 'dest'; return ccPoint(q), true; }
  else if ((st === 'ang' || st === 'fac') && (V === 'C' || V === 'COPY')) { o.copy = !o.copy; }
  else if (st === 'ang') { const th = num(v); if (isNaN(th)) return false; const cp = !!o.copy; ccRun(ob => xfApply(ob, XF.rot(C.base, th), cp), `${cp ? 'คัดลอกและ' : ''}หมุน ${fmt(th)}° แล้ว ✓ (Rotate)`); ccEnd(); return true; }
  else if (st === 'fac') { const k = num(v); if (!(k > 0)) { if (isNaN(k)) return false; info('ตัวคูณต้องมากกว่า 0', ''); return true; } if (Math.abs(k - 1) < 1e-9) { info('ตัวคูณ 1 = ขนาดเดิม', ''); return true; } const cp = !!o.copy; ccRun(ob => xfApply(ob, XF.sc(C.base, k), cp), `${cp ? 'คัดลอกและ' : ''}${k > 1 ? 'ขยาย' : 'ย่อ'} ${fmt(k)} เท่าแล้ว ✓ (Scale)`); ccEnd(); return true; }
  else if (st === 'yn') { if (V !== 'Y' && V !== 'N') return false; const er = V === 'Y'; ccRun(ob => xfApply(ob, XF.mir(C.m1, C.m2), !er), `สะท้อนแล้ว ✓ (Mirror)${er ? ' ลบต้นฉบับ' : ''}`); ccEnd(); return true; }
  else if (st === 'typ') { if (V === 'R' || V === 'REC' || V === 'RECTANGULAR') C.st = 'rp'; else if (V === 'P' || V === 'PO' || V === 'POLAR') C.st = 'pc'; else return false; }
  else if (st === 'pp' && V === 'ROT') o.prot = o.prot ? 0 : 1;
  else if (st === 'dv') { const ob = ccObj(); if (!ob) { ccCancel(); return true; } const x = num(v); if (isNaN(x)) return false; if (doDivide(ob, x, C.c === 'MEA', C.pick)) { ccEnd(); return true; } }
  else if (st === 'p2' && C.c === 'BREAK' && v === '@') { const ob = ccObj(); if (ob && doBreak(ob, C.p1, null)) ccEnd(); return true; }
  else if (['p1', 'p2', 'c', 'e1', 'base', 'dest', 'm1', 'm2', 'pc'].includes(st)) { const b = ccBase(); const q = ccParsePt(v, st === 'p2' && C.c === 'REC' ? C.p1 : b); if (!q) return false; return ccPoint(q), true; }
  else return false;
  cmdEcho('» ' + v, ccPrompt()); renderAll(); ccFocus(); return true;
}
function eraseSS() { const objs = ssObjs(); const one = selObj(); const L = objs.length ? objs : one ? [one] : []; if (!L.length) return false; batch(() => L.forEach(o => { o.del = true; })); U.ss = []; U.sel = null; info(`ลบ ${L.length} รายการแล้ว (Erase)`, 'กด Ctrl+Z เพื่อย้อนกลับ'); renderAll(); return true; }
/* overlay: selection highlight, window box, rubber band and ghosts */
function ghostSVG(objs, T, cls) { let s = ''; for (const o of objs.slice(0, 400)) { const P = objPts(o).map(q => T ? T.f(q) : q); s += `<path class="${cls || 'prev'}" d="${P.map((q, i) => (i ? 'L' : 'M') + P_(q)).join('')}"/>`; } return s; }
const P_ = q => `${f2(q[0])} ${f2(-q[1])}`;
function ccOver(r) {
  let s = ''; const k = U.k || .3; const ss = ssObjs(); const C = S.tool === 'cc' ? U.cc : null; const M = U.ccM;
  if (ss.length) s += `<g class="sshl">${ghostSVG(ss, null, 'ssl')}</g>`;
  if (U.win) { const a = U.win.a, b = U.win.b, cr = b[0] < a[0]; s += `<rect x="${f2(Math.min(a[0], b[0]))}" y="${f2(-Math.max(a[1], b[1]))}" width="${f2(Math.abs(b[0] - a[0]))}" height="${f2(Math.abs(b[1] - a[1]))}" fill="${cr ? 'rgba(24,160,88,.12)' : 'rgba(10,124,194,.12)'}" stroke="${cr ? '#18a058' : '#0a7cc2'}" stroke-width="${f2(k * 1.2)}"${cr ? ` stroke-dasharray="${f2(k * 5)} ${f2(k * 3)}"` : ''}/>`; }
  if (U.fence && U.fence.length > 1) s += `<path d="M${U.fence.map(P_).join('L')}" fill="none" stroke="#e53935" stroke-width="${f2(k * 1.6)}" stroke-dasharray="${f2(k * 6)} ${f2(k * 3)}"/>`;
  if (U.trimPv && S.tool === 'erase' && U.eraseMode === 'trim') s += `<path class="trimpv" d="${U.trimPv}" fill="none" stroke="#e53935" stroke-width="${f2(k * 5)}" stroke-opacity=".45" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (!C) return s; const B = ccBase(); const dot2 = q => `<circle cx="${f2(q[0])}" cy="${f2(-q[1])}" r="${f2(k * 3)}" fill="#ff8a00"/>`;
  if (B) s += dot2(B);
  if (C.last && C.st === 'p1') { const L = C.last; s += dot2(L[0]); if (L[1]) s += dot2(L[1]) + `<path class="prev" d="M${P_(L[0])}L${P_(L[1])}"/>`; }
  if (C.c === 'BREAK' && C.p1) s += dot2(C.p1);
  if (!M) return s; const rb = B ? `<path d="M${P_(B)}L${P_(M)}" stroke="#7b3fe4" stroke-width="${f2(k * 1)}" stroke-dasharray="${f2(k * 4)} ${f2(k * 3)}" fill="none"/>` : '';
  if (C.c === 'REC' && C.st === 'p2') { const a = C.p1; s += `<path class="prev" d="M${P_(a)}L${P_([M[0], a[1]])}L${P_(M)}L${P_([a[0], M[1]])}Z"/>`; }
  else if (C.c === 'POL' && (C.st === 'r' || C.st === 'e2')) { const P = polyGeom(C, M); if (P) s += `<path class="prev" d="${P.map((q, i) => (i ? 'L' : 'M') + P_(q)).join('')}Z"/>` + (C.st === 'r' ? `<circle class="prev" cx="${f2(C.ctr[0])}" cy="${f2(-C.ctr[1])}" r="${f2(dist(C.ctr, M))}" style="stroke-opacity:.35"/>` : ''); s += rb; }
  else if (C.st === 'dest') s += rb + ghostSVG(ss, XF.mv(sub(M, C.base)));
  else if (C.st === 'ang') { const th = Math.atan2(M[1] - C.base[1], M[0] - C.base[0]) / D2R; s += rb + ghostSVG(ss, XF.rot(C.base, th)); }
  else if (C.st === 'm2' && dist(M, C.m1) > .05) s += `<path d="M${P_(C.m1)}L${P_(M)}" stroke="#7b3fe4" stroke-width="${f2(k)}" stroke-dasharray="${f2(k * 8)} ${f2(k * 2)} ${f2(k * 2)} ${f2(k * 2)}"/>` + ghostSVG(ss, XF.mir(C.m1, M));
  else if (C.st === 'p2' && C.c === 'DIST') s += rb;
  if (C.c === 'BOX' && C.st === 'p1') { s += boxPts(M, 30, 20, 20).map(e => `<path class="prev" d="M${P_(e[0])}L${P_(e[1])}"/>`).join(''); }
  return s;
}
function ccOverStatic() { const C = S.tool === 'cc' ? U.cc : null; if (!C) return ''; if (C.c === 'BOX' && C.st === 'bx') { const m = String(U.ccIn || '').split(/[,\s]+/).map(num); if (m.length === 3 && m.every(x => x > 0)) return boxPts(C.p1, ...m).map(e => `<path class="prev" d="M${P_(e[0])}L${P_(e[1])}"/>`).join(''); return ''; } const ss = ssObjs(); const o = C.o;
  if (C.st === 'yn' && C.m2) return `<path d="M${P_(C.m1)}L${P_(C.m2)}" stroke="#7b3fe4" stroke-width="${f2((U.k || .3))}" stroke-dasharray="3 1 1 1"/>` + ghostSVG(ss, XF.mir(C.m1, C.m2));
  if (C.st === 'rp') { const R = Math.min(30, Math.round(num(o.r)) || 1), K = Math.min(30, Math.round(num(o.c)) || 1), dy = num(o.dy) || 0, dx = num(o.dx) || 0; let s = ''; for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) if (i || j) s += ghostSVG(ss, XF.mv([j * dx, i * dy])); return s; }
  if (C.st === 'pp' && C.base) { const N = Math.min(72, Math.round(num(o.pn)) || 2), F = num(o.pf) || 360; const step = Math.abs(F) >= 359.99 ? 360 / N : F / Math.max(1, N - 1); const pts = ss.flatMap(objPts); if (!pts.length) return ''; const ref = [(Math.min(...pts.map(q => q[0])) + Math.max(...pts.map(q => q[0]))) / 2, (Math.min(...pts.map(q => q[1])) + Math.max(...pts.map(q => q[1]))) / 2]; let s = ''; for (let k = 1; k < N; k++) { const th = step * k; s += ghostSVG(ss, o.prot ? XF.rot(C.base, th) : XF.mv(sub(rotP(ref, C.base, th), ref))); } return s; }
  if (C.st === 'fac' && num(U.ccIn) > 0) return ghostSVG(ss, XF.sc(C.base, num(U.ccIn)));
  return ''; }
/* context panel */
function ccPanel() {
  const C = U.cc; const o = C.o; const st = C.st; const n = ssObjs().length; const btn = (v, l, pr) => `<button class="b" data-cco="${esc(v)}"${pr != null ? ` aria-pressed="${!!pr}"` : ''}>${l}</button>`;
  let h = `<span class="lab">${CCN[C.c][1]} · ${CCN[C.c][0]}</span><span class="hint" style="flex-basis:auto">👉 ${esc(ccPrompt())}</span>`;
  if (st === 'pick') { if (C.c === 'HATCH') h += `<span class="seg">${Object.entries(HPAT).filter(([k]) => k !== 'solid').map(([k, [th, en]]) => `<button class="b" data-cco="pat:${k}" aria-pressed="${o.pat === k}" title="${en}"><svg width="22" height="16" viewBox="0 0 22 16"><defs>${patDef({ id: 'pv' + k, pat: k, ang: 0, sc: 3, col: '#222' }).replace('<pattern', '<pattern x="0" y="0"')}</defs><rect width="22" height="16" fill="url(#hp_pv${k})" stroke="#888" stroke-width=".6"/></svg> ${th}</button>`).join('')}</span><span class="seg">${['0', '90'].map(a => btn('ang:' + a, a === '0' ? '45° ╱' : '135° ╲', String(o.ang) === a)).join('')}</span><label>ระยะห่าง <input data-ccv="sc" type="text" data-calc="1" style="width:3em" value="${esc(o.sc)}"> mm</label><label>สีเส้นลาย <input type="color" data-ccv="hcol" value="${esc(o.hcol || '#000000')}"></label><span class="hint" style="flex-basis:auto">ชิ้นที่ติดกันใช้มุมลายต่างกัน (45°/135°) หรือระยะห่างต่างกัน</span>`; else h += `<span class="seg">${PCOL.map(c => `<button class="b sw" data-cco="col:${c}" aria-pressed="${o.col === c}" style="background:${c}" title="${c}"></button>`).join('')}</span><label>สีอื่น <input type="color" data-ccv="col" value="${esc(o.col)}"></label><label>ความทึบ <input data-ccv="op" type="range" min="10" max="100" value="${esc(o.op)}"></label>`; return h + btn('', '✓ จบ (Enter)') + btn('__esc', 'ยกเลิก (Esc)'); }
  if (st === 'sel') h += `<span class="lab">เลือกแล้ว ${n} ชิ้น</span><button class="b go" data-act="ccok">✓ เลือกเสร็จ (Enter)</button><span class="hint" style="flex-basis:auto">ลากซ้าย→ขวา = Window (คลุมทั้งชิ้น) · ลากขวา→ซ้าย = Crossing (แตะโดนก็เลือก) · Shift+แตะ = เอาออก</span>`;
  else {
    if (C.c === 'POL') h += `<label>จำนวนด้าน <input data-ccv="n" type="text" inputmode="numeric" style="width:3.2em" value="${esc(String(o.n))}"></label><span class="seg">${btn('I', 'แนบใน (Inscribed)', (o.ic || 'I') === 'I')}${btn('C', 'แนบนอก (Circumscribed)', o.ic === 'C')}</span>${st === 'c' ? btn('E', 'กำหนดจากด้าน (Edge)') : ''}${st === 'r' ? `<label>หมุน <input data-ccv="rot" type="text" style="width:3.2em" value="${esc(String(o.rot || '0'))}">°</label>` : ''}`;
    if (st === 'ang' || st === 'fac') h += btn('C', '📄 คัดลอก (Copy)', !!o.copy);
    if (st === 'ang') h += `<span class="seg">${['90', '-90', '180', '45', '30'].map(v => btn(v, v + '°')).join('')}</span>`;
    if (st === 'fac') h += `<span class="seg">${['2', '0.5', '1.5'].map(v => btn(v, '×' + v)).join('')}</span>`;
    if (st === 'yn') h += `<span class="seg">${btn('N', 'เก็บต้นฉบับไว้ (N)')}${btn('Y', 'ลบต้นฉบับ (Y)')}</span>`;
    if (st === 'typ') h += `<span class="seg">${btn('R', '▦ แถว-คอลัมน์ (Rectangular)')}${btn('P', '✺ รอบจุด (Polar)')}</span>`;
    if (st === 'rp') h += `<label>แถว <input data-ccv="r" type="text" style="width:3em" value="${esc(o.r)}"></label><label>คอลัมน์ <input data-ccv="c" type="text" style="width:3em" value="${esc(o.c)}"></label><label>ระยะแถว ↕ <input data-ccv="dy" type="text" data-calc="1" style="width:4em" value="${esc(o.dy)}"> mm</label><label>ระยะคอลัมน์ ↔ <input data-ccv="dx" type="text" data-calc="1" style="width:4em" value="${esc(o.dx)}"> mm</label><button class="b go" data-act="ccok">ทำซ้ำ ✓</button><span class="hint" style="flex-basis:auto">ค่าลบ = ไปทางซ้าย/ลง</span>`;
    if (st === 'pp') h += `<label>จำนวนชิ้น <input data-ccv="pn" type="text" style="width:3em" value="${esc(o.pn)}"></label><label>มุมรวม <input data-ccv="pf" type="text" style="width:3.4em" value="${esc(o.pf)}">°</label>${btn('ROT', 'หมุนชิ้นงานตาม', !!o.prot)}<button class="b go" data-act="ccok">ทำซ้ำ ✓</button>`;
    if (st === 'p2' && C.c === 'BREAK') h += btn('@', '✂ แยกที่จุดแรก (Break at point)');
    if (st === 'bx') h += `<span class="hint" style="flex-basis:auto">เส้นที่มองเห็นจะถูกเขียนให้ 9 เส้น (เส้นที่ถูกบังไม่เขียน)</span>`;
    if (!['rp', 'pp', 'yn', 'typ'].includes(st)) h += `<label>${st === 'bx' ? 'ยาว,ลึก,สูง' : st === 'dv' ? (C.c === 'DIV' ? 'จำนวนส่วน' : 'ระยะ mm') : 'พิมพ์ค่า'} <input id="dtCC" type="text" autocomplete="off" spellcheck="false" style="width:7em" value="${esc(U.ccIn || '')}"></label><button class="b go" data-act="ccok">ตกลง ↵</button>`;
  }
  return h + btn('__esc', 'ยกเลิก (Esc)');
}
function ssPanel() { const L = ssObjs(); const cnt = k => L.filter(k).length; const parts = [[cnt(o => o.a), 'เส้น'], [cnt(o => o.r != null && !o.a), 'โค้ง/วงกลม'], [cnt(o => o.rx != null), 'วงรี'], [cnt(o => o.txt != null), 'ข้อความ']].filter(x => x[0]).map(x => x[0] + ' ' + x[1]).join(', ');
  return `<span class="lab">เลือกแล้ว ${L.length} ชิ้น</span><span class="hint" style="flex-basis:auto">${parts}</span><span class="hint" style="flex-basis:auto">เปลี่ยนเป็น:</span><span class="seg">${['cons', 'vis', 'hid', 'cen'].map(k => `<button class="b" data-sslt="${k}">${LT[k].th}</button>`).join('')}</span>${ssBtns()}<button class="b" data-act="ssdel">🗑 ลบ (Del)</button><button class="b" data-act="ssnone">ยกเลิกเลือก (Esc)</button>`; }
function ssBtns() { return `<span class="seg">${[['MOVE', '✥ ย้าย'], ['COPY', '⧉ คัดลอก'], ['MIRROR', '⇋ สะท้อน'], ['ROTATE', '⟲ หมุน'], ['SCALE', '⤢ ย่อ/ขยาย'], ['ARRAY', '▦ ทำซ้ำ'], ['JOIN', '⊶ รวมเส้น']].map(([k, l]) => `<button class="b" data-ccgo="${k}" title="${CCN[k][1]}">${l}</button>`).join('')}</span>`; }
/* right-click menu */
function rMenu(x, y) {
  let m = ROOT.querySelector('.dt-rmenu'); if (!m) { m = document.createElement('div'); m.className = 'dt-rmenu'; ROOT.appendChild(m); m.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; m.hidden = true; const k = b.dataset.rm; if (k === 'rep') ccRepeat(); else if (k === 'undo') histGo(-1); else if (k === 'redo') histGo(1); else if (k === 'del') eraseSS(); else if (k === 'none' || k === 'esc') escAll(); else if (k === 'enter') enterEnd(); else if (k === 'prop') propToggle(true); else ccStart(k); }); document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('.dt-rmenu')) m.hidden = true; }); }
  const has = ssObjs().length || selObj(); const rep = U.lastRb ? ((RIB().flatMap(G => G.it).find(x => x[0] === U.lastRb[0]) || [])[1] || U.lastRb[0]) : '';
  const busy = !!(U.cc || (S.tool && S.tool !== 'sel') || (U.ln && U.ln.p)); m.innerHTML = (busy ? `<button data-rm="enter">↵ Enter (จบคำสั่ง) <small>Enter</small></button><button data-rm="esc">✕ เคลียร์คำสั่ง (Cancel) <small>Esc</small></button><hr>` : '') + (rep ? `<button data-rm="rep">↻ ซ้ำคำสั่ง ${esc(String(rep).toUpperCase())} <small>Enter</small></button>` : '') + `<button data-rm="undo">↶ ย้อนกลับ (Undo) <small>Ctrl+Z</small></button><button data-rm="redo">↷ ทำซ้ำ (Redo) <small>Ctrl+Y</small></button>` + (has ? '<hr>' + [['MOVE', '✥ ย้าย (Move)'], ['COPY', '⧉ คัดลอก (Copy)'], ['MIRROR', '⇋ สะท้อน (Mirror)'], ['ROTATE', '⟲ หมุน (Rotate)'], ['SCALE', '⤢ ย่อ/ขยาย (Scale)'], ['ARRAY', '▦ ทำซ้ำ (Array)']].map(([k, l]) => `<button data-rm="${k}">${l}</button>`).join('') + '<button data-rm="del">🗑 ลบ (Erase) <small>Del</small></button>' : '') + (has ? '<button data-rm="prop">⊞ คุณสมบัติ (Properties) <small>Ctrl+1</small></button>' : '') + (busy ? '' : '<hr><button data-rm="none">✕ ยกเลิกการเลือก <small>Esc</small></button>');
  m.hidden = false; const W = m.offsetWidth || 200, H = m.offsetHeight || 240; m.style.left = Math.min(x, innerWidth - W - 6) + 'px'; m.style.top = Math.min(y, innerHeight - H - 6) + 'px';
}
function escAll(quiet) {
  const had = !!(U.cc || S.tool || (U.ss || []).length || U.sel || U.moveS || U.pickStart);
  if (U.cc) { U.cc = null; U.ccM = null; } if (U.ln && U.ln.p) lnEnd();
  Object.assign(U, { start: null, connA: null, dimPts: [], dimArc: null, dimBase: null, chainOff: null, dimAuto: null, scaleRef: null, protRef: null, balP: null, libP: null, txtPos: null, txtSel: null, pickStart: false, pickRefP: null, moveS: false, selOp: null, ss: [], sel: null, trk: [], win: null, mSrc: null, hover: null, hoverK: null, hoverL: null, q: null });
  if (U.comp) { U.comp.c = null; U.comp.pts = []; } if (U.fil) U.fil.l1 = null; if (U.ldr) U.ldr = { p: null, q: null }; if (U.ell) U.ell.c = null; if (U.dimG) U.dimG = { l: [] };
  S.tool = null; S.shield = false; const m = ROOT.querySelector('.dt-rmenu'); if (m) m.hidden = true; ROOT.querySelectorAll('.dt-ribbon .ddm').forEach(x => x.hidden = true);
  if (had && !quiet) cmdEcho('*Cancel*'); renderAll(); return had;
}
function enterEnd() {
  if (U.cc) { ccEnter(); return; } if (S.tool === 'line' && U.ln && U.ln.p) { lnEnd(); return; }
  if (S.tool && S.tool !== 'sel') { escAll(true); cmdEcho('(Enter) จบคำสั่ง', 'Command:'); return; }
  if (U.lastRb) { cmdEcho('Command: (Enter) ซ้ำคำสั่ง'); ccRepeat(); }
}
function ccRepeat() { if (U.lastRb) rbDo(U.lastRb[0], U.lastRb[1]); }
function setupCC() {
  ROOT.addEventListener('contextmenu', e => { if (!S || !e.target.closest || !e.target.closest('svg.board')) return; e.preventDefault(); if (S.finished) return; rMenu(e.clientX, e.clientY); });
  document.addEventListener('keydown', e => {
    if (!S || !ROOT.isConnected || ROOT.querySelector('.dt-modal:not([hidden])')) return; const t = e.target; const inInp = t && t.matches && (t.matches('input,textarea,select') || t.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === '1') { e.preventDefault(); propToggle(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y' || e.key === 'Y')) { if (inInp && t.id !== 'dtCmd' && t.id !== 'dtCC') return; if (inInp && t.value) return; e.preventDefault(); histGo((e.key === 'y' || e.key === 'Y' || e.shiftKey) ? 1 : -1); return; }
    if (inInp && e.key === 'Escape' && (!t.isConnected || ROOT.contains(t))) { if (t.id === 'dtCmd') t.value = ''; t.blur(); escAll(); return; }
    if (inInp || e.ctrlKey || e.metaKey || e.altKey) return;
    if (t && t.matches && t.matches('button,a,summary')) { if (e.key === 'Enter' || e.key === ' ') return; }
    if (e.key === 'Escape') { escAll(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (eraseSS()) e.preventDefault(); return; }
    if (e.key === 'Enter' || e.key === ' ') { if (S.finished) return; e.preventDefault(); enterEnd(); }
  });
}


/* ---------------- v27: Properties palette, Hatch/Fill by area, crosshair ---------------- */
const S0p = () => (TK && TK.starts && TK.starts[0] ? TK.starts[0].p : [0, 0]);
const PCOL = ['#000000', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#3949ab', '#8e24aa', '#6d4c41', '#9e9e9e', '#ffffff'];
function propObjs() { const L = ssObjs(); if (L.length) return L; const o = selObj(); if (o) return [o]; const x = (S.tool === 'text' || S.tool === 'sel' || !S.tool) && txtObj(); return x ? [x] : []; }
/* re-create an object with new geometry or properties so it is graded again */
function reAdd(o, g, pr) {
  pr = pr || {}; const kl = S.lt, kp = S.pencil; const t = pr.t || o.t, pen = pr.pen || o.pen; let n = null;
  S.lt = t; S.pencil = pen;
  try {
    if (o.a) { const a = g && g.a || o.a, b = g && g.b || o.b; if (dist(a, b) < .05) { info('เส้นสั้นเกินไป', ''); return null; } o.del = true; n = addLine(rd3(a), rd3(b), o.how); }
    else if (o.rx != null) { o.del = true; n = makeEll({ c: g && g.c || o.c, rx: g && g.rx || o.rx, ry: g && g.ry || o.ry, rot: g && g.rot != null ? g.rot : o.rot, R: o.iso && g && g.rx ? o.iso * g.rx / o.rx : o.iso, t0: eT0(o), t1: eT1(o) }, t, pen); }
    else if (o.r != null) { const c = g && g.c || o.c, r = g && g.r || o.r; let a0 = g && g.a0 != null ? g.a0 : o.a0, a1 = g && g.a1 != null ? g.a1 : o.a1; if (o.a1 - o.a0 >= 359.5) { a0 = 0; a1 = 360; } else { a0 = Math.round(nang(a0) * 1000) / 1000; a1 = Math.round(nang(a1) * 1000) / 1000; while (a1 <= a0) a1 += 360; }
      if (!(r > 0)) { info('รัศมีต้องมากกว่า 0', ''); return null; } o.del = true; n = mkArcFrom({ ...o, t, pen }, c, r, a0, a1); }
  } finally { S.lt = kl; S.pencil = kp; }
  if (n) { if (o.layer && !pr.t) n.layer = o.layer; if (o.col) n.col = o.col; }
  return n;
}
function propApply(k, v) {
  const L = propObjs(); if (!L.length || S.finished) return; const S0 = S0p(); const out = [];
  const nv = num(v);
  batch(() => {
    for (const o of L) {
      if (k === 'layer') { o.layer = v; out.push(o); continue; }
      if (k === 'col') { if (v === 'bylayer') delete o.col; else o.col = v; out.push(o); continue; }
      if (o.txt != null) { if (k === 'txt') { const t = String(v).trim().slice(0, 80); if (t) o.txt = t; } else if (k === 'h' && nv > 0) o.h = nv; else if (k === 'x' && !isNaN(nv)) o.p = [S0[0] + nv, o.p[1]]; else if (k === 'y' && !isNaN(nv)) o.p = [o.p[0], S0[1] + nv]; out.push(o); continue; }
      if (k === 't' || k === 'pen') { if (k === 't' && o.t === v) { out.push(o); continue; } const pr = k === 't' ? { t: v, pen: easy() ? CFG.pencil[v] : o.pen } : { pen: v }; const n = reAdd(o, null, pr); out.push(n || o); continue; }
      if (isNaN(nv)) { out.push(o); continue; }
      let g = null;
      if (o.a) { const a = o.a.slice(), b = o.b.slice(); const len = dist(a, b), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (k === 'ax') a[0] = S0[0] + nv; else if (k === 'ay') a[1] = S0[1] + nv; else if (k === 'bx') b[0] = S0[0] + nv; else if (k === 'by') b[1] = S0[1] + nv;
        else if (k === 'len' && nv > 0) { b[0] = a[0] + nv * Math.cos(ang); b[1] = a[1] + nv * Math.sin(ang); }
        else if (k === 'ang') { b[0] = a[0] + len * Math.cos(nv * D2R); b[1] = a[1] + len * Math.sin(nv * D2R); }
        g = { a, b }; }
      else if (o.rx != null) { if (k === 'cx') g = { c: [S0[0] + nv, o.c[1]] }; else if (k === 'cy') g = { c: [o.c[0], S0[1] + nv] }; else if (k === 'rx' && nv > 0) g = { rx: nv / 2 }; else if (k === 'ry' && nv > 0) g = { ry: nv / 2 }; else if (k === 'rot') g = { rot: nang(nv) % 180 }; }
      else if (o.r != null) { if (k === 'cx') g = { c: [S0[0] + nv, o.c[1]] }; else if (k === 'cy') g = { c: [o.c[0], S0[1] + nv] }; else if (k === 'r' && nv > 0) g = { r: nv }; else if (k === 'd' && nv > 0) g = { r: nv / 2 }; else if (k === 'a0') g = { a0: nv, a1: nv + (o.a1 - o.a0) }; else if (k === 'a1') g = { a1: nv }; }
      if (g) { const n = reAdd(o, g); out.push(n || o); } else out.push(o);
    }
  });
  const ids = out.filter(Boolean).map(o => o.id); U.ss = ids; U.sel = ids.length === 1 && out[0].txt == null ? ids[0] : null; if (ids.length === 1 && out[0].txt != null) U.txtSel = ids[0];
  const bad = out.filter(o => o && o.err && !o.err.soft).length; if (bad) info('แก้ไขแล้ว แต่ไม่ตรงแบบ', 'วัตถุที่แก้เป็นสีแดง ตรวจค่าที่พิมพ์อีกครั้ง'); renderAll();
}
function propPanel() {
  const L = propObjs(); const P = ROOT.querySelector('#dtProp'); if (!P) return;
  if (!L.length || S.finished || !U.propOn) { P.hidden = true; return; } P.hidden = false;
  const S0 = S0p(); const one = L.length === 1 ? L[0] : null; const same = f => { const v = f(L[0]); return L.every(o => f(o) === v) ? v : null; };
  const kind = o => o.a ? 'เส้นตรง (Line)' : o.txt != null ? 'ข้อความ (Text)' : o.rx != null ? 'วงรี (Ellipse)' : o.a1 - o.a0 >= 359.5 ? 'วงกลม (Circle)' : 'ส่วนโค้ง (Arc)';
  const inp = (k, v, lab, ro) => `<label><span>${lab}</span><input data-pk="${k}" type="text" data-calc="1" value="${esc(v == null ? '' : String(v))}" ${ro ? 'readonly tabindex="-1" class="ro"' : ''}></label>`;
  const r2 = v => Math.round(v * 100) / 100;
  ensureLayers(); const geomL = L.filter(o => o.txt == null);
  let h = `<div class="ph"><b>คุณสมบัติ</b> <small>Properties</small><span class="sp"></span><button data-pa="close" title="ปิด (Ctrl+1 เปิดใหม่)">✕</button></div><div class="pk">${one ? kind(one) : `เลือก ${L.length} ชิ้น`}</div><h5>ทั่วไป (General)</h5><div class="pg">`;
  if (geomL.length) {
    const t = same(o => o.t); h += `<label><span>ชนิดเส้น</span><select data-pk="t">${t == null ? '<option value="">*หลายชนิด*</option>' : ''}${['cons', 'vis', 'hid', 'cen'].concat(TK.asm ? ['thin'] : []).map(k => `<option value="${k}" ${t === k ? 'selected' : ''}>${LT[k].th}</option>`).join('')}</select></label>`;
    const pn = same(o => o.pen); h += `<label><span>ดินสอ</span><select data-pk="pen">${pn == null ? '<option value="">*หลายแบบ*</option>' : ''}${['2H', 'H', 'HB'].map(k => `<option value="${k}" ${pn === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>`;
  }
  const ly = same(o => o.layer || autoLayer(o)); h += `<label><span>เลเยอร์</span><select data-pk="layer">${ly == null ? '<option value="">*หลายเลเยอร์*</option>' : ''}${S.layers.map(l => `<option value="${esc(l.id)}" ${ly === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>`;
  const cl = same(o => o.col || 'bylayer'); h += `<div class="pcol"><span>สี</span><button data-pc="bylayer" aria-pressed="${cl === 'bylayer'}" title="ตามเลเยอร์ (ByLayer)">ByLayer</button>${PCOL.slice(0, 10).map(c => `<button data-pc="${c}" aria-pressed="${cl === c}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" data-pk="col" value="${cl && cl !== 'bylayer' ? cl : '#000000'}" title="เลือกสีอื่น"></div></div>`;
  if (one) {
    h += '<h5>รูปทรง (Geometry) · พิกัดนับจากจุด S</h5><div class="pg g2">';
    if (one.a) { const d = sub(one.b, one.a); h += inp('ax', r2(one.a[0] - S0[0]), 'จุดเริ่ม X') + inp('ay', r2(one.a[1] - S0[1]), 'จุดเริ่ม Y') + inp('bx', r2(one.b[0] - S0[0]), 'จุดปลาย X') + inp('by', r2(one.b[1] - S0[1]), 'จุดปลาย Y') + inp('len', r2(Math.hypot(d[0], d[1])), 'ความยาว') + inp('ang', r2(nang(Math.atan2(d[1], d[0]) / D2R)), 'มุม °') + inp('dx', r2(d[0]), 'ΔX', 1) + inp('dy', r2(d[1]), 'ΔY', 1); }
    else if (one.txt != null) h += `<label class="w"><span>ข้อความ</span><input data-pk="txt" type="text" value="${esc(one.txt)}"></label>` + inp('h', one.h, 'ความสูง mm') + inp('x', r2(one.p[0] - S0[0]), 'X') + inp('y', r2(one.p[1] - S0[1]), 'Y');
    else if (one.rx != null) h += inp('cx', r2(one.c[0] - S0[0]), 'ศูนย์กลาง X') + inp('cy', r2(one.c[1] - S0[1]), 'ศูนย์กลาง Y') + inp('rx', r2(one.rx * 2), 'แกนยาว') + inp('ry', r2(one.ry * 2), 'แกนสั้น') + inp('rot', r2(one.rot), 'หมุน °');
    else { const full = one.a1 - one.a0 >= 359.5; h += inp('cx', r2(one.c[0] - S0[0]), 'ศูนย์กลาง X') + inp('cy', r2(one.c[1] - S0[1]), 'ศูนย์กลาง Y') + inp('r', r2(one.r), 'รัศมี R') + inp('d', r2(one.r * 2), 'Ø') + (full ? inp('cir', r2(2 * Math.PI * one.r), 'เส้นรอบวง', 1) + inp('area', r2(Math.PI * one.r * one.r), 'พื้นที่ mm²', 1) : inp('a0', r2(one.a0), 'มุมเริ่ม °') + inp('a1', r2(nang(one.a1)), 'มุมจบ °') + inp('al', r2(objLen(one)), 'ยาวตามโค้ง', 1)); }
    h += '</div>';
  }
  h += `<p class="ph2">พิมพ์ค่าใหม่แล้วกด Enter · วัตถุที่แก้จะถูกตรวจใหม่ · Esc = ยกเลิกการเลือก</p>`;
  const act = document.activeElement; const keep = act && P.contains(act) ? act.dataset.pk : null; P.innerHTML = h; if (keep) { const i = P.querySelector(`[data-pk="${keep}"]`); if (i) i.focus(); }
}
function setupProp() {
  const P = ROOT.querySelector('#dtProp'); if (!P) return; U.propOn = LS.get('dt-prop', 1) ? 1 : 0;
  P.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.dataset.pk && t.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); propApply(t.dataset.pk, t.value); } else if (e.key === 'Escape') { e.stopPropagation(); t.blur(); escAll(); } });
  P.addEventListener('change', e => { const t = e.target; if (!t.dataset.pk || t.readOnly) return; if (t.tagName === 'SELECT' && t.value) propApply(t.dataset.pk, t.value); else if (t.type === 'color') propApply('col', t.value); });
  P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pa === 'close') { propToggle(false); return; } if (b.dataset.pc) propApply('col', b.dataset.pc); });
  P.addEventListener('pointerdown', e => e.stopPropagation());
}
function propToggle(on) { U.propOn = on == null ? !U.propOn : on; LS.set('dt-prop', U.propOn ? 1 : 0); if (U.propOn && !propObjs().length) info('หน้าต่างคุณสมบัติ (Properties)', 'เลือกเส้นหรือวัตถุ หน้าต่างนี้จะแสดงพิกัด ความยาว รัศมี ชนิดเส้น ดินสอ เลเยอร์ และสี ให้แก้ไขได้'); propPanel(); updateRibbon(); }
/* ----- boundary detection for HATCH / FILL ----- */
function regionSegs() {
  const E = [];
  for (const l of liveV(S.lines)) E.push([l.a, l.b]);
  for (const a of liveV(S.arcs)) { const P = objPts(a); for (let i = 1; i < P.length; i++) E.push([P[i - 1], P[i]]); }
  for (const e of liveV(S.ells || [])) { const t0 = eT0(e), t1 = eT1(e), n = Math.max(12, Math.ceil((t1 - t0) / 6)); let q0 = ellPt(e, t0); for (let i = 1; i <= n; i++) { const q = ellPt(e, t0 + (t1 - t0) * i / n); E.push([q0, q]); q0 = q; } }
  return E.filter(s => dist(s[0], s[1]) > 1e-4);
}
function findRegion(p) {
  const segs = regionSegs(); if (!segs.length) return null;
  // split at intersections
  const cuts = segs.map(() => [0, 1]);
  for (let i = 0; i < segs.length; i++) { const [a, b] = segs[i]; const r = sub(b, a); const bx0 = Math.min(a[0], b[0]) - 1e-6, bx1 = Math.max(a[0], b[0]) + 1e-6, by0 = Math.min(a[1], b[1]) - 1e-6, by1 = Math.max(a[1], b[1]) + 1e-6;
    for (let j = i + 1; j < segs.length; j++) { const [c, d] = segs[j]; if (Math.max(c[0], d[0]) < bx0 || Math.min(c[0], d[0]) > bx1 || Math.max(c[1], d[1]) < by0 || Math.min(c[1], d[1]) > by1) continue; const s2 = sub(d, c); const den = crs(r, s2); if (Math.abs(den) < 1e-12) continue; const t = crs(sub(c, a), s2) / den, u = crs(sub(c, a), r) / den; if (t > -1e-7 && t < 1 + 1e-7 && u > -1e-7 && u < 1 + 1e-7) { cuts[i].push(Math.max(0, Math.min(1, t))); cuts[j].push(Math.max(0, Math.min(1, u))); } } }
  const V = [], VK = new Map(); const vid = q => { const k = Math.round(q[0] * 200) + ',' + Math.round(q[1] * 200); let i = VK.get(k); if (i == null) { i = V.length; V.push({ p: q, out: [] }); VK.set(k, i); } return i; };
  const HE = [];
  segs.forEach(([a, b], i) => { const ts = [...new Set(cuts[i].map(t => Math.round(t * 1e6) / 1e6))].sort((x, y) => x - y); for (let k = 1; k < ts.length; k++) { const p1 = add(a, mul(sub(b, a), ts[k - 1])), p2 = add(a, mul(sub(b, a), ts[k])); const u = vid(p1), v = vid(p2); if (u === v) continue; if (V[u].out.some(h => HE[h].v === v)) continue; const h1 = HE.length; HE.push({ u, v }); HE.push({ u: v, v: u }); V[u].out.push(h1); V[v].out.push(h1 + 1); } });
  if (!HE.length) return null;
  for (const h of HE) { const a = V[h.u].p, b = V[h.v].p; h.ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  // ray to +x: nearest crossing edge
  let best = null, bx = Infinity;
  for (let i = 0; i < HE.length; i += 2) { const a = V[HE[i].u].p, b = V[HE[i].v].p; if ((a[1] > p[1]) === (b[1] > p[1])) continue; const x = a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); if (x > p[0] && x < bx) { bx = x; best = i; } }
  if (best == null) return null;
  const walk = h0 => { const loop = []; let h = h0, n = 0; do { loop.push(V[HE[h].u].p); const e = HE[h]; const din = e.ang; let pick = null, pa = -Infinity; for (const o of V[e.v].out) { if (HE[o].v === e.u && V[e.v].out.length > 1) continue; let t = HE[o].ang - din; while (t <= -Math.PI) t += 2 * Math.PI; while (t > Math.PI) t -= 2 * Math.PI; if (t > pa) { pa = t; pick = o; } } if (pick == null) return null; h = pick; if (++n > 20000) return null; } while (h !== h0); return loop; };
  const e0 = HE[best]; const a = V[e0.u].p, b = V[e0.v].p; const h0 = crs(sub(b, a), sub(p, a)) > 0 ? best : best + 1;
  const loop = walk(h0); if (!loop || loop.length < 3) return null;
  let ar = 0; for (let i = 0; i < loop.length; i++) ar += crs(loop[i], loop[(i + 1) % loop.length]); if (ar <= 0 || !pip(p, [loop])) return null;
  // islands: closed circles/ellipses inside the boundary that do not contain p
  const holes = [];
  for (const o of [...liveV(S.arcs), ...liveV(S.ells || [])]) { if (o.r != null ? o.a1 - o.a0 < 359.5 : !eFull(o)) continue; const P = objPts(o); if (P.every(q => pip(q, [loop])) && !pip(p, [P]) && !loop.some(q => pip(q, [P]))) holes.push(P); }
  return { loops: [loop.map(rd3), ...holes.map(h => h.map(rd3))], area: Math.abs(ar) / 2 };
}
const HPAT = { gen: ['ทั่วไป/เหล็กหล่อ', 'ANSI31'], steel: ['เหล็ก', 'ANSI32'], nm: ['อโลหะ/พลาสติก/ยาง', 'ANSI37'], cu: ['ทองแดง/ทองเหลือง', 'ANSI33'], al: ['อะลูมิเนียม', 'ANSI38'], conc: ['คอนกรีต', 'AR-CONC'], sand: ['ทราย/ดิน', 'AR-SAND'], wood: ['ไม้', 'WOOD'], solid: ['ทึบ (Solid)', 'SOLID'] };
function patDef(f) {
  const id = 'hp_' + f.id, sp = Math.max(.5, f.sc || 3), col = f.col || '#000', w = .18; const base = ['gen', 'steel', 'cu', 'al', 'nm'].includes(f.pat) ? 45 : 0; const tr = `patternTransform="rotate(${f2(-(base + (+f.ang || 0)))})"`; const L = (y, extra = '') => `<path d="M0 ${f2(y)}H${f2(sp * 4)}" stroke="${col}" stroke-width="${w}"${extra}/>`;
  if (f.pat === 'solid') return ''; let body = '', W = sp * 4, H = sp;
  if (f.pat === 'gen') body = L(0);
  else if (f.pat === 'steel') { H = sp * 1.6; body = L(0) + L(sp * .35); }
  else if (f.pat === 'nm') { W = sp; body = `<path d="M0 0H${f2(sp)}M0 0V${f2(sp)}" stroke="${col}" stroke-width="${w}"/>`; }
  else if (f.pat === 'cu') { H = sp * 2; body = L(0) + L(sp, ` stroke-dasharray="${f2(sp * .9)} ${f2(sp * .35)}"`); }
  else if (f.pat === 'al') { H = sp * 2; body = L(0) + L(sp * .3); }
  else if (f.pat === 'conc') { W = sp * 2; H = sp * 2; body = `<g fill="${col}" stroke="none"><circle cx="${f2(sp * .3)}" cy="${f2(sp * .4)}" r="${f2(sp * .07)}"/><circle cx="${f2(sp * 1.3)}" cy="${f2(sp * 1.1)}" r="${f2(sp * .06)}"/><circle cx="${f2(sp * .8)}" cy="${f2(sp * 1.6)}" r="${f2(sp * .05)}"/></g><path d="M${f2(sp * .9)} ${f2(sp * .2)}l${f2(sp * .4)} ${f2(sp * .25)}l${f2(-sp * .45)} ${f2(sp * .15)}z M${f2(sp * .15)} ${f2(sp * 1.2)}l${f2(sp * .35)} ${f2(-sp * .2)}l${f2(sp * .05)} ${f2(sp * .4)}z" fill="none" stroke="${col}" stroke-width="${w}"/>`; }
  else if (f.pat === 'sand') { W = sp; H = sp; body = `<g fill="${col}"><circle cx="${f2(sp * .2)}" cy="${f2(sp * .3)}" r="${f2(sp * .05)}"/><circle cx="${f2(sp * .7)}" cy="${f2(sp * .15)}" r="${f2(sp * .04)}"/><circle cx="${f2(sp * .55)}" cy="${f2(sp * .7)}" r="${f2(sp * .05)}"/><circle cx="${f2(sp * .1)}" cy="${f2(sp * .85)}" r="${f2(sp * .04)}"/></g>`; }
  else if (f.pat === 'wood') { W = sp * 4; H = sp; body = `<path d="M0 ${f2(sp * .5)}C${f2(sp)} ${f2(sp * .2)},${f2(sp * 2)} ${f2(sp * .8)},${f2(sp * 4)} ${f2(sp * .5)}" fill="none" stroke="${col}" stroke-width="${w}"/>`; }
  return `<pattern id="${id}" width="${f2(W)}" height="${f2(H)}" patternUnits="userSpaceOnUse" ${tr}>${body}</pattern>`;
}
function fillSVG(f) { const d = f.loops.map(L => 'M' + L.map(P).join('L') + 'Z').join(''); const solid = f.pat === 'solid'; return `<path class="fillr" data-col="${solid ? f.col : ''}" d="${d}" fill-rule="evenodd" fill="${solid ? f.col : `url(#hp_${f.id})`}" fill-opacity="${solid ? (f.op || 60) / 100 : 1}" stroke="none"/>`; }
function fillsSVG() { const F = live(S.fills || []); if (!F.length) return ''; return `<defs>${F.map(patDef).join('')}</defs>` + F.map(fillSVG).join(''); }
function doFillAt(p, C) {
  const R = findRegion(p); if (!R) { info('ไม่พบพื้นที่ปิด (No closed boundary)', 'แตะข้างในพื้นที่ที่มีเส้นล้อมรอบครบทุกด้าน ถ้าขอบมีช่องว่าง ให้ต่อเส้นให้ชนกันก่อน (ใช้ OSNAP ปลายเส้น/จุดตัด)'); return; }
  const o = C.o; const f = { id: ccId('f'), loops: R.loops, pat: C.c === 'FILL' ? 'solid' : o.pat || 'gen', ang: num(o.ang || '0') || 0, sc: num(o.sc || '3') || 3, col: C.c === 'FILL' ? o.col || '#90caf9' : o.hcol || '#000000', op: num(o.op || '60') || 60, at: S.n };
  (S.fills ||= []).push(f); bump(); good(C.c === 'FILL' ? 'ลงสีแล้ว ✓ (Fill)' : `ใส่ลาย${HPAT[f.pat][0]}แล้ว ✓ (Hatch ${HPAT[f.pat][1]})`, `พื้นที่ ${f3(R.area)} mm²${R.loops.length > 1 ? ' · เว้นรู ' + (R.loops.length - 1) + ' รู' : ''} · แตะพื้นที่อื่นต่อได้ · Enter = จบ`);
}
function fillAt(p) { const F = live(S.fills || []); for (let i = F.length - 1; i >= 0; i--) if (pip(p, F[i].loops)) return F[i]; return null; }
/* ----- crosshair + coordinate readout ----- */
const XH_T = t => !t || ['line', 'cc', 'comp', 'ell', 'proj', 'text', 'dim', 'ldr', 'lib', 'sel', 'erase', 'fil', 'match', 'conn', 'hatch', 'bal'].includes(t);
function xhDraw(p) {
  const g = svg && svg.querySelector('.gxh'); if (!g) return; const on = !!(p && S && aid().xh && XH_T(S.tool) && !S.finished); svg.classList.toggle('xhon', on); if (!p || !S || !aid().xh || !XH_T(S.tool) || S.finished) { g.innerHTML = ''; return; }
  const v = U.view, k = U.k || .3; const q = U.hover || p; const L = [];
  const ax = isoOn() ? ISOAX[aid().ipl || 'T'] : [0, 90];
  for (const a of ax) { const u = [Math.cos(a * D2R), Math.sin(a * D2R)]; const c = clipLn ? clipLn(q, u, v.x, -v.y - v.h, v.x + v.w, -v.y) : null; if (c) L.push(`M${P(c[0])}L${P(c[1])}`); }
  const pb = k * 4; const S0 = S0p();
  let tip = `X ${f3(q[0] - S0[0])}  Y ${f3(q[1] - S0[1])}`; const B = S.tool === 'line' && U.ln && U.ln.p ? U.ln.p : (U.cc && ccBase());
  if (B) { const d = sub(q, B); tip = `${f3(Math.hypot(d[0], d[1]))} < ${f3(nang(Math.atan2(d[1], d[0]) / D2R))}°`; }
  g.innerHTML = `<path class="xh" d="${L.join('')}"/><rect class="xhp" x="${f2(q[0] - pb)}" y="${f2(-q[1] - pb)}" width="${f2(pb * 2)}" height="${f2(pb * 2)}"/>` + (U.xhTip !== false ? `<g transform="translate(${f2(q[0] + k * 14)} ${f2(-q[1] + k * 26)})"><rect class="xht" x="0" y="${f2(-k * 13)}" width="${f2(tip.length * k * 6.2 + k * 10)}" height="${f2(k * 17)}" rx="${f2(k * 3)}"/><text class="xhtt" x="${f2(k * 5)}" y="0" style="font-size:${f2(k * 11)}px">${esc(tip)}</text></g>` : '');
}

/* ---------------- drafting aids: GRID / SNAP / ORTHO / POLAR / OSNAP / OTRACK ---------------- */
const OSK = { end: ['□', 'ปลายเส้น', 'Endpoint'], mid: ['△', 'กึ่งกลาง', 'Midpoint'], int: ['✕', 'จุดตัด', 'Intersection'], cen: ['◯', 'จุดศูนย์กลาง', 'Center'], qua: ['◇', 'จุดควอดแรนต์', 'Quadrant'], tan: ['⌒', 'จุดสัมผัส', 'Tangent'], per: ['⊥', 'ตั้งฉาก', 'Perpendicular'], nea: ['⧗', 'ใกล้สุดบนเส้น', 'Nearest'] };
const AID0 = { gsp: 5, snap: 0, ssp: 1, ortho: 0, polar: 1, pinc: 15, osnap: 1, os: { end: 1, mid: 1, int: 1, cen: 1, qua: 1, tan: 1, per: 1, nea: 0 }, otrack: 0, xh: 1 };
const FREE_T = ['line', 'proj', 'text', 'lib', 'ldr', 'cc'];
function aid() { if (!U.aid) { const o = LS.get('dt-aid2', null) || {}; U.aid = { ...AID0, ...o, os: { ...AID0.os, ...(o.os || {}) } }; } return U.aid; }
function saveAid() { LS.set('dt-aid2', U.aid); }
const rd3 = q => [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000];
const aStep = () => aid().snap ? aid().ssp : .5;
const rStep = v => { const st = aStep(); return Math.round(Math.round(v / st) * st * 1000) / 1000; };
const inArcR = (a, t) => a.a1 - a.a0 >= 359.9 || [t, t + 360, t - 360].some(x => x >= a.a0 - .01 && x <= a.a1 + .01);
let XV = -1, XC = [];
function extraPts() {
  if (XV === S.n) return XC; const P = [];
  for (const l of live(S.lines)) P.push({ p: rd3(mul(add(l.a, l.b), .5)), k: 'mid' });
  for (const a of live(S.arcs)) { if (a.a1 - a.a0 < 359.9) P.push({ p: rd3(arcPt(a, (a.a0 + a.a1) / 2)), k: 'mid' }); for (const d of [0, 90, 180, 270]) if (inArcR(a, d)) P.push({ p: rd3(arcPt(a, d)), k: 'qua' }); }
  XV = S.n; XC = P; return P;
}
function dynPts(p, r, base, nea) {
  const out = [];
  if (!nea && base) { for (const l of live(S.lines)) { const L = dist(l.a, l.b); if (L < .01) continue; const u = nrm(sub(l.b, l.a)); const t = dot(sub(base, l.a), u); if (t < -.01 || t > L + .01) continue; const f = add(l.a, mul(u, t)); if (dist(f, base) > .05 && dist(f, p) < r) out.push({ p: rd3(f), k: 'per' }); }
    for (const a of live(S.arcs)) { const v = sub(base, a.c); if (len(v) < .01) continue; const u = nrm(v); for (const sg of [1, -1]) { const f = add(a.c, mul(u, sg * a.r)); const t = nang(Math.atan2(f[1] - a.c[1], f[0] - a.c[0]) / D2R); if (inArcR(a, t) && dist(f, p) < r) out.push({ p: rd3(f), k: 'per' }); } } }
  if (nea) { for (const l of live(S.lines)) { const L = dist(l.a, l.b); if (L < .01) continue; const u = nrm(sub(l.b, l.a)); const t = Math.max(0, Math.min(L, dot(sub(p, l.a), u))); const f = add(l.a, mul(u, t)); if (dist(f, p) < r) out.push({ p: rd3(f), k: 'nea' }); }
    for (const a of live(S.arcs)) { const v = sub(p, a.c); if (len(v) < .01) continue; const f = add(a.c, mul(nrm(v), a.r)); const t = nang(Math.atan2(v[1], v[0]) / D2R); if (inArcR(a, t) && dist(f, p) < r) out.push({ p: rd3(f), k: 'nea' }); } }
  return out;
}
function nearestSnap(p, r, base) {
  const A = aid(); const free = !S.tool || FREE_T.includes(S.tool);
  if (base === undefined && S.tool === 'line' && U.ln && U.ln.p) base = U.ln.p;
  let best = null, bd = r; const take = (arr, all) => { for (const q of arr) { if (!all && OSK[q.k] && !A.os[q.k]) continue; const d = dist(q.p, p); if (d < bd) { bd = d; best = q; } } };
  if (!free || A.osnap) { take(snapPoints()); take(extraPts()); if (A.os.per) take(dynPts(p, r, base)); if (!best && A.os.nea) take(dynPts(p, r, base, 1)); }
  if (!best && !free) { bd = r; take(snapPoints(), 1); take(extraPts(), 1); }
  return best;
}
function trkAdd(q) { if (!aid().otrack || !q || !OSK[q.k] && q.k !== 'start' && q.k !== 'mark') return; const T = U.trk || (U.trk = []); if (T.some(x => dist(x, q.p) < .01)) return; T.push(q.p); if (T.length > 4) T.shift(); }
const ISOAX = { T: [30, 150], R: [30, 90], L: [150, 90] };
const isoOn = () => !!(aid().iso);
const isoMode = () => isoOn() || (S && S.kind === 'iso');
function angList() { const A = aid(); if (A.ortho && isoOn()) { const [a, b] = ISOAX[A.ipl || 'T']; return [a, a + 180, b, b + 180].map(nang).sort((x, y) => x - y); } if (A.ortho) return isoMode() ? [30, 90, 150, 210, 270, 330] : [0, 90, 180, 270]; if (A.polar) { const o = []; for (let a = 0; a < 360 - 1e-6; a += A.pinc) o.push(Math.round(a * 100) / 100); if (isoMode()) for (const x of [30, 90, 150, 210, 270, 330]) if (!o.includes(x)) o.push(x); return o; } return null; }
function trkAngs() { const A = aid(); const o = A.polar && !A.ortho ? angList().filter(a => a < 180) : []; for (const x of (isoMode() ? [90, 30, 150] : [0, 90])) if (!o.includes(x)) o.push(x); return o; }
function aim(p, r, base) {
  const A = aid(); const free = !S.tool || FREE_T.includes(S.tool);
  const q = nearestSnap(p, r, base); if (q) return { p: q.p, k: q.k };
  if (A.otrack && (U.trk || []).length + (base ? 1 : 0)) {
    const T = (U.trk || []).slice(); if (base && !T.some(x => dist(x, base) < .01)) T.push(base); const L = [];
    for (const o of T) for (const a of trkAngs()) { const u = [Math.cos(a * D2R), Math.sin(a * D2R)]; const t = dot(sub(p, o), u); const f = add(o, mul(u, t)); const d = dist(f, p); if (d < r * .8 && Math.abs(t) > r * .5) L.push({ o, u, a, t, d }); }
    let best = null, bd = r * 1.2;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A1 = L[i], B1 = L[j]; if (dist(A1.o, B1.o) < .01) continue; const den = crs(A1.u, B1.u); if (Math.abs(den) < 1e-6) continue; const s1 = crs(sub(B1.o, A1.o), B1.u) / den; const X = add(A1.o, mul(A1.u, s1)); const d = dist(X, p); if (d < bd) { bd = d; best = { p: rd3(X), k: 'trk', L: [A1, B1] }; } }
    if (best) return best;
    if (L.length) { L.sort((a, b) => a.d - b.d); const l = L[0]; return { p: rd3(add(l.o, mul(l.u, rStep(l.t)))), k: 'trk', L: [l] }; }
  }
  if (A.snap && isoOn()) { const g = A.ssp, c = Math.cos(30 * D2R); const i = Math.round((p[0] - 10) / (g * c)); const x = 10 + i * g * c; const j = Math.round((p[1] - 10 - i * g * .5) / g); return { p: rd3([x, 10 + i * g * .5 + j * g]), k: 'grid' }; }
  return { p: [rStep(p[0]), rStep(p[1])], k: A.snap ? 'grid' : null };
}
function aidMarker(h, k, r) {
  const x = f2(h[0]), y = f2(-h[1]), m = r * 2, M = f2(m), M2 = f2(2 * m);
  let g = '';
  if (k === 'end' || k === 'start' || k === 'mark') g = `<rect class="osm" x="${f2(h[0] - m)}" y="${f2(-h[1] - m)}" width="${M2}" height="${M2}"/>`;
  else if (k === 'mid') g = `<path class="osm" d="M${x} ${f2(-h[1] - m * 1.15)}l${f2(m * 1.15)} ${f2(m * 1.9)}h${f2(-m * 2.3)}z"/>`;
  else if (k === 'int') g = `<path class="osm" d="M${f2(h[0] - m)} ${f2(-h[1] - m)}l${M2} ${M2}M${f2(h[0] + m)} ${f2(-h[1] - m)}l${f2(-2 * m)} ${M2}"/>`;
  else if (k === 'cen') g = `<circle class="osm" cx="${x}" cy="${y}" r="${M}"/>`;
  else if (k === 'qua') g = `<path class="osm" d="M${x} ${f2(-h[1] - m)}l${M} ${M}l${f2(-m)} ${M}l${f2(-m)} ${f2(-m)}z"/>`;
  else if (k === 'tan') g = `<circle class="osm" cx="${x}" cy="${y}" r="${f2(m * .8)}"/><path class="osm" d="M${f2(h[0] - m)} ${f2(-h[1] - m * .8)}h${M2}"/>`;
  else if (k === 'per') g = `<path class="osm" d="M${f2(h[0] - m)} ${f2(-h[1] - m)}V${f2(-h[1] + m)}H${f2(h[0] + m)}M${f2(h[0] - m)} ${y}H${x}V${f2(-h[1] + m)}"/>`;
  else if (k === 'nea') g = `<path class="osm" d="M${f2(h[0] - m)} ${f2(-h[1] - m)}h${M2}l${f2(-2 * m)} ${M2}h${M2}z"/>`;
  else if (k === 'trk') g = `<path class="osm trk" d="M${f2(h[0] - m * .8)} ${y}h${f2(m * 1.6)}M${x} ${f2(-h[1] - m * .8)}v${f2(m * 1.6)}"/>`;
  else if (k === 'grid') g = `<path class="osm grid" d="M${f2(h[0] - m * .6)} ${y}h${f2(m * 1.2)}M${x} ${f2(-h[1] - m * .6)}v${f2(m * 1.2)}"/>`;
  else g = `<circle class="snap" cx="${x}" cy="${y}" r="${f2(r * 1.6)}"/>`;
  return g;
}
function aidTip(h, txt, r) { return `<text class="aidtip" x="${f2(h[0] + r * 2.2)}" y="${f2(-h[1] + r * 4)}" font-size="${f2(r * 3)}">${esc(txt)}</text>`; }
function aidOverlay(r) {
  let s = ''; const A = aid();
  if (A.otrack) for (const t of (U.trk || [])) s += `<path class="trkp" d="M${f2(t[0] - r * .7)} ${f2(-t[1])}h${f2(r * 1.4)}M${f2(t[0])} ${f2(-t[1] - r * .7)}v${f2(r * 1.4)}"/>`;
  if (U.hoverL) for (const l of U.hoverL) { const a = add(l.o, mul(l.u, -400)), b = add(l.o, mul(l.u, 400)); s += `<path class="trkl" d="M${P(a)}L${P(b)}"/>`; }
  if (U.hover) { s += aidMarker(U.hover, U.hoverK, r); const k = U.hoverK; const tip = OSK[k] ? `${OSK[k][1]} (${OSK[k][2]})` : k === 'trk' ? (U.hoverL && U.hoverL.length > 1 ? 'จุดตัดเส้นเล็งตาม' : U.hoverL ? `เส้นเล็งตาม ${fmt(U.hoverL[0].a)}°` : 'เส้นเล็งตาม') : k === 'start' ? 'จุดเริ่ม S' : k === 'mark' ? 'เครื่องหมาย' : k === 'grid' ? `กริด ${fmt(U.hover[0])}, ${fmt(U.hover[1])}` : ''; if (tip && U.aidTipOn !== false) s += aidTip(U.hover, tip, r); }
  if (S.tool === 'line' && U.ln && U.ln.p && U.lnMouse && U.mouse && !U.lnExact && angList()) { const L = U.ln, a = lnHoverAng(), u = [Math.cos(a * D2R), Math.sin(a * D2R)]; const d = Math.max(0, rStep(dot(sub(U.mouse, L.p), u))); s += `<path class="trkl pol" d="M${P(L.p)}L${P(add(L.p, mul(u, 600)))}"/>` + aidTip(add(L.p, mul(u, d)), `${A.ortho ? 'Ortho' : 'Polar'}: ${fmt(d)} < ${fmt(a)}°`, r); }
  return s;
}
function renderAidBar() {
  const b = ROOT.querySelector('.dt-aid'); if (!b) return; const A = aid();
  const it = [['grid', 'GRID', 'กริด ' + fmt(A.gsp), U.grid, 'F7', 'แสดงเส้นกริด (ระยะตั้งได้ที่ ⚙)'], ['snap', 'SNAP', 'กระโดด ' + fmt(A.ssp), A.snap, 'F9', 'จุดที่แตะ/ความยาวที่ลาก กระโดดทีละระยะที่กำหนด'], ['ortho', 'ORTHO', 'เล็งแนว', A.ortho, 'F8', S && S.kind === 'iso' ? 'ล็อกทิศตามแกนไอโซเมตริก 30°/90°/150°' : 'ล็อกทิศเส้นเป็นแนวนอน/แนวตั้งเท่านั้น'], ['polar', 'POLAR', 'เล็งมุม ' + fmt(A.pinc) + '°', A.polar, 'F10', 'ดูดทิศเส้นเข้ามุมทุก ๆ ค่าที่ตั้งไว้'], ['osnap', 'OSNAP', 'เล็งตำแหน่ง', A.osnap, 'F3', 'ดูดเข้าปลายเส้น กึ่งกลาง จุดตัด ศูนย์กลาง ฯลฯ'], ['otrack', 'OTRACK', 'เส้นเล็งตาม', A.otrack, 'F11', 'ชี้ค้างที่จุด แล้วลากออกตามแนวนอน/ตั้ง/มุม จะมีเส้นประเล็งตาม']];
  b.innerHTML = it.map(([k, en, th, on, fk, tt]) => `<button data-aid="${k}" aria-pressed="${!!on}" title="${en} ${th} (${fk}) · ${tt}"><b>${en}</b><small>${th}</small></button>`).join('') + (S && S.mode === 'tut' ? `<button data-aid="hint" aria-pressed="${!U.ghostOff}" title="เส้นประสีฟ้ากะพริบ = เส้นที่ผู้ช่วยแนะนำให้เขียนต่อไป (โหมดฝึก) กดเพื่อซ่อน/แสดง"><b>HINT</b><small>เส้นนำ</small></button>` : '') + `<button data-aid="xh" aria-pressed="${!!A.xh}" title="เส้นเล็งกากบาท (Crosshair) ตามเมาส์ พร้อมพิกัด X,Y จากจุด S / ระยะ<มุม ขณะเขียนเส้น"><b>XHAIR</b><small>เส้นเล็ง</small></button><button data-aid="iso" class="iso3d" aria-pressed="${!!A.iso}" title="เขียนภาพ 3 มิติแบบไอโซเมตริก (Isometric drafting · ISODRAFT) เปิด/ปิด · ล็อกแนวตามแกน 30°/90°/150° กริดไอโซ วงกลมเป็นวงรีไอโซ · F5 สลับระนาบ"><b>3D</b><small>${A.iso ? ISOPL[A.ipl || 'T'][0].split(' ')[0] : 'ไอโซ ปิด'}</small></button>` + (A.iso ? `<button data-aid="ipl" title="สลับระนาบไอโซ (F5): บน → ซ้าย → ขวา"><b>F5</b><small>${ISOPL[A.ipl || 'T'][0].replace('ระนาบ', '').split(' ')[0]}</small></button>` : '') + `<button data-aid="set" class="set" aria-pressed="${!!U.aidSet}" title="ตั้งค่าระยะกริด ระยะกระโดดจุด มุม และชนิดจุดเล็ง (Drafting settings)">⚙</button>` + (U.aidSet ? aidPanel() : '');
}
function aidPanel() {
  const A = aid(); const sel = (k, arr, u) => `<select data-aidv="${k}">${arr.map(v => `<option value="${v}" ${+A[k] === v ? 'selected' : ''}>${fmt(v)}${u}</option>`).join('')}</select>`;
  return `<div class="dt-aidp" role="dialog" aria-label="ตั้งค่าตัวช่วยเล็ง"><h4>ตั้งค่าตัวช่วยเล็ง (Drafting Settings)</h4>
  <div class="r"><label>ระยะเส้นกริด (Grid spacing) ${sel('gsp', [1, 2, 2.5, 5, 10], ' mm')}</label><label>ระยะกระโดดจุด (Snap spacing) ${sel('ssp', [.5, 1, 2, 2.5, 5, 10], ' mm')}</label><label>มุมเล็ง (Polar increment) ${sel('pinc', [5, 7.5, 10, 15, 22.5, 30, 45, 90], '°')}</label></div>
  <h5>เล็งตำแหน่ง (Object snap)</h5><div class="r os">${Object.entries(OSK).map(([k, v]) => `<label><input type="checkbox" data-aos="${k}" ${A.os[k] ? 'checked' : ''}> <span class="sym">${v[0]}</span> ${v[1]} <i>${v[2]}</i></label>`).join('')}</div>
  <div class="r"><button class="b" data-aid="osall">เลือกทั้งหมด</button><button class="b" data-aid="osnone">ไม่เลือกเลย</button><button class="b" data-aid="reset">ค่าเริ่มต้น</button><button class="b go" data-aid="set">ปิด</button></div>
  <p class="hint">คีย์ลัด: F3 เล็งตำแหน่ง · F7 กริด · F8 เล็งแนว · F9 กระโดดจุด · F10 เล็งมุม · F11 เส้นเล็งตาม · Esc ล้างจุดเล็งตาม · เครื่องมือที่ต้องแตะจุดเดิม (วงเวียน บอกขนาด ฯลฯ) ยังดูดจุดได้เสมอ แม้ปิดเล็งตำแหน่ง</p></div>`;
}
const AIDMSG = { xh: ['เส้นเล็งกากบาท (Crosshair)', 'เส้นเล็งแนวนอน-แนวตั้งตามเมาส์ พร้อมพิกัดจากจุด S ช่วยหาจุดที่ 1 ให้ตรงแนวกับเส้นอื่น'],  snap: ['กระโดดจุด (SNAP)', 'จุดที่แตะและความยาวที่ลากจะกระโดดทีละ '], ortho: ['เล็งแนว (ORTHO)', 'ทิศของเส้นถูกล็อกเป็นแนวนอน/แนวตั้ง (ไอโซเมตริก: ตามแกน 30°/90°/150°)'], polar: ['เล็งมุม (POLAR)', 'ทิศของเส้นดูดเข้ามุมทุก ๆ '], osnap: ['เล็งตำแหน่ง (OSNAP)', 'ชี้ใกล้จุดบนชิ้นงาน จะมีสัญลักษณ์บอกชนิดจุด แล้วดูดเข้าจุดนั้น'], otrack: ['เส้นเล็งตาม (OTRACK)', 'ชี้ที่จุดบนชิ้นงานให้ขึ้นเครื่องหมาย + แล้วเลื่อนออกไปตามแนว จะมีเส้นประเล็งตาม และหาจุดตัดของเส้นเล็งสองเส้นได้'] };
function setIso(on, pl) { const A = aid(); A.iso = on ? 1 : 0; if (pl) A.ipl = pl; if (!A.ipl) A.ipl = 'T'; if (on && !A.ortho && !A.polar) A.ortho = 1; saveAid(); XV = -1; if (U.ell) U.ell.plane = A.ipl; renderStatic(); renderAll(); info(on ? 'เปิดเขียนภาพ 3 มิติ (Isometric drafting)' : 'ปิดเขียนภาพ 3 มิติ', on ? `ระนาบปัจจุบัน: ${ISOPL[A.ipl][0]} · ORTHO ล็อกแนวตามแกนของระนาบ · คำสั่ง C (Circle) จะเขียนวงรีไอโซ · BOX เขียนกล่อง · F5 สลับระนาบ บน/ซ้าย/ขวา` : 'กลับไปเขียนแบบ 2 มิติ (แนวนอน/แนวตั้ง)'); }
function isoPlane(pl) { const A = aid(); A.ipl = pl || ({ T: 'L', L: 'R', R: 'T' })[A.ipl || 'T']; saveAid(); if (U.ell) U.ell.plane = A.ipl; renderAidBar(); renderAll(); cmdEcho('<Isoplane ' + ({ T: 'Top', L: 'Left', R: 'Right' })[A.ipl] + '>'); toast('info', 'ระนาบไอโซ: ' + ISOPL[A.ipl][0], A.ipl === 'T' ? 'แนวเส้น 30° และ 150°' : A.ipl === 'R' ? 'แนวเส้น 30° และแนวตั้ง' : 'แนวเส้น 150° และแนวตั้ง'); }
function aidToggle(k) {
  const A = aid();
  if (k === 'grid') { const g = ROOT.querySelector('[data-z=grid]'); if (g) g.click(); renderAidBar(); return; }
  if (k === 'iso') { setIso(!A.iso); return; } if (k === 'ipl') { isoPlane(); return; }
  if (k === 'hint') { U.ghostOff = !U.ghostOff; LS.set('dt-ghost-off', U.ghostOff ? 1 : 0); renderAidBar(); renderOver(); info(U.ghostOff ? 'ซ่อนเส้นนำแล้ว' : 'แสดงเส้นนำ', U.ghostOff ? 'เส้นประสีฟ้ากะพริบคือเส้นที่ผู้ช่วยแนะนำให้เขียนต่อไป กด HINT อีกครั้งเพื่อแสดง (ดูขั้นตอนได้ที่แท็บผู้ช่วย)' : 'เส้นประสีฟ้ากะพริบ = เส้นที่ควรเขียนต่อไป'); return; }
  A[k] = A[k] ? 0 : 1; if (k === 'ortho' && A.ortho) A.polar = 0; if (k === 'polar' && A.polar) A.ortho = 0; if (k === 'otrack' && !A.otrack) U.trk = [];
  saveAid(); renderAidBar(); if (S && S.tool === 'line') renderCtx(); renderOver();
  const m = AIDMSG[k]; if (m) info(`${A[k] ? 'เปิด' : 'ปิด'}${m[0]}`, A[k] ? m[1] + (k === 'snap' ? fmt(A.ssp) + ' mm (ตั้งค่าที่ ⚙)' : k === 'polar' ? fmt(A.pinc) + '° (ตั้งค่าที่ ⚙)' : '') : '');
}
function setupAid() {
  const b = ROOT.querySelector('.dt-aid'); if (!b) return; renderAidBar();
  b.addEventListener('click', e => { const t = e.target.closest('[data-aid]'); if (!t) return; const k = t.dataset.aid; const A = aid();
    if (k === 'set') { U.aidSet = !U.aidSet; renderAidBar(); return; }
    if (k === 'osall' || k === 'osnone') { for (const x in A.os) A.os[x] = k === 'osall' ? 1 : 0; if (k === 'osall') A.osnap = 1; saveAid(); renderAidBar(); return; }
    if (k === 'reset') { U.aid = { ...AID0, os: { ...AID0.os } }; saveAid(); renderAidBar(); renderStatic(); renderOver(); return; }
    aidToggle(k); });
  b.addEventListener('change', e => { const A = aid(); const t = e.target; if (t.dataset.aidv) { A[t.dataset.aidv] = +t.value; if (t.dataset.aidv === 'gsp') { if (!U.grid) aidToggle('grid'); else renderStatic(); } if (t.dataset.aidv === 'ssp' && !A.snap) A.snap = 1; if (t.dataset.aidv === 'pinc' && !A.polar) { A.polar = 1; A.ortho = 0; } } else if (t.dataset.aos) { A.os[t.dataset.aos] = t.checked ? 1 : 0; if (t.checked) A.osnap = 1; XV = -1; } saveAid(); renderAidBar(); if (S && S.tool === 'line') renderCtx(); renderOver(); });
  document.addEventListener('keydown', e => { if (S && ROOT.isConnected && (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && (e.key === 'e' || e.key === 'E')))) { e.preventDefault(); if (!aid().iso) setIso(true); else isoPlane(); return; } const K = { F3: 'osnap', F7: 'grid', F8: 'ortho', F9: 'snap', F10: 'polar', F11: 'otrack' }[e.key]; if (K && S && ROOT.isConnected) { e.preventDefault(); aidToggle(K); return; } if (e.key === 'Escape' && U.trk && U.trk.length) { U.trk = []; U.hoverL = null; renderOver(); } });
}

/* ---------------- instruments ---------------- */
function sqGeom() { // set square sitting on the T-square
  if (!S || !(S.tool === 'sq45' || S.tool === 'sq30') || !tsqHoriz()) return null;
  const y0 = S.tsq.y, x = S.sq.x; let s, a, b;
  if (S.tool === 'sq45') { s = S.sq.o45 === 0 ? 1 : -1; a = b = CFG.sq45; }
  else { const o = S.sq.o30; s = o < 2 ? 1 : -1; const vl = o === 0 || o === 2; a = vl ? CFG.sq30s : CFG.sq30l; b = vl ? CFG.sq30l : CFG.sq30s; }
  const ra = [x, y0], foot = [x + s * a, y0], top = [x, y0 + b];
  const hu = nrm(sub(top, foot));
  return { s, a, b, ra, foot, top, poly: [ra, foot, top], edges: [{ k: 'sqV', a: ra, b: top, u: [0, 1], L: b }, { k: 'sqH', a: foot, b: top, u: hu, L: dist(foot, top) }] };
}
const tsqHoriz = () => S.tsq.att === 'L' || S.tsq.att === 'R';
function tsqGeom() { if (!tsqHoriz()) return null; const B = CFG.board, y = S.tsq.y; const left = S.tsq.att === 'L'; const dx = S.tsq.dx || 0; const x0 = left ? B.x0 + dx : B.x0 + 4 - dx, x1 = left ? B.x1 - 4 + dx : B.x1 - dx; return { x0, x1, y, edge: { k: 'tsq', a: [x0, y], b: [x1, y], u: [1, 0], L: x1 - x0 } }; }
function activeEdges() { if (!S) return []; if (S.tool === 'tsq') { const g = tsqGeom(); return g ? [g.edge] : []; } const q = sqGeom(); return q ? q.edges : []; }
function onEdge(p, edges = activeEdges()) { for (const e of edges) { const t = dot(sub(p, e.a), e.u); const perp = Math.abs(crs(e.u, sub(p, e.a))); if (perp < 0.06 && t > -0.06 && t < e.L + 0.06) return { e, t }; } return null; }
function edgeNear(p, r) { for (const e of activeEdges()) { const t = dot(sub(p, e.a), e.u); const perp = Math.abs(crs(e.u, sub(p, e.a))); if (perp < r && t > 0 && t < e.L) return { e, t, q: add(e.a, mul(e.u, Math.round(t * 2) / 2)) }; } return null; }
function orientName() {
  const q = sqGeom(); if (!q) return '';
  const ha = Math.round(angOf(q.edges[1].u));
  return `ขอบตั้งฉากอยู่${q.s > 0 ? 'ซ้าย' : 'ขวา'} · ขอบเอียง ${ha}°`;
}
const STD = [0, 30, 45, 60, 90, 120, 135, 150];
const isStd = a => STD.some(s => Math.abs(a - s) < 0.3 || Math.abs(a - 180) < 0.3);
function toolForAngle(a) {
  if (Math.abs(a) < 0.3 || Math.abs(a - 180) < 0.3) return 'tsq';
  if (Math.abs(a - 90) < 0.3) return 'sqV';
  if (Math.abs(a - 45) < 0.3 || Math.abs(a - 135) < 0.3) return 'sq45';
  if ([30, 60, 120, 150].some(s => Math.abs(a - s) < 0.3)) return 'sq30';
  return 'conn';
}
const orient45 = a => Math.abs(a - 135) < 1 ? 0 : 1;
const orient30 = a => ({ 120: 0, 150: 1, 60: 2, 30: 3 })[Math.round(a)];

/* ---------------- geometric checking against the answer ---------------- */
function checkLine(a, b, type) {
  if (TK.free) return null;
  const u = nrm(sub(b, a));
  const col = TK.lines.filter(e => Math.abs(crs(e.u, u)) < 0.01 && Math.abs(crs(e.u, sub(a, e.a))) < 0.25 && Math.abs(crs(e.u, sub(b, e.a))) < 0.25);
  if (!col.length) return { code: 'pos' };
  const e0 = col[0]; const t = p => dot(sub(p, e0.a), e0.u);
  let s = [t(a), t(b)].sort((x, y) => x - y);
  const iv = ty => col.filter(e => e.type === ty).map(e => { let x = [t(e.a), t(e.b)].sort((p, q) => p - q); return ty === 'cen' ? [x[0] - 1.5, x[1] + 1.5] : [x[0] - 0.3, x[1] + 0.3]; });
  if (insideU(s, iv(type))) return null;
  for (const t2 of ['vis', 'hid', 'cen', 'thin']) if (t2 !== type && iv(t2).length && insideU(s, iv(t2))) return { code: 'type', want: t2 };
  if (overlapU(s, iv(type))) return { code: 'len', over: outsideLen(s, iv(type)) };
  if (overlapU(s, [...iv('vis'), ...iv('hid'), ...iv('cen'), ...iv('thin')])) return { code: 'mix' };
  return { code: 'pos' };
}
function angIv(e, tol = 1) { if (e.a1 - e.a0 >= 359.5) return [[-1, 721]]; return [[e.a0 - tol, e.a1 + tol], [e.a0 + 360 - tol, e.a1 + 360 + tol]]; }
function checkArc(c, r, a0, a1, type) {
  if (TK.free) return null;
  const same = TK.arcs.filter(e => dist(e.c, c) < 0.25);
  const cand = same.filter(e => Math.abs(e.r - r) < 0.2);
  if (!cand.length) return { code: same.length ? 'rad' : 'pos' };
  const s = a1 - a0 >= 359.5 ? [0, 360] : [nang(a0), nang(a0) + (a1 - a0)];
  const iv = ty => cand.filter(e => e.type === ty).flatMap(e => angIv(e));
  if (insideU(s, iv(type))) return null;
  for (const t2 of ['vis', 'hid']) if (t2 !== type && iv(t2).length && insideU(s, iv(t2))) return { code: 'type', want: t2 };
  return { code: 'arc' };
}
function coverage() { // per expected element: covered fraction and first uncovered gap
  const L = live(S.lines).filter(l => !l.err && l.t !== 'cons'), A = live(S.arcs).filter(a => !a.err && a.t !== 'cons');
  const out = new Map(); let tot = 0, cov = 0; const byView = {};
  for (const e of TK.lines) {
    const lo = e.type === 'cen' && e.L > 7 ? 2.5 : 0, hi = e.type === 'cen' && e.L > 7 ? e.L - 2.5 : e.L;
    const iv = [];
    for (const l of L) { if (RANK[l.t] < RANK[e.type]) continue; const u = nrm(sub(l.b, l.a)); if (Math.abs(crs(e.u, u)) > 0.01 || Math.abs(crs(e.u, sub(l.a, e.a))) > 0.25 || Math.abs(crs(e.u, sub(l.b, e.a))) > 0.25) continue; const x = [dot(sub(l.a, e.a), e.u), dot(sub(l.b, e.a), e.u)].sort((p, q) => p - q); iv.push([x[0] - 0.15, x[1] + 0.15]); }
    const m = mergeIv(iv.map(x => [Math.max(lo, x[0]), Math.min(hi, x[1])]));
    const c = m.reduce((s, x) => s + x[1] - x[0], 0); const need = hi - lo;
    let gap = null, p = lo; for (const x of m) { if (x[0] > p + 0.2) { gap = [p, x[0]]; break; } p = Math.max(p, x[1]); } if (!gap && p < hi - 0.2) gap = [p, hi];
    const fr = need > 0 ? Math.min(1, c / need) : 1; out.set(e.id, { fr: gap ? fr : 1, gap });
    const w = need; tot += w; cov += (gap ? fr : 1) * w; (byView[e.view] ||= [0, 0]); byView[e.view][0] += w; byView[e.view][1] += (gap ? fr : 1) * w;
  }
  for (const e of TK.arcs) {
    const iv = []; for (const a of A) { if (RANK[a.t] < RANK[e.type] || dist(a.c, e.c) > 0.25 || Math.abs(a.r - e.r) > 0.2) continue; if (a.a1 - a.a0 >= 359.5) iv.push([-1, 721]); else { const s0 = nang(a.a0); iv.push([s0, s0 + a.a1 - a.a0], [s0 + 360, s0 + 360 + a.a1 - a.a0], [s0 - 360, s0 - 360 + a.a1 - a.a0]); } }
    const m = mergeIv(iv.map(x => [Math.max(e.a0, x[0] - 0.5), Math.min(e.a1, x[1] + 0.5)]));
    const c = m.reduce((s, x) => s + x[1] - x[0], 0); const need = e.a1 - e.a0;
    let gap = null, p = e.a0; for (const x of m) { if (x[0] > p + 0.5) { gap = [p, x[0]]; break; } p = Math.max(p, x[1]); } if (!gap && p < e.a1 - 0.5) gap = [p, e.a1];
    const fr = gap ? Math.min(1, c / need) : 1; out.set(e.id, { fr, gap });
    const w = need * D2R * e.r; tot += w; cov += fr * w; (byView[e.view] ||= [0, 0]); byView[e.view][0] += w; byView[e.view][1] += fr * w;
  }
  for (const e of TK.ells || []) {
    const iv = []; for (const x of live(S.ells || [])) { if (x.err || x.t !== 'vis' || !sameEll(x, e)) continue; if (eFull(x)) iv.push([-1, 721]); else iv.push(...[-360, 0, 360].map(k => [eT0(x) + k - .8, eT1(x) + k + .8])); }
    const m = mergeIv(iv.map(x => [Math.max(e.t0, x[0]), Math.min(e.t1, x[1])])); const c = m.reduce((s, x) => s + x[1] - x[0], 0), need = e.t1 - e.t0;
    let gap = null, q = e.t0; for (const x of m) { if (x[0] > q + 0.8) { gap = [q, x[0]]; break; } q = Math.max(q, x[1]); } if (!gap && q < e.t1 - 0.8) gap = [q, e.t1];
    const fr = gap ? Math.min(1, c / need) : 1; out.set(e.id, { fr, gap }); const w = need * D2R * e.R; tot += w; cov += fr * w; (byView[e.view] ||= [0, 0]); byView[e.view][0] += w; byView[e.view][1] += fr * w;
  }
  return { map: out, frac: tot ? cov / tot : 1, byView };
}
function viewOfPt(p) { let best = null, bd = 1e9; for (const k in TK.views) { const b = TK.views[k].box; const dx = Math.max(b[0] - p[0], 0, p[0] - b[2]), dy = Math.max(b[1] - p[1], 0, p[1] - b[3]); const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = k; } } return best; }
function dimWorld(d) { // linear student dim -> {ax, a, b, view}
  const k = viewOfPt(d.p1); if (!k || k === 'I') return null; const o = TK.tf[k];
  let ax, v1, v2;
  if (d.kind === 'H') { ax = k === 'L' ? 'y' : 'x'; v1 = d.p1[0] - o[0]; v2 = d.p2[0] - o[0]; if (k === 'L' && !TK.third) { v1 = -v1; v2 = -v2; } }
  else { ax = k === 'T' ? 'y' : 'z'; v1 = d.p1[1] - o[1]; v2 = d.p2[1] - o[1]; }
  return { ax, a: Math.min(v1, v2), b: Math.max(v1, v2), view: k };
}
function noteKey(t) { return String(t || '').replace(/\s+/g, '').replace(/[xX*]/g, '×').replace(/⌀/g, 'Ø').replace(/องศา/g, '°').toLowerCase(); }
function dimStatus() {
  const D = live(S.dims).filter(d => !d.err); const used = new Set();
  return TK.req.map(rq => {
    const m = D.find(d => { if (used.has(d)) return false; if (rq.k === 'lin') { if (d.kind !== 'H' && d.kind !== 'V') return false; const w = dimWorld(d); return w && w.ax === rq.ax && rq.views.includes(w.view) && Math.abs(w.a - rq.a) < 0.3 && Math.abs(w.b - rq.b) < 0.3; }
      if (rq.k === 'ang') return d.kind === 'G' && dist(d.c, rq.o) < .6 && Math.abs(num(d.val) - rq.val) < .2;
      if (rq.k === 'note') return d.kind === 'N' && noteKey(d.txt) === noteKey(rq.txt);
      if (d.kind === 'N') { const m = new RegExp((rq.k === 'R' ? 'R' : '[Ø⌀]') + '\\s*([\\d.]+)').exec(d.txt || ''); return !!m && Math.abs(+m[1] - (rq.k === 'R' ? rq.r : 2 * rq.r)) < .05; }
      return (d.kind === 'D' || d.kind === 'R') && Math.abs(d.r - rq.r) < 0.15; });
    if (m) used.add(m); return { rq, ok: !!m };
  });
}

/* ---------------- actions ---------------- */
function needPen() {
  if (easy() && !S.lt) { S.lt = 'vis'; S.pencil = CFG.pencil.vis; info('เลือกเส้นเต็มหนา + ดินสอ HB ให้', 'เปลี่ยนชนิดเส้นได้ที่แถบซ้าย ดินสอจะเปลี่ยนตามให้อัตโนมัติ'); renderToolbar(); }
  if (easy() && S.lt && S.pencil !== CFG.pencil[S.lt] && !S.pencil) S.pencil = CFG.pencil[S.lt];
  if (!S.pencil) { info('เลือกดินสอก่อน (Pencil)', 'แตะ 2H, H หรือ HB ที่แถบซ้าย'); return false; }
  if (!S.lt) { info('เลือกชนิดเส้นก่อน (Line type)', 'เช่น เส้นร่าง เส้นเต็มหนา เส้นประ หรือเส้นศูนย์กลาง'); return false; }
  return true;
}
function penCheck(type) {
  const want = CFG.pencil[type]; if (S.pencil === want) return null;
  const why = { vis: 'เส้นขอบรูปที่มองเห็นต้องเข้มและหนาที่สุด จึงใช้ดินสอ HB', hid: 'เส้นประต้องบางกว่าเส้นเต็มหนา ใช้ดินสอ H', cen: 'เส้นศูนย์กลางเป็นเส้นบาง ใช้ดินสอแข็ง 2H', cons: 'เส้นร่างต้องบางและจางมาก ลบง่าย ใช้ดินสอแข็ง 2H', thin: 'เส้นเต็มบาง (โคนเกลียว ลายตัด) ใช้ดินสอแข็ง 2H', dim: 'เส้นบอกขนาดเป็นเส้นบาง ใช้ดินสอแข็ง 2H' }[type];
  return `ใช้ดินสอ ${S.pencil} แต่${LT[type] ? LT[type].th : 'เส้นบอกขนาด'}ควรใช้ ${want}: ${why}`;
}
function geomMsg(r, type) {
  const T = S.mode === 'tut';
  if (r.code === 'type') return { cat: 'line', title: 'ชนิดเส้นไม่ถูกต้อง (Wrong line type)', msg: (S.kind === 'iso' && r.want === 'vis' ? '' : '') + `ตำแหน่งนี้ต้องเป็น${LT[r.want].th} (${LT[r.want].en}) ` + ({ vis: 'เพราะเป็นขอบที่มองเห็นจากทิศที่มอง', hid: 'เพราะขอบนี้ถูกเนื้อวัสดุบังอยู่', cen: 'เพราะเป็นแกนของรูหรือแนวสมมาตร', thin: 'เพราะเป็นเส้นโคนเกลียว (ISO 6410) ซึ่งเขียนด้วยเส้นเต็มบาง' }[r.want]) + ' ลบเส้นนี้แล้วเขียนใหม่' };
  if (r.code === 'len') return { cat: 'acc', title: 'ความยาวเส้นไม่ตรงแบบ (Wrong length)', msg: (T ? `เส้นยาวเกินแบบประมาณ ${fmt(r.over)} mm ` : 'เส้นยาวเกินแบบงาน ') + 'ตรวจตัวเลขความยาวกับภาพที่กำหนดให้ แล้วใช้ยางลบลบเส้นนี้' };
  if (r.code === 'mix') return { cat: 'acc', title: 'เส้นต่อผิดช่วง', msg: 'บางช่วงของเส้นนี้ต้องเป็นเส้นชนิดอื่น (เช่น ช่วงหนึ่งมองเห็น อีกช่วงถูกบัง) ให้แบ่งเขียนเป็นช่วง ๆ' };
  if (r.code === 'rad') return { cat: 'acc', title: 'รัศมีไม่ตรงแบบ (Wrong radius)', msg: 'จุดศูนย์กลางถูกแล้ว แต่รัศมีไม่ตรงกับแบบ ตรวจว่าแบบบอกเป็นเส้นผ่านศูนย์กลาง Ø (ต้องหารสอง) หรือรัศมี R' };
  if (r.code === 'arc') return { cat: 'acc', title: 'ช่วงมุมของส่วนโค้งไม่ตรงแบบ', msg: 'จุดศูนย์กลางและรัศมีถูก แต่ส่วนโค้งเกินหรือผิดช่วง ตรวจมุมเริ่มและมุมสิ้นสุด (วัดทวนเข็มจากแนวขวา 0°)' };
  if (S.kind === 'iso' && type === 'hid') return { cat: 'line', title: 'ภาพไอโซเมตริกไม่เขียนเส้นประ', msg: 'ภาพ 3 มิติแสดงเฉพาะขอบที่มองเห็น ขอบที่ถูกบังไม่ต้องเขียน' };
  return { cat: 'acc', title: 'ตำแหน่งหรือขนาดไม่ตรงแบบ (Wrong size/position)', msg: 'เส้นนี้ไม่อยู่บนขอบใดของชิ้นงาน ตรวจตัวเลขที่พิมพ์ จุดเริ่ม และระยะห่างระหว่างภาพ แล้วลบเส้นนี้' };
}
const LAYDEF = [['cons', 'เส้นร่าง (Construction)', '#7d93b0'], ['vis', 'เส้นเต็มหนา (Visible)', '#111111'], ['hid', 'เส้นประ (Hidden)', '#d97a00'], ['cen', 'เส้นศูนย์กลาง (Center)', '#d32f2f'], ['thin', 'เส้นเต็มบาง (Thin)', '#2e7d32'], ['dim', 'บอกขนาด/เส้นชี้ (Dim)', '#1565c0'], ['txt', 'ตัวหนังสือ (Text)', '#6a1b9a']];
function ensureLayers() { if (!S.layers) S.layers = LAYDEF.map(([id, name, color]) => ({ id, name, color, on: true, lock: false })); if (!S.curLayer) S.curLayer = 'auto'; }
function autoLayer(o) { if (o.kind) return 'dim'; if (o.txt != null && o.h) return 'txt'; return o.t || 'cons'; }
function layOf(o) { ensureLayers(); const id = o.layer || autoLayer(o); return S.layers.find(l => l.id === id) || S.layers[0]; }
const layOn = o => layOf(o).on !== false, layEd = o => { const L = layOf(o); return L.on !== false && !L.lock; };
const liveV = a => live(a).filter(layOn), liveE = a => live(a).filter(layEd);
function tagLayers() { ensureLayers(); for (const a of [S.lines, S.arcs, S.ells || [], S.dims, S.texts || []]) for (const o of a) if (!o.layer) o.layer = S.curLayer === 'auto' ? autoLayer(o) : S.curLayer; }
const colMode = () => !!U.colors;
function colorize(str, o) { if (!colMode() || o.err) return str; const c = layOf(o).color; return str.replace(/class="dim/g, `style="stroke:${c}" class="dim`).replace(/class="ah/g, `style="fill:${c};stroke:${c}" class="ah`).replace(/class="dtx/g, `style="fill:${c}" class="dtx`); }
const sty = o => o.col && !o.err ? ` style="stroke:${o.col}" data-col="${o.col}"` : colMode() && !o.err ? ` style="stroke:${layOf(o).color}"` : '';
function bump() { tagLayers(); S.n++; if (U.batch) return; save(); renderAll(); renderLayers(); checkDone(); histPush(); }
function checkDone() {
  if (!S || TK.free || S.finished || S.demo || U.noAuto) return; clearTimeout(U.doneT);
  const cv = coverage(); if (cv.frac < 0.999) { U.linesDoneSaid = false; return; }
  const bad = badObjs().length; if (bad) return;
  if (S.kind === 'ortho') { const miss = dimStatus().filter(x => !x.ok).length; if (miss) { if (!U.linesDoneSaid) { U.linesDoneSaid = true; good('เส้นครบตามแบบแล้ว ✓', `เหลือบอกขนาดอีก ${miss} ค่า เมื่อครบระบบจะประเมินคะแนนให้ทันที`); } return; } }
  if (TK.asm) { const A = asmStatus(); if (A.missing.length) { const key = A.missing.join('|'); if (U.asmSaid !== key) { U.asmSaid = key; good('เส้นครบแล้ว ✓ เหลืองานภาพประกอบ', A.missing.join(' · ')); } return; } }
  { const L = letterStatus(); if (L.missing.length) { const key = L.missing.join('|'); if (U.ltrSaid !== key) { U.ltrSaid = key; good('ภาพเสร็จแล้ว ✓ เหลือตัวอักษร', 'ใช้ปุ่ม "พิมพ์ตัวหนังสือ" เพิ่ม: ' + L.missing.join(', ') + ' · หรือกด "ส่งงาน/ประเมิน" ได้เลย'); } return; } }
  U.doneT = setTimeout(() => { if (S.finished) return; good('งานเสร็จสมบูรณ์ 🎉', 'เขียนครบทุกเส้น' + (S.kind === 'ortho' ? 'และบอกขนาดครบ' : '') + ' ระบบประเมินคะแนนให้แล้ว'); finish(false); }, 900);
}
function addLine(a, b, how) {
  const t = S.lt; const l = { id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), a, b, t, pen: S.pencil, how, at: S.n, err: null };
  const pm = penCheck(t); let flagged = false;
  if (pm) { l.err = { cat: 'line', title: 'ดินสอไม่เหมาะกับชนิดเส้น', msg: pm }; warn('line', l.err.title, pm); flagged = true; }
  if (t !== 'cons') {
    const r = checkLine(a, b, t);
    if (r && how === 'lib' && (r.code === 'len' || r.code === 'mix') && !flagged) l.err = softErr();
    else if (r) { const m = geomMsg(r, t); if (!flagged) { l.err = m; warn(m.cat, m.title, m.msg); } else S.err[m.cat]++; }
    else if (!flagged && S.mode === 'tut') goodOnce(t);
    // order rules (once)
    if (!S.once.firstReal) { S.once.firstReal = 1; if (!live(S.lines).some(x => x.t === 'cons')) warn('tech', 'ควรร่างเส้นบางก่อน (Construction first)', 'ขั้นตอนที่ถูกต้องคือร่างโครงด้วยเส้นร่างบาง ๆ (2H) ให้ครบก่อน แล้วจึงเน้นเส้นจริงด้วยดินสอที่เข้มกว่า จะแก้ไขง่ายและงานสะอาด', { free: S.mode === 'tut' }); }
    if (t === 'vis' && TK.arcs.some(e => e.type === 'vis') && !live(S.arcs).some(x => x.t === 'vis') && !S.once.arcFirst) { S.once.arcFirst = 1; warn('tech', 'ลำดับการเน้นเส้น: ส่วนโค้งก่อนเส้นตรง', 'เมื่อเน้นเส้นจริง ให้เขียนวงกลมและส่วนโค้งก่อน แล้วจึงต่อเส้นตรงให้สัมผัส จะต่อเส้นได้เรียบเนียนกว่า', { free: S.mode === 'tut' }); }
  }
  S.lines.push(l); S.order.push(l.id); bump(); return l;
}
function goodOnce(t) { if (TK && TK.free) return; const k = 'good_' + t; if (S.once[k]) return; S.once[k] = 1; good('ถูกต้อง ✓', ({ vis: 'เส้นเต็มหนาตรงตำแหน่งและความยาวตามแบบ', hid: 'เส้นประตรงตำแหน่งของขอบที่ถูกบัง', cen: 'เส้นศูนย์กลางถูกตำแหน่ง' })[t] || ''); }
function drawAlongEdge() {
  if (!U.start || !needPen()) return;
  const L = num(U.len), back = num(U.back) || 0;
  if (!(L > 0)) { info('พิมพ์ความยาวเส้น', 'ใส่ตัวเลขความยาวเป็นมิลลิเมตร (mm) ตามแบบงาน'); focusLen(); return; }
  const e = U.start.e; const sgn = U.dir; const p = U.start.p;
  const a = add(p, mul(e.u, -sgn * back)), b = add(a, mul(e.u, sgn * L));
  const ta = dot(sub(a, e.a), e.u), tb = dot(sub(b, e.a), e.u);
  if ((Math.min(ta, tb) < -0.06 || Math.max(ta, tb) > e.L + 0.06) && easy() && e.k !== 'tsq' && !U.refit) {
    const lo = Math.min(a[1], b[1]); S.tsq.y = Math.max(CFG.board.y0 + 16, lo - 1); if (e.k === 'sqH') { const q = sqGeom(); S.sq.x = p[0] - q.s * q.a * (1 - (p[1] - S.tsq.y) / q.b); }
    const ne = onEdge(p, activeEdges().filter(x => x.k === e.k)); if (ne) { U.start = { p, e: ne.e }; U.refit = true; renderTools(); drawAlongEdge(); U.refit = false; return; }
  }
  if (Math.min(ta, tb) < -0.06 || Math.max(ta, tb) > e.L + 0.06) {
    warn('tech', 'เส้นยาวเกินขอบเครื่องมือ', e.k === 'tsq' ? 'ปลายเส้นเลยปลายไม้ที' : (Math.min(ta, tb) < 0 ? 'จุดเริ่มอยู่ต่ำกว่าขอบไม้ที ฉากต้องนั่งบนไม้ที ให้เลื่อนไม้ทีลงมาให้ต่ำกว่าจุดเริ่ม' : 'เส้นยาวเกินขอบฉาก ให้เลื่อนไม้ทีขึ้นแล้วเขียนต่อ หรือใช้ฉากที่ขอบยาวกว่า'), { free: true });
    return;
  }
  // direction rule
  const horiz = e.k === 'tsq'; const okDir = horiz ? (S.hand === 'R' ? 1 : -1) : 1;
  if (sgn !== okDir) warn('tech', 'ทิศทางการลากเส้นไม่ถูกวิธี', (S.mode === 'tut' ? '(โหมดฝึกไม่หักคะแนน) ' : '') + (horiz ? (S.hand === 'R' ? 'ผู้ถนัดขวาลากเส้นนอนจากซ้ายไปขวา (→) ดินสอเอียงไปทางทิศที่ลาก และหมุนดินสอเล็กน้อยให้เส้นสม่ำเสมอ' : 'ผู้ถนัดซ้ายลากเส้นนอนจากขวาไปซ้าย (←)') : e.k === 'sqV' ? 'เส้นตั้งลากจากล่างขึ้นบน (↑) โดยวางฉากบนไม้ที ให้ขอบตั้งฉากอยู่ด้านที่ถนัด' : 'เส้นเอียงลากจากล่างขึ้นบน ออกจากไม้ที (↗ หรือ ↖)'), { free: S.mode === 'tut' });
  // vertical edge side rule
  if (e.k === 'sqV') { const q = sqGeom(); const want = S.hand === 'R' ? 1 : -1; if (q.s !== want) warn('tech', 'หันฉากผิดด้าน', S.hand === 'R' ? 'ผู้ถนัดขวาให้ขอบตั้งฉากอยู่ทางซ้ายของฉาก (ตัวฉากอยู่ทางขวาของเส้น) มือซ้ายกดฉากและไม้ทีไว้ มือขวาลากดินสอขึ้น' : 'ผู้ถนัดซ้ายให้ขอบตั้งฉากอยู่ทางขวาของฉาก'); }
  if ((S.tsq.dx || 0) > 0) warn('tech', 'หัวไม้ทีไม่แนบขอบโต๊ะ', 'ก่อนลากเส้นนอนต้องกดหัวไม้ทีให้แนบขอบใช้งานของโต๊ะเสมอ มิฉะนั้นเส้นนอนแต่ละเส้นจะไม่ขนานกัน (กด ⇤ แนบหัวไม้ที)', { once: 'tsqdx' + Math.round(S.tsq.dx), free: S.mode === 'tut' });
  const how = e.k === 'tsq' ? 'tsq' : S.tool;
  addLine(a, b, how); U.lastEnd = b; U.start = null; renderAll();
}
/* Trim: erase only the part of a line between its cutting points (eraser + erasing shield, like CAD trim) */
function cutParams(l) {
  const ts = [], d = sub(l.b, l.a), L2 = dot(d, d) || 1e-12;
  for (const o of live(S.lines)) { if (o === l) continue; const e = sub(o.b, o.a), den = crs(d, e); if (Math.abs(den) < 1e-9) continue; const w = sub(o.a, l.a); const t = crs(w, e) / den, u = crs(w, d) / den; if (u > -0.002 && u < 1.002 && t > 0.002 && t < 0.998) ts.push(t); }
  for (const a of live(S.arcs)) { const f = sub(l.a, a.c); const A = L2, B = 2 * dot(f, d), C = dot(f, f) - a.r * a.r, D = B * B - 4 * A * C; if (D < 0) continue; for (const sg of [-1, 1]) { const t = (-B + sg * Math.sqrt(D)) / (2 * A); if (t <= 0.002 || t >= 0.998) continue; const q = add(l.a, mul(d, t)); const ang = nang(Math.atan2(q[1] - a.c[1], q[0] - a.c[0]) / D2R); if (a.a1 - a.a0 >= 359.5 || [ang, ang + 360].some(x => x >= a.a0 - .3 && x <= a.a1 + .3)) ts.push(t); } }
  return [...new Set(ts.map(t => Math.round(t * 1e5) / 1e5))].sort((x, y) => x - y);
}
function addPiece(a, b, src) {
  const l = { id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), a, b, t: src.t, pen: src.pen, how: src.how, at: S.n, err: null, trim: 1 };
  if (src.err && src.err.cat === 'line') l.err = src.err; else if (src.t !== 'cons') { const r = checkLine(a, b, src.t); if (r) l.err = src.how === 'lib' && (r.code === 'len' || r.code === 'mix') ? softErr() : geomMsg(r, src.t); }
  if (src.lib) l.lib = src.lib; S.lines.push(l); S.order.push(l.id); return l;
}
function softErr() { return { cat: 'acc', soft: true, title: 'ส่วนนี้ถูกชิ้นส่วนอื่นบังหรือยาวเกินแบบ', msg: 'ชิ้นส่วนสำเร็จรูปวางทั้งชิ้น ส่วนที่ถูกชิ้นอื่นบัง (เช่น ก้านโบลต์ที่อยู่หลังนัต) ต้องตัดออกด้วย ✂ ตัดเส้นเกิน (Trim) ไม่หักคะแนน แต่ต้องตัดก่อนส่งงาน' }; }
function pickObj(p, r) { let best = null, bd = r; for (const l of liveE(S.lines).reverse()) { const d = segPt(p, l.a, l.b); if (d < bd) { bd = d; best = l; } } for (const a of liveE(S.arcs).reverse()) { const d = Math.abs(dist(p, a.c) - a.r); const ang = nang(Math.atan2(p[1] - a.c[1], p[0] - a.c[0]) / D2R); const inA = a.a1 - a.a0 >= 359.5 || [ang, ang + 360].some(x => x >= a.a0 - 2 && x <= a.a1 + 2); if (inA && d < bd) { bd = d; best = a; } } for (const e of liveE(S.ells || [])) { const d = ellDist(e, p); if (d < bd) { bd = d; best = e; } } return best; }
function selObj() { const o = U.sel && [...S.lines, ...S.arcs, ...(S.ells || [])].find(x => x.id === U.sel); return o && !o.del ? o : null; }
function changeType(o, t) {
  if (o.t === t) { info('เส้นนี้เป็น' + LT[t].th + 'อยู่แล้ว', ''); return; }
  const keepLt = S.lt, keepPen = S.pencil; S.lt = t; if (easy() || !S.pencil) S.pencil = CFG.pencil[t];
  o.del = true; let n;
  if (o.rx) n = makeEll({ c: o.c, rx: o.rx, ry: o.ry, rot: o.rot, R: o.iso, t0: o.t0, t1: o.t1 }, t, S.pencil); else if (o.a) n = addLine(o.a, o.b, o.how); else { U.comp = { c: o.c, r: String(o.r), a0: String(o.a0), a1: String(o.a1), full: o.a1 - o.a0 >= 359.5 }; doArc(); n = S.arcs.at(-1); }
  if (n && !n.err) good('เปลี่ยนเป็น' + LT[t].th + 'แล้ว ✓', `ดินสอ ${n.pen}`);
  U.sel = n ? n.id : null; S.lt = keepLt || t; if (!easy()) S.pencil = keepPen; renderAll();
}
/* Offset / Extend (CAD-style helpers on a selected straight line) */
function remakeLine(o, a, b, keep) { const kl = S.lt, kp = S.pencil; S.lt = o.t; S.pencil = o.pen; if (!keep) o.del = true; const n = addLine(a, b, o.how === 'tsq' || o.how === 'conn' ? o.how : o.how); S.lt = kl; S.pencil = kp; return n; }
function endNames(o) { const d = sub(o.b, o.a); if (Math.abs(d[1]) < 1e-6) return o.a[0] < o.b[0] ? ['ปลายซ้าย', 'ปลายขวา'] : ['ปลายขวา', 'ปลายซ้าย']; return o.a[1] < o.b[1] ? ['ปลายล่าง', 'ปลายบน'] : ['ปลายบน', 'ปลายล่าง']; }
function sideNames(o) { const d = nrm(sub(o.b, o.a)); const n = [-d[1], d[0]]; if (Math.abs(n[1]) > Math.abs(n[0])) return n[1] > 0 ? [['1', 'ขึ้น ↑'], ['-1', 'ลง ↓']] : [['-1', 'ขึ้น ↑'], ['1', 'ลง ↓']]; return n[0] > 0 ? [['-1', '← ซ้าย'], ['1', 'ขวา →']] : [['1', '← ซ้าย'], ['-1', 'ขวา →']]; }
function doOffset(o, sg) { const d = num(U.offD); if (!(d > 0)) { info('พิมพ์ระยะ Offset', 'ระยะห่างของเส้นขนานเป็น mm'); return; } const u = nrm(sub(o.b, o.a)), n = mul([-u[1], u[0]], sg * d); const nl = remakeLine(o, add(o.a, n), add(o.b, n), true); if (nl) { U.sel = nl.id; if (!nl.err) good('Offset ✓', `สร้างเส้นขนานห่าง ${fmt(d)} mm (เลือกเส้นใหม่ไว้ ทำซ้ำต่อได้)`); } renderAll(); }
function doExtend(o) { const d = num(U.extD); if (!d) { info('พิมพ์ระยะยืด/หด', 'ค่าบวก = ยืดออก ค่าลบ = หดเข้า (mm)'); return; } const u = nrm(sub(o.b, o.a)); const w = U.extE || 'b'; let a = o.a, b = o.b; if (w === 'a' || w === 'both') a = sub(a, mul(u, d)); if (w === 'b' || w === 'both') b = add(b, mul(u, d)); if (dot(sub(b, a), u) < 0.3) { info('หดมากเกินไป', 'เส้นจะสั้นจนหายไป ลองระยะที่น้อยลง'); return; } const nl = remakeLine(o, a, b); if (nl) { U.sel = nl.id; if (!nl.err) good('Extend ✓', `${d > 0 ? 'ยืด' : 'หด'}เส้น ${fmt(Math.abs(d))} mm แล้ว`); } renderAll(); }
function extendTo(o, bnd) { const u = sub(o.b, o.a), e = sub(bnd.b, bnd.a), den = crs(u, e); if (Math.abs(den) < 1e-9) { info('สองเส้นนี้ขนานกัน', 'ยืดไปชนไม่ได้ เลือกเส้นขอบเขตที่ตัดกับแนวเส้น'); return; } const w = sub(bnd.a, o.a); const t = crs(w, e) / den, v = crs(w, u) / den; if (v < -0.002 || v > 1.002) { info('แนวเส้นไม่ชนเส้นขอบเขต', 'เส้นที่เลือกเป็นขอบเขตต้องยาวพอให้แนวเส้นวิ่งไปชน'); return; } const q = add(o.a, mul(u, t)); let a = o.a, b = o.b; if (t > 1) b = q; else if (t < 0) a = q; else { if (t > 0.5) b = q; else a = q; } const nl = remakeLine(o, a, b); if (nl) { U.sel = nl.id; if (!nl.err) good('ยืดไปชนเส้นแล้ว ✓', ''); } U.selOp = 'ext'; renderAll(); }
function textBox(x) { const w = Math.max(1, x.txt.length) * x.h * .62, x0 = x.al === 'c' ? x.p[0] - w / 2 : x.p[0]; return [x0, x.p[1] - x.h * .25, x0 + w, x.p[1] + x.h]; }
function hitText(p) { const T = live(S.texts || []); for (let i = T.length - 1; i >= 0; i--) { const b = textBox(T[i]); if (p[0] >= b[0] - 1 && p[0] <= b[2] + 1 && p[1] >= b[1] - 1 && p[1] <= b[3] + 1) return T[i]; } return null; }
function txtObj() { const x = U.txtSel && (S.texts || []).find(t => t.id === U.txtSel); return x && !x.del ? x : null; }
function segRect(a, b, R) { const inR = q => q[0] >= R[0] && q[0] <= R[2] && q[1] >= R[1] && q[1] <= R[3]; if (inR(a) || inR(b)) return true; const C = [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]; for (let i = 0; i < 4; i++) if (segInter(a, b, C[i], C[(i + 1) % 4])) return true; return false; }
const CELL = { name: [TBLK.x0, 34, TBLK.x0 + 70, 43], date: [TBLK.x0 + 70, 34, TBLK.x1, 43] };
const inCell = (b, c) => b[0] >= c[0] - .5 && b[2] <= c[2] + 2 && b[1] >= c[1] - .8 && b[3] <= c[3] + .8;
function isViewName(t) { return /\b(front|top|side|left|right|plan|end)\s*view\b|^\s*(ภาพ)?ด้าน(หน้า|บน|ข้าง|ซ้าย|ขวา)|^\s*ภาพ(หน้า|บน|ข้าง)/i.test(String(t || '')); }
function letterStatus() { // lettering & title block (10 pts)
  const T = live(S.texts || []); const items = []; let pts = 0;
  const TV = tbVals(); const nm = !!TV.name || T.some(x => inCell(textBox(x), CELL.name)), dt = !!TV.date || T.some(x => inCell(textBox(x), CELL.date));
  items.push({ k: 'name', ok: nm, t: 'ชื่อผู้เขียนในตารางรายการ' }); items.push({ k: 'date', ok: dt, t: 'วันที่ในตารางรายการ' }); pts += (nm ? 2 : 0) + (dt ? 2 : 0);
  const body = T.filter(x => !inCell(textBox(x), CELL.name) && !inCell(textBox(x), CELL.date) && !(textBox(x)[0] >= TBLK.x0 - .5 && textBox(x)[3] <= TBLK.y1 + 1));
  // ISO 128 / มอก.: view names (FRONT VIEW, TOP VIEW ...) are NOT written; the view positions + projection symbol say it.
  const tbOk = !!(TV.title && TV.scale && TV.unit && (S.kind !== 'ortho' || TV.proj === 'first' || TV.proj === 'third'));
  items.push({ k: 'tb', ok: tbOk, t: 'ตารางรายการครบ (ชื่องาน มาตราส่วน หน่วย สัญลักษณ์ระบบการฉาย)' }); if (tbOk) pts += 3;
  let q = 3; const probs = [];
  for (const x of T) { const b = textBox(x); const inTb = inCell(b, CELL.name) || inCell(b, CELL.date);
    if (!inTb && body.includes(x) && isViewName(x.txt)) { q--; probs.push(`"${x.txt}" ไม่ต้องเขียนชื่อภาพ (ISO/มอก.: ตำแหน่งภาพและสัญลักษณ์ระบบการฉายบอกอยู่แล้ว)`); continue; }
    if (b[0] < FRAME.x0 || b[2] > FRAME.x1 || b[1] < FRAME.y0 || b[3] > FRAME.y1) { q--; probs.push(`"${x.txt}" ออกนอกกรอบ`); continue; }
    if (!inTb && (live(S.lines).some(l => l.t !== 'cons' && segRect(l.a, l.b, b)) || Object.values(TK.views).some(v => b[0] < v.box[2] && b[2] > v.box[0] && b[1] < v.box[3] && b[3] > v.box[1]))) { q--; probs.push(`"${x.txt}" ทับเส้นของภาพ`); continue; }
    if (!inTb && body.includes(x) && x.h < 2.5) { q--; probs.push(`"${x.txt}" เล็กเกินไป (ตัวอักษรบนแบบสูงอย่างน้อย 2.5 mm)`); } }
  if (TV.scale !== '1:1') { q--; probs.push('มาตราส่วนในตารางไม่ตรงกับงาน (1:1)'); } if (S.kind === 'ortho' ? TV.proj !== (TK.third ? 'third' : 'first') : (TV.proj === 'first' || TV.proj === 'third')) { q--; probs.push('ระบบการฉายภาพในตารางไม่ตรงกับงาน'); }
  q = Math.max(0, q); pts += T.length ? q : 0; if (!T.length) probs.push('ยังไม่มีตัวอักษรบนแบบ');
  const missing = items.filter(i => !i.ok && !i.half).map(i => i.t);
  return { items, probs, pts: Math.round(pts * 10) / 10, missing };
}
function tbVals() { const T = S.tb || {}; const cellTxt = c => { const x = live(S.texts || []).find(t => inCell(textBox(t), c)); return x ? x.txt : ''; };
  return { name: T.name != null ? T.name : (cellTxt(CELL.name) ? '' : ''), date: T.date || '', title: T.title != null ? T.title : TK.p.th, code: T.code != null ? T.code : TK.p.code, scale: T.scale || '1:1', proj: T.proj || (S.kind === 'ortho' ? (TK.third ? 'third' : 'first') : 'iso'), unit: T.unit || 'mm', school: T.school || '', checked: T.checked || '' }; }
function thaiDate() { const d = new Date(); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear() + 543}`; }
function openTB() {
  const m = ROOT.querySelector('#dtTB'); const V = tbVals(); if (!V.name) V.name = LS.get('dt-name', '');
  const f = (k, l, extra = '') => `<label class="tbf"><span>${l}</span><input data-tb-f="${k}" type="text" maxlength="60" value="${esc(V[k])}" ${extra}></label>`;
  m.querySelector('.box').innerHTML = `<h2>ตารางรายการ (Title block)</h2><p class="en" style="margin:0 0 8px">แก้ไขข้อมูลทุกช่องได้ที่นี่ (Attributes) · ชื่อเก็บไว้ในเครื่องนี้เท่านั้น</p><div class="tbgrid">${f('name', 'เขียนโดย (Drawn by)')}<label class="tbf"><span>วันที่ (Date)</span><span style="display:flex;gap:6px"><input data-tb-f="date" type="text" maxlength="20" value="${esc(V.date)}" style="flex:1"><button class="ghostb" data-tbtoday>วันนี้</button></span></label>${f('title', 'ชื่อชิ้นงาน (Title)')}${f('code', 'รหัส (No.)')}<label class="tbf"><span>ระบบการฉายภาพ (Projection)</span><select data-tb-f="proj">${[['first', 'ภาพฉายมุมที่ 1 (First angle)'], ['third', 'ภาพฉายมุมที่ 3 (Third angle)'], ['iso', 'ภาพไอโซเมตริก (Isometric)']].map(([k, l]) => `<option value="${k}"${V.proj === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label class="tbf"><span>มาตราส่วน (Scale)</span><select data-tb-f="scale">${['1:1', '1:2', '2:1', '1:5', '5:1'].map(k => `<option${V.scale === k ? ' selected' : ''}>${k}</option>`).join('')}</select></label>${f('unit', 'หน่วย (Unit)')}${f('school', 'สถานศึกษา/แผนก (School)')}${f('checked', 'ตรวจโดย (Checked)')}</div><div class="row" style="margin-top:12px"><button class="big" data-tbsave>บันทึก ✓</button><button class="ghostb" data-close>ยกเลิก</button></div>`;
  m.hidden = false;
  m.onclick = e => { const b = e.target.closest('button'); if (e.target === m || (b && b.dataset.close != null)) { m.hidden = true; return; } if (!b) return;
    if (b.dataset.tbtoday != null) { m.querySelector('[data-tb-f=date]').value = thaiDate(); return; }
    if (b.dataset.tbsave != null) { const T = {}; m.querySelectorAll('[data-tb-f]').forEach(i => T[i.dataset.tbF] = i.value.trim().slice(0, 60)); S.tb = T; if (T.name) LS.set('dt-name', T.name); m.hidden = true; renderStatic(); bump(); good('บันทึกตารางรายการแล้ว ✓', ''); } };
  setTimeout(() => { const i = m.querySelector('[data-tb-f=name]'); if (i) i.focus(); }, 30);
}
const VLAB = { FS: ['SECTIONAL FRONT VIEW', 'ภาพตัดด้านหน้า'], F: ['FRONT VIEW', 'ภาพด้านหน้า'], T: ['TOP VIEW', 'ภาพด้านบน'], L: ['SIDE VIEW', 'ภาพด้านข้าง (ซ้าย)'], I: ['ISOMETRIC VIEW', 'ภาพไอโซเมตริก'] };
function autoLabel(k, lang) { const v = TK.views[k].box; let low = v[1]; for (const d of live(S.dims)) { if (!d.p1 || viewOfPt(d.p1) !== k) continue; const g = dimGeom(d); low = Math.min(low, g.a[1], g.b[1], d.p1[1], d.p2[1]); } const y = Math.max(FRAME.y0 + 2, low - 9.5); const cx = (v[0] + v[2]) / 2;
  const txt = VLAB[k === 'F' && TK.asm ? 'FS' : k][lang === 'th' ? 1 : 0]; const old = live(S.texts || []).find(x => x.vlab === k); if (old) { old.txt = txt; old.p = [cx, y]; old.h = 5; old.al = 'c'; bump(); good('ย้าย/แก้ชื่อภาพแล้ว ✓', txt); return; }
  (S.texts ||= []).push({ id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), p: [Math.round(cx * 2) / 2, Math.round(y * 2) / 2], txt, h: 5, al: 'c', vlab: k }); bump(); good('วางชื่อภาพแล้ว ✓', 'กึ่งกลางใต้ภาพ สูง 5 mm (ลากย้ายได้)'); }
const TB_CELLS = { name: [TBLK.x0 + 1.5, 35.6], date: [TBLK.x0 + 71.5, 35.6] };
function putText(p, txt, h, al) { U.txtSel = null; txt = String(txt || '').trim().slice(0, 80); if (!txt) { info('พิมพ์ข้อความก่อน', 'เช่น ตัวเลข ชื่อภาพ หรือหมายเหตุ'); return; } (S.texts ||= []).push({ id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), p: [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100], txt, h: h || 3.5, al: al || 'l' }); U.txtPos = null; U.txtVal = ''; bump(); good('วางข้อความแล้ว ✓', 'แตะข้อความเพื่อแก้ไข หรือลากเพื่อย้ายตำแหน่ง'); }
function ellCuts(e) { const ts = []; const add = t => ts.push(Math.round(nang(t) * 100) / 100);
  const others = [...live(S.lines), ...live(S.arcs), ...live(S.ells || []).filter(x => x !== e)];
  for (const o of others) for (const q of o.a ? [o.a, o.b] : o.rx ? (eFull(o) ? [] : [ellPt(o, eT0(o)), ellPt(o, eT1(o))]) : (o.a1 - o.a0 >= 359.5 ? [] : [arcPt(o, o.a0), arcPt(o, o.a1)])) if (ellDist({ ...e, t0: 0, t1: 360 }, q) < .06) add(ellParam(e, q));
  const f = (o, q) => o.a ? crs(sub(o.b, o.a), sub(q, o.a)) : o.rx ? (ellDist({ ...o, t0: 0, t1: 360 }, q) * (Math.hypot(...(() => { const r = -o.rot * D2R, d = sub(q, o.c); return [(d[0] * Math.cos(r) - d[1] * Math.sin(r)) / o.rx, (d[0] * Math.sin(r) + d[1] * Math.cos(r)) / o.ry]; })()) > 1 ? 1 : -1)) : dist(q, o.c) - o.r;
  const onO = (o, q) => o.a ? segPt(q, o.a, o.b) < .05 : o.rx ? inERange(o, ellParam(o, q), .3) : (o.a1 - o.a0 >= 359.5 || [nang(Math.atan2(q[1] - o.c[1], q[0] - o.c[0]) / D2R)].some(a => [a, a + 360].some(x => x >= o.a0 - .3 && x <= o.a1 + .3)));
  for (const o of others) { let tp = 0, fp = f(o, ellPt(e, 0)); for (let t = .5; t <= 360.001; t += .5) { const fq = f(o, ellPt(e, t)); if (fp * fq < 0) { let lo = tp, hi = t, flo = fp; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, fm = f(o, ellPt(e, m)); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } } const tt = (lo + hi) / 2; if (onO(o, ellPt(e, tt))) add(tt); } tp = t; fp = fq; } }
  const srt = [...new Set(ts)].sort((a, b) => a - b); const o = []; for (const t of srt) if (!o.length || t - o.at(-1) > 1) o.push(t); if (o.length > 1 && o[0] + 360 - o.at(-1) <= 1) o.pop(); return o; }
function trimEll(e, p) { const tp = ellParam(e, p); let cuts = ellCuts(e).filter(t => inERange(e, t, -.05) || eFull(e));
  if (!cuts.length) { info('วงรีนี้ไม่มีเส้นอื่นตัดหรือสัมผัส', 'เขียนเส้นตรงที่สัมผัสวงรีก่อน (จุดสัมผัสเป็นจุดดูด) แล้วจึง Trim', 'trim'); return; }
  let pieces; if (eFull(e)) { if (cuts.length < 2) { info('ต้องมีจุดตัดอย่างน้อย 2 จุดบนวงรีเต็มวง', ''); return; } const c2 = [...cuts, cuts[0] + 360]; pieces = []; for (let i = 0; i < cuts.length; i++) pieces.push([c2[i], c2[i + 1]]); }
  else { const lo = eT0(e), hi = eT1(e); const cs = cuts.map(t => { let x = t; while (x < lo) x += 360; while (x > hi) x -= 360; return x; }).filter(x => x > lo + .05 && x < hi - .05).sort((a, b) => a - b); if (!cs.length) { info('ช่วงนี้ไม่มีจุดตัด', 'ถ้าต้องการเอาออกทั้งเส้น ใช้ "ลบทั้งเส้น"'); return; } const b = [lo, ...cs, hi]; pieces = []; for (let i = 0; i < b.length - 1; i++) pieces.push([b[i], b[i + 1]]); }
  const hit = pieces.findIndex(([a, b]) => [tp, tp + 360, tp - 360].some(x => x >= a && x <= b)); if (hit < 0) return;
  e.del = true; const made = []; for (let i = 0; i < pieces.length; i++) if (i !== hit) { const [a, b] = pieces[i]; if (b - a < 1.5) continue; made.push(makeEllPiece(e, a, b)); }
  if (eFull(e)) { /* pieces of a full ellipse: join the neighbours around the cut */ }
  bump(); const bad = made.filter(x => x.err && !x.err.soft).length; if (!bad && made.every(x => !x.err)) good('ตัดวงรีแล้ว ✓', 'เหลือเฉพาะส่วนที่มองเห็น'); else if (bad) info('ตัดแล้ว', `${bad} ส่วนยังไม่ตรงแบบ`); }
function makeEllPiece(src, a, b) { const e = { ...src, id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t0: nang(a), t1: nang(a) + (b - a), at: S.n, err: null, del: false, trim: 1 };
  if (src.err && src.err.cat === 'line') e.err = src.err; else if (src.t !== 'cons') e.err = checkEll(e, src.t); S.ells.push(e); S.order.push(e.id); return e; }
/* v30 TRIM: lines, circles/arcs and ellipses are all cutting edges and can all be trimmed; Power Trim = hover preview + drag a fence */
const arcFull = a => a.a1 - a.a0 >= 359.5;
const inARange = (a, ang, tol = .3) => arcFull(a) || [ang, ang + 360, ang - 360].some(x => x >= a.a0 - tol && x <= a.a1 + tol);
const ellK = (o, q) => { const r = -o.rot * D2R, d = sub(q, o.c); return Math.hypot((d[0] * Math.cos(r) - d[1] * Math.sin(r)) / o.rx, (d[0] * Math.sin(r) + d[1] * Math.cos(r)) / o.ry) - 1; };
function rootsAlong(n, lo, hi, f, ok) { const out = []; let tp = lo, fp = f(lo); for (let i = 1; i <= n; i++) { const t = lo + (hi - lo) * i / n, fq = f(t); if (fp * fq < 0) { let a = tp, b = t, fa = fp; for (let k = 0; k < 40; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } const r = (a + b) / 2; if (ok(r)) out.push(r); } tp = t; fp = fq; } return out; }
function lineEllParams(l) { const ts = []; const d = sub(l.b, l.a); for (const e of live(S.ells || [])) for (const t of rootsAlong(240, 0, 1, t => ellK(e, add(l.a, mul(d, t))), t => inERange(e, ellParam(e, add(l.a, mul(d, t))), .3))) if (t > .002 && t < .998) ts.push(t); return ts; }
function arcCuts(a) { const out = []; const addQ = q => out.push(nang(Math.atan2(q[1] - a.c[1], q[0] - a.c[0]) / D2R)); const onC = q => Math.abs(dist(q, a.c) - a.r) < .06;
  for (const l of live(S.lines)) { const d = sub(l.b, l.a), f = sub(l.a, a.c), A = dot(d, d) || 1e-12, B = 2 * dot(f, d), C = dot(f, f) - a.r * a.r, D = B * B - 4 * A * C, tl = .06 / Math.sqrt(A);
    if (D >= -1e-6 * A) { const sq = Math.sqrt(Math.max(0, D)); for (const sg of [-1, 1]) { const t = (-B + sg * sq) / (2 * A); if (t > -tl && t < 1 + tl) addQ(add(l.a, mul(d, t))); } }
    for (const q of [l.a, l.b]) if (onC(q)) addQ(q); }
  for (const o of live(S.arcs)) { if (o === a) continue; const dd = dist(a.c, o.c);
    if (dd > 1e-6 && dd <= a.r + o.r + .02 && dd >= Math.abs(a.r - o.r) - .02) { const x = (dd * dd + a.r * a.r - o.r * o.r) / (2 * dd), h = Math.sqrt(Math.max(0, a.r * a.r - x * x)), u = mul(sub(o.c, a.c), 1 / dd), pm = add(a.c, mul(u, x)), n = [-u[1], u[0]];
      for (const sg of [-1, 1]) { const q = add(pm, mul(n, sg * h)); if (inARange(o, nang(Math.atan2(q[1] - o.c[1], q[0] - o.c[0]) / D2R))) addQ(q); } }
    if (!arcFull(o)) for (const q of [arcPt(o, o.a0), arcPt(o, o.a1)]) if (onC(q)) addQ(q); }
  for (const e of live(S.ells || [])) { for (const t of rootsAlong(720, 0, 360, t => ellK(e, arcPt(a, t)), t => inERange(e, ellParam(e, arcPt(a, t)), .3))) out.push(nang(t)); if (!eFull(e)) for (const q of [ellPt(e, eT0(e)), ellPt(e, eT1(e))]) if (onC(q)) addQ(q); }
  const s = [...out.map(x => Math.round(x * 1000) / 1000)].sort((x, y) => x - y); const o = []; for (const t of s) if (!o.length || t - o.at(-1) > .3) o.push(t); if (o.length > 1 && o[0] + 360 - o.at(-1) <= .3) o.pop(); return o; }
function arcD(c, r, a, b) { const n = Math.max(6, Math.ceil((b - a) / 3)); let d = ''; for (let i = 0; i <= n; i++) d += (i ? 'L' : 'M') + P_(arcPt({ c, r }, a + (b - a) * i / n)); return d; }
function ellD(e, a, b) { const n = Math.max(6, Math.ceil((b - a) / 3)); let d = ''; for (let i = 0; i <= n; i++) d += (i ? 'L' : 'M') + P_(ellPt(e, a + (b - a) * i / n)); return d; }
function trimPick(p, r) { let best = null, bd = r, kind = '';
  for (const l of liveE(S.lines).reverse()) { const d = segPt(p, l.a, l.b) - (l.err ? .3 : 0); if (d < bd) { bd = d; best = l; kind = 'l'; } }
  for (const a of liveE(S.arcs).reverse()) { const ang = nang(Math.atan2(p[1] - a.c[1], p[0] - a.c[0]) / D2R); if (!inARange(a, ang, 1)) continue; const d = Math.abs(dist(p, a.c) - a.r); if (d < bd) { bd = d; best = a; kind = 'a'; } }
  for (const e of liveE(S.ells || [])) { const d = ellDist(e, p); if (d < bd) { bd = d; best = e; kind = 'e'; } }
  return best ? { o: best, kind } : null; }
function trimPlan(p, r) { const H = trimPick(p, r); if (!H) return null; const o = H.o;
  if (H.kind === 'l') { const ts = [...new Set([...cutParams(o), ...lineEllParams(o)].map(t => Math.round(t * 1e5) / 1e5))].sort((x, y) => x - y);
    if (!ts.length) return { o, msg: ['เส้นนี้ไม่มีเส้นอื่นตัดผ่าน', 'ไม่มีจุดตัดให้ Trim ถ้าต้องการเอาออกทั้งเส้น ให้ใช้ "ลบทั้งเส้น"'] };
    const d = sub(o.b, o.a), t = Math.max(0, Math.min(1, dot(sub(p, o.a), d) / (dot(d, d) || 1))); const cuts = [0, ...ts, 1]; let i = 0; while (i < cuts.length - 2 && t > cuts[i + 1]) i++;
    const pt = k => add(o.a, mul(d, k)); const keep = []; if (i > 0) keep.push([0, cuts[i]]); if (i + 1 < cuts.length - 1) keep.push([cuts[i + 1], 1]);
    return { o, kind: 'l', rm: `M${P_(pt(cuts[i]))}L${P_(pt(cuts[i + 1]))}`, apply: () => { o.del = true; return keep.map(([u, v]) => { const n = addPiece(pt(u), pt(v), o); if (o.col) n.col = o.col; if (o.layer) n.layer = o.layer; return n; }); } }; }
  if (H.kind === 'a') { const a = o, full = arcFull(a); const cuts = arcCuts(a); const ang = nang(Math.atan2(p[1] - a.c[1], p[0] - a.c[0]) / D2R); let pieces;
    if (full) { if (cuts.length < 2) return { o, msg: [cuts.length ? 'วงกลมมีจุดตัดเพียง 1 จุด' : 'วงกลมนี้ไม่มีเส้นอื่นตัดหรือสัมผัส', 'วงกลมเต็มวงต้องมีเส้นตัดอย่างน้อย 2 จุดจึงจะ Trim ได้'] }; const c2 = [...cuts, cuts[0] + 360]; pieces = cuts.map((c, i) => [c, c2[i + 1]]); }
    else { const cs = cuts.map(t => { let x = t; while (x < a.a0 - .01) x += 360; while (x > a.a1 + .01) x -= 360; return x; }).filter(x => x > a.a0 + .05 && x < a.a1 - .05).sort((x, y) => x - y); if (!cs.length) return { o, msg: ['ส่วนโค้งนี้ไม่มีเส้นอื่นตัดผ่าน', 'ถ้าต้องการเอาออกทั้งเส้น ใช้ "ลบทั้งเส้น"'] }; const b = [a.a0, ...cs, a.a1]; pieces = b.slice(0, -1).map((x, i) => [x, b[i + 1]]); }
    const hit = pieces.findIndex(([x, y]) => [ang, ang + 360, ang - 360].some(v => v >= x - .01 && v <= y + .01)); if (hit < 0) return null; const [h0, h1] = pieces[hit];
    const keep = full ? [[h1, h0 + 360]] : [[a.a0, h0], [h1, a.a1]].filter(([x, y]) => y - x > .3);
    return { o, kind: 'a', rm: arcD(a.c, a.r, h0, h1), apply: () => { a.del = true; return keep.map(([x, y]) => { const s0 = Math.round(nang(x) * 1000) / 1000; const n = mkArcFrom(a, a.c, a.r, s0, Math.round((s0 + (y - x)) * 1000) / 1000); n.trim = 1; if (a.col) n.col = a.col; return n; }); } }; }
  const e = o, tp = ellParam(e, p); const cuts = ellCuts(e).filter(t => inERange(e, t, -.05) || eFull(e)); let pieces;
  if (eFull(e)) { if (cuts.length < 2) return { o, msg: ['วงรีต้องมีจุดตัดอย่างน้อย 2 จุด', 'เขียนเส้นที่ตัดหรือสัมผัสวงรีก่อน แล้วจึง Trim'] }; const c2 = [...cuts, cuts[0] + 360]; pieces = cuts.map((c, i) => [c, c2[i + 1]]); }
  else { const lo = eT0(e), hi = eT1(e); const cs = cuts.map(t => { let x = t; while (x < lo) x += 360; while (x > hi) x -= 360; return x; }).filter(x => x > lo + .05 && x < hi - .05).sort((x, y) => x - y); if (!cs.length) return { o, msg: ['ช่วงนี้ไม่มีจุดตัด', 'ถ้าต้องการเอาออกทั้งเส้น ใช้ "ลบทั้งเส้น"'] }; const b = [lo, ...cs, hi]; pieces = b.slice(0, -1).map((x, i) => [x, b[i + 1]]); }
  const hit = pieces.findIndex(([x, y]) => [tp, tp + 360, tp - 360].some(v => v >= x && v <= y)); if (hit < 0) return null; const [h0, h1] = pieces[hit];
  const keep = eFull(e) ? [[h1, h0 + 360]] : pieces.filter((_, i) => i !== hit);
  return { o, kind: 'e', rm: ellD(e, h0, h1), apply: () => { e.del = true; return keep.filter(([x, y]) => y - x >= 1.5).map(([x, y]) => { const n = makeEllPiece(e, x, y); if (e.col) n.col = e.col; return n; }); } }; }
function trimAt(p, r, quiet) { const P = trimPlan(p, r);
  if (!P) { if (!quiet) info('แตะบนส่วนของเส้นที่ต้องการตัดออก', 'Trim ใช้ได้กับเส้นตรง วงกลม ส่วนโค้ง และวงรี · ลากเส้นผ่านหลายส่วนเพื่อตัดทีเดียว (Power Trim)'); return 0; }
  if (P.msg) { if (!quiet) info(P.msg[0], P.msg[1], 'trim'); return 0; }
  const made = P.apply(); U.trimPv = null; if (quiet) return 1; bump();
  const bad = made.filter(x => x.err && x.err.cat !== 'line' && !x.err.soft).length; const nm = P.kind === 'l' ? 'เส้นตรง' : P.kind === 'a' ? (arcFull(P.o) ? 'วงกลม' : 'ส่วนโค้ง') : 'วงรี';
  if (!bad) good(`ตัด${nm}แล้ว (Trim) ✓`, P.kind === 'a' && arcFull(P.o) ? 'วงกลมกลายเป็นส่วนโค้ง เหลือเฉพาะส่วนที่ต้องการ' : 'ตัดช่วงที่เลือกออกแล้ว'); else info(`ตัด${nm}แล้ว (Trim)`, 'ส่วนที่เหลือยังไม่ตรงแบบ (สีแดง) ตัดต่อหรือลบออก'); return 1; }
function fenceHits(F) { const H = []; let base = 0;
  for (let i = 0; i < F.length - 1; i++) { const A = F[i], B = F[i + 1], d = sub(B, A), L = Math.hypot(...d); if (L < 1e-6) continue; const at = t => ({ q: add(A, mul(d, t)), s: base + t * L });
    for (const l of live(S.lines)) { const x = segInter(A, B, l.a, l.b); if (x) H.push({ q: x, s: base + dist(A, x) }); }
    for (const a of live(S.arcs)) { const f = sub(A, a.c), AA = dot(d, d), BB = 2 * dot(f, d), CC = dot(f, f) - a.r * a.r, D = BB * BB - 4 * AA * CC; if (D < 0) continue; for (const sg of [-1, 1]) { const t = (-BB + sg * Math.sqrt(D)) / (2 * AA); if (t < 0 || t > 1) continue; const h = at(t); if (inARange(a, nang(Math.atan2(h.q[1] - a.c[1], h.q[0] - a.c[0]) / D2R), 0)) H.push(h); } }
    for (const e of live(S.ells || [])) for (const t of rootsAlong(Math.max(20, Math.ceil(L * 2)), 0, 1, t => ellK(e, add(A, mul(d, t))), t => inERange(e, ellParam(e, add(A, mul(d, t))), 0))) H.push(at(t));
    base += L; }
  return H.sort((x, y) => x.s - y.s); }
function powerTrim(F) { const H = fenceHits(F); if (!H.length) { info('เส้นที่ลากไม่ได้ตัดผ่านวัตถุใด', 'Power Trim: ลากเส้นผ่านส่วนของเส้นที่ต้องการตัดออก (ลากผ่านได้หลายเส้น)'); return; }
  let n = 0; const rr = .02 + (U.k || .3) * .2; batch(() => { for (const h of H) n += trimAt(h.q, rr, true); });
  if (n) good(`Power Trim ✓ ตัดออก ${n} ส่วน`, 'ลากผ่านเส้นอื่นต่อได้ · Enter หรือ Esc = จบ'); else info('ไม่มีส่วนที่ตัดได้', 'ส่วนที่ลากผ่านไม่มีจุดตัดกับเส้นอื่น ใช้ "ลบทั้งเส้น" แทน'); }
function trimHover(p, r) { if (!(S.tool === 'erase' && U.eraseMode === 'trim')) { if (U.trimPv) { U.trimPv = null; renderOver(); } return; } const P = p && trimPlan(p, r); const v = P && P.rm || null; if (v !== U.trimPv) { U.trimPv = v; renderOver(); } }

function erase(p, r) {
  let best = null, bd = r;
  const test = (o, d) => { if (o.err) d -= 0.6; if (d < bd) { bd = d; best = o; } };
  for (const l of liveE(S.lines).reverse()) test(l, segPt(p, l.a, l.b));
  for (const a of liveE(S.arcs).reverse()) { const d = Math.abs(dist(p, a.c) - a.r); const ang = nang(Math.atan2(p[1] - a.c[1], p[0] - a.c[0]) / D2R); const inA = a.a1 - a.a0 >= 359.5 || [ang, ang + 360].some(x => x >= a.a0 - 2 && x <= a.a1 + 2); if (inA) test(a, d); }
  for (const e of liveE(S.ells || [])) test(e, ellDist(e, p));
  for (const m of live(S.marks)) test(m, dist(p, m.p) * 0.8);
  for (const x of live(S.texts || [])) { const w = x.txt.length * x.h * .62, x0 = x.al === 'c' ? x.p[0] - w / 2 : x.p[0]; const dx = Math.max(x0 - p[0], 0, p[0] - x0 - w), dy = Math.max(x.p[1] - p[1], 0, p[1] - x.p[1] - x.h); test(x, Math.hypot(dx, dy) * .8); }
  for (const d of liveE(S.dims)) test(d, dist(p, d.tp || d.p1) * 0.8);
  for (const b of live(S.bal || [])) test(b, Math.min(Math.max(0, dist(p, b.bc) - b.r), segPt(p, b.p, balEdge(b))));
  if (!best && TK.asm) { const R = regAt(p); const h = R && live(S.hatch).find(x => x.reg === R.id); if (h) { h.del = true; bump(); return; } }
  if (!best) { const f = fillAt(p); if (f) { f.del = true; bump(); info('ลบลาย/สีแล้ว', 'กด Ctrl+Z เพื่อย้อนกลับ'); return; } }
  if (!best) { info('ไม่พบเส้นที่จะลบ', 'แตะบนเส้น เครื่องหมาย หรือขนาดที่ต้องการลบ'); return; }
  if (best.a && best.b || best.c) {
    const near = live(S.lines).filter(l => l !== best && (best.c ? Math.abs(dist(l.a, best.c) - best.r) < 3 || Math.abs(dist(l.b, best.c) - best.r) < 3 : segSeg(l.a, l.b, best.a, best.b) < 2.5)).length;
    if (near && !S.shield) warn('tech', 'ควรใช้แผ่นกันลบ (Erasing shield)', 'เส้นนี้อยู่ชิดเส้นอื่น ให้วางแผ่นกันลบ (เปิดปุ่ม "แผ่นกันลบ") ทาบให้ช่องตรงกับเส้นที่จะลบ เพื่อไม่ให้ยางลบไปลบเส้นข้างเคียง', { once: 'shield' + S.n });
  }
  best.del = true; bump();
}
function addMark(p, how) { S.marks.push({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), p: [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000], how }); bump(); }
function scaleFactor() { const [a, b] = S.scale.split(':').map(Number); return a / b; }

/* ---------------- view (zoom / pan) ---------------- */
let svg, gStat, gDraw, gOver, gTool, gWarn;
function fitView() { const W = CFG.paper.w, H = CFG.paper.h; U.view = { x: -92, y: -(H + 16), w: W + 103, h: H + 26 }; applyView(); }
function fitBoard() { const B = CFG.board; const pad = 6; U.view = { x: B.x0 - 22 - pad, y: -B.y1 - 18 - pad, w: (B.x1 - B.x0) + 44 + 2 * pad, h: (B.y1 - B.y0) + 36 + 2 * pad }; applyView(); }
function fitPaper() { const W = CFG.paper.w, H = CFG.paper.h; U.view = { x: -6, y: -(H + 6), w: W + 12, h: H + 12 }; applyView(); }
function applyView() { if (!svg) return; const v = U.view; svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); const r = svg.getBoundingClientRect(); const k = Math.max(v.w / (r.width || 1), v.h / (r.height || 1)); svg.style.setProperty('--k', k.toFixed(4)); U.k = k; }
function zoomAt(f, cx, cy) { const v = U.view; const nw = Math.min(1500, Math.max(25, v.w / f)); const s = nw / v.w; U.view = { x: cx - (cx - v.x) * s, y: cy - (cy - v.y) * s, w: nw, h: v.h * s }; applyView(); }
function toSvg(e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = svg.getScreenCTM(); if (!m) return [0, 0]; const q = pt.matrixTransform(m.inverse()); return [q.x, q.y]; }
const toPaper = e => { const q = toSvg(e); return [q[0], -q[1]]; };

/* ---------------- rendering ---------------- */
const P = p => `${f2(p[0])} ${f2(-p[1])}`;
function clipLn(p, d, x0, y0, x1, y1) { let t0 = -1e9, t1 = 1e9; for (const [pp, dd, lo, hi] of [[p[0], d[0], x0, x1], [p[1], d[1], y0, y1]]) { if (Math.abs(dd) < 1e-12) { if (pp < lo || pp > hi) return null; continue; } let a = (lo - pp) / dd, b = (hi - pp) / dd; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } return t0 < t1 ? [add(p, mul(d, t0)), add(p, mul(d, t1))] : null; }
function isoGrid(gs) { const c = Math.cos(30 * D2R), x0 = 10, y0 = 10, x1 = FRAME.x1, y1 = FRAME.y1; let g = ''; const ln = (q, cls) => { if (q) g += `<path class="${cls}" d="M${P(q[0])}L${P(q[1])}"/>`; }; const mj = gs < 10 ? Math.round(10 / gs) : 5;
  let k = 0; for (let x = x0; x <= x1 + .01; x += gs * c, k++) ln([[x, y0], [x, y1]], k % mj ? 'g5' : 'g10');
  const span = (x1 - x0) * Math.tan(30 * D2R), j0 = -Math.ceil(span / gs), j1 = Math.ceil((y1 - y0 + span) / gs); for (let j = j0; j <= j1; j++) { const cl = ((j % mj) + mj) % mj ? 'g5' : 'g10'; ln(clipLn([x0, y0 + j * gs], [c, .5], x0, y0, x1, y1), cl); ln(clipLn([x0, y0 + j * gs], [c, -.5], x0, y0, x1, y1), cl); }
  return g; }
function renderStatic() {
  const B = CFG.board, W = CFG.paper.w, H = CFG.paper.h;
  let s = `<defs><linearGradient id="woodg" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#d9ad6c"/><stop offset=".5" stop-color="#c99a5b"/><stop offset="1" stop-color="#b88848"/></linearGradient></defs>`;
  s += `<rect class="woodg" x="${B.x0}" y="${-B.y1}" width="${B.x1 - B.x0}" height="${B.y1 - B.y0}" rx="3"/>`;
  s += `<rect x="${B.x0 - 1.5}" y="${-B.y1}" width="3" height="${B.y1 - B.y0}" fill="#7a5328"/><text x="${B.x0 + 3}" y="${-B.y1 + 7}" font-size="4.2" fill="#6b4520">ขอบใช้งานซ้าย (Working edge)</text>`;
  s += `<rect class="paper" x="0" y="${-H}" width="${W}" height="${H}"/>`;
  if (TK && TK.free && S.ref && S.ref.src && S.ref.under) { const R = S.ref, k = (R.sc || 100) / 100, w = R.fw * k, h = w * R.h / R.w; s += `<image class="refimg" href="${R.src}" x="${f2(R.x)}" y="${f2(-(R.y + h))}" width="${f2(w)}" height="${f2(h)}" opacity="${(R.op || 35) / 100}" preserveAspectRatio="none"/>`; }
  if (U.grid && isoMode()) { s += `<g class="grid">${isoGrid(aid().gsp)}</g>`; } else if (U.grid) { const gs = aid().gsp, mj = gs < 10 ? 10 : 50, isM = v => Math.abs(v / mj - Math.round(v / mj)) < 1e-6; let g = ''; for (let x = 10; x <= FRAME.x1 + .01; x += gs) g += `<path class="${isM(x) ? 'g10' : 'g5'}" d="M${f2(x)} -10V${-FRAME.y1}"/>`; for (let y = 10; y <= FRAME.y1 + .01; y += gs) g += `<path class="${isM(y) ? 'g10' : 'g5'}" d="M10 ${f2(-y)}H${FRAME.x1}"/>`; s += `<g class="grid">${g}</g>`; }
  for (const [x, y] of [[0, H], [W, H], [0, 0], [W, 0]]) s += `<rect class="tape" x="${x - 9}" y="${-y - 4}" width="18" height="8" transform="rotate(${(x ? -1 : 1) * (y ? 35 : -35)} ${x} ${-y})"/>`;
  s += `<rect class="frame" x="10" y="${-H + 10}" width="${W - 20}" height="${H - 20}"/>`;
  // title block (attributes editable: tap the table)
  { const V = tbVals(); const tx = TBLK.x0, ty = 10, tw = 110; const L = (x, y, t) => `<text class="tbt" x="${x}" y="${-y}">${t}</text>`, B = (x, y, t, k) => `<text class="tbt b${k ? ' ' + k : ''}" x="${x}" y="${-y}">${esc(t)}</text>`;
    s += `<g class="tblock"><rect class="tbl" x="${tx}" y="${-52}" width="${tw}" height="42" fill="#fff" fill-opacity=".01"/><path class="tbl" d="M${tx} ${-43}H${tx + tw}M${tx} ${-34}H${tx + tw}M${tx} ${-22}H${tx + tw}M${tx + 70} ${-52}V${-10}"/>`;
    s += L(tx + 1.5, 49.2, 'สถานศึกษา/แผนก (School)') + B(tx + 1.5, 44.4, V.school, 'tsm') + L(tx + 71.5, 49.2, 'ตรวจโดย (Checked)') + B(tx + 71.5, 44.4, V.checked, 'tsm');
    s += L(tx + 1.5, 40.2, 'เขียนโดย (Drawn by)') + B(tx + 1.5, 35.4, V.name, 'tsm') + L(tx + 71.5, 40.2, 'วันที่ (Date)') + B(tx + 71.5, 35.4, V.date, 'tsm');
    s += L(tx + 1.5, 30.5, 'ชื่อชิ้นงาน (Title)') + B(tx + 1.5, 24, V.title) + L(tx + 71.5, 30.5, 'รหัส (No.)') + B(tx + 71.5, 24, V.code);
    { const pj = V.proj === 'first' || V.proj === 'third', sx = tx + 46; // bottom row: projection | symbol | scale | sheet size
      s += `<path class="tbl" d="${pj ? `M${sx} -22V-10` : ''}M${tx + 99} -22V-10"/>`;
      s += L(tx + 1.5, 18.2, 'การฉายภาพ (Projection)') + B(tx + 1.5, 12.6, V.proj === 'first' ? 'มุมที่ 1 (First angle)' : V.proj === 'third' ? 'มุมที่ 3 (Third angle)' : 'ไอโซเมตริก (Isometric)', 'tsm');
      s += L(tx + 71.5, 18.2, 'มาตราส่วน (Scale)') + B(tx + 71.5, 12, V.scale) + L(tx + 82.5, 12, 'หน่วย ' + esc(V.unit)) + L(tx + 100.3, 18.2, 'ขนาด') + B(tx + 100.3, 12, PAPERK.slice(0, 2));
      if (pj) { // ISO 5456-2 symbol, h = 3.5: frustum 3.5→7 long 7, circles Ø7/Ø3.5, small end of the cone on the left in both methods
        const cx = sx + 12, cy = -16, fx = V.proj === 'first' ? cx - 9 : cx + 2, ox = V.proj === 'first' ? cx + 5.5 : cx - 5.5;
        s += `<g class="tbl tbsym"><path d="M${fx} ${cy - 1.75}L${fx + 7} ${cy - 3.5}V${cy + 3.5}L${fx} ${cy + 1.75}Z"/><circle cx="${ox}" cy="${cy}" r="3.5"/><circle cx="${ox}" cy="${cy}" r="1.75"/><path class="tbcl" d="M${cx - 10.5} ${cy}H${cx + 10.5}M${ox} ${cy - 4.8}V${cy + 4.8}"/></g>`; } }
    if (!TK.asm) s += `<text class="tbhint" x="${tx + tw}" y="${-53.2}" text-anchor="end">แตะตารางเพื่อแก้ไข ✎</text>`; s += '</g>'; }
  if (S.finished && S.result) s += scoreStrip();
  // start marks
  for (const m of TK.starts) s += `<g><circle class="sm" cx="${f2(m.p[0])}" cy="${f2(-m.p[1])}" r="1.6"/><path class="sm" d="M${f2(m.p[0] - 3)} ${f2(-m.p[1])}h6M${f2(m.p[0])} ${f2(-m.p[1] - 3)}v6"/><text class="smt" x="${f2(m.p[0] - 2.4)}" y="${f2(-m.p[1] + 5.5)}" text-anchor="end">จุดเริ่ม S</text></g>`;
  gStat.innerHTML = s;
}
function modeTxt() { return S.mode === 'test' ? 'โหมดทดสอบ (Test)' : 'โหมดฝึก (Tutorial)'; }
function angN() { return TK && TK.third ? 3 : 1; }
function kindTxt() { return TK.asm ? 'ภาพประกอบ (Assembly)' : S.kind === 'ortho' ? (TK.third ? 'ภาพฉายมุมที่ 3 (Third angle)' : 'ภาพฉายมุมที่ 1 (First angle)') : 'ภาพไอโซเมตริก (Isometric)'; }
function subTime(t) { try { return new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(t).toLocaleString(); } }
function scoreStrip() { const R = S.result, W = CFG.paper.w; const rows = R.rows.map(r => `${r.th} ${r.v}/${r.max}`).join(' · ');
  return `<g class="gscore"><rect class="scb" x="10" y="-9.2" width="${W - 20}" height="8.4" rx="1"/><text class="sct" x="12" y="-5.6"><tspan class="scg">คะแนน ${R.score}/100 ${esc(R.grade)}</tspan>${S.stu ? ' · ' + esc(stuTxt()) : ''} · ${esc(TK.p.code)} · ${modeTxt()} · ส่ง ${esc(subTime(S.finished))} · ใช้เวลา ${Math.max(1, Math.round(S.used / 60000))} นาที</text><text class="sct sm2" x="12" y="-2.1"${rows.length * 1.55 > W - 24 ? ` textLength="${W - 24}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(rows)}</text></g>`; }
function arcPath(c, r, a0, a1) {
  if (a1 - a0 >= 359.5) return `M${f2(c[0] + r)} ${f2(-c[1])}A${r} ${r} 0 1 0 ${f2(c[0] - r)} ${f2(-c[1])}A${r} ${r} 0 1 0 ${f2(c[0] + r)} ${f2(-c[1])}`;
  const p0 = [c[0] + r * Math.cos(a0 * D2R), c[1] + r * Math.sin(a0 * D2R)], p1 = [c[0] + r * Math.cos(a1 * D2R), c[1] + r * Math.sin(a1 * D2R)];
  return `M${P(p0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${P(p1)}`;
}
function renderDraw() {
  let s = fillsSVG(), w = '';
  for (const m of live(S.marks)) { const [x, y] = m.p; s += `<path class="mk" d="M${f2(x - 1.2)} ${f2(-y - 1.2)}L${f2(x + 1.2)} ${f2(-y + 1.2)}M${f2(x - 1.2)} ${f2(-y + 1.2)}L${f2(x + 1.2)} ${f2(-y - 1.2)}"/>`; }
  const cls = o => `ln t-${o.t} ${o.t === 'cons' ? '' : 'p-' + o.pen}${o.err ? (o.err.soft ? ' soft' : ' bad') : ''}`;
  if (TK.asm) { for (const h of live(S.hatch)) { const R = regOf(h.reg); if (!R) continue; s += `<path class="ln t-thin p-${h.pen}${h.err ? ' bad' : ''}" d="${hatchSegs(R.polys, h.ang, h.sp, h.pat).map(([a, b]) => `M${P(a)}L${P(b)}`).join('')}"/>`; if (h.err) w += warnMark(h.tp, h.id); }
    for (const b of live(S.bal)) { s += balSVG(b); if (b.err) w += warnMark(b.bc, b.id); } s += plSVG(); }
  for (const l of liveV(S.lines)) { s += `<path class="${cls(l)}"${sty(l)} d="M${P(l.a)}L${P(l.b)}"/>`; if (l.err) w += warnMark(add(l.a, mul(sub(l.b, l.a), .5)), l.id); }
  for (const a of liveV(S.arcs)) { s += `<path class="${cls(a)}"${sty(a)} d="${arcPath(a.c, a.r, a.a0, a.a1)}"/>`; if (a.err) w += warnMark(arcPt(a, a.a1 - a.a0 >= 359.5 ? 45 : (a.a0 + a.a1) / 2), a.id); }
  for (const e of liveV(S.ells || [])) { const pd = ellPath(e); s += pd ? `<path class="${cls(e)}"${sty(e)} d="${pd}" fill="none"/>` : `<ellipse class="${cls(e)}"${sty(e)} cx="${f2(e.c[0])}" cy="${f2(-e.c[1])}" rx="${f2(e.rx)}" ry="${f2(e.ry)}" transform="rotate(${f2(-e.rot)} ${f2(e.c[0])} ${f2(-e.c[1])})"/>`; if (e.err) w += warnMark(ellPt(e, eFull(e) ? 45 : (eT0(e) + eT1(e)) / 2), e.id); }
  for (const d of liveV(S.dims)) s += colorize(dimSVG(d), d);
  for (const x of liveV(S.texts || [])) s += `<text class="ltr"${x.col ? ` data-col="${x.col}"` : ''} x="${f2(x.p[0])}" y="${f2(-x.p[1])}" style="font-size:${f2(x.h * 1.42)}px${x.col ? ';fill:' + x.col : colMode() ? ';fill:' + layOf(x).color : ''}" text-anchor="${x.al === 'c' ? 'middle' : 'start'}">${esc(x.txt)}</text>`;
  for (const d of live(S.dims)) if (d.err) w += warnMark(d.tp, d.id);
  gDraw.innerHTML = s; gWarn.innerHTML = w;
}
function warnMark(p, id) { const k = Math.min(3, Math.max(1, (U.k || .3) * 18)); return `<g class="warn" data-id="${id}" transform="translate(${f2(p[0])} ${f2(-p[1])}) scale(${f2(k / 6)})"><path d="M0 -7L7 5H-7Z" fill="#ffcc00" stroke="#c62828" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 -2.5v4" stroke="#c62828" stroke-width="1.6" stroke-linecap="round"/><circle cy="3.4" r=".9" fill="#c62828"/></g>`; }
function arrowHead(tip, u, bad) { const b = sub(tip, mul(u, 3)), n = [-u[1], u[0]]; return `<path class="ah${bad ? ' bad' : ''}" d="M${P(tip)}L${P(add(b, mul(n, .5)))}L${P(sub(b, mul(n, .5)))}Z"/>`; } // ISO 129: closed filled, width:length = 1:3, same size on the whole sheet
// ISO 129-1: an extension line starts at the outermost edge of the view on the dimension side, never runs across the view
// (dir 0 = vertical extension line at x = p[0]; dir 1 = horizontal at y = p[1]); falls back to the tapped point
function extFrom(k, p, dir, side) { if (!TK || !TK.lines || S.kind !== 'ortho') return p; const val = dir === 0 ? p[0] : p[1], o = 1 - dir; const ax = dir === 0 ? 0 : 1;
  for (const ty of [['vis'], ['hid'], ['cen', 'thin']]) { let best = null; const take = q => { if (best === null || (side > 0 ? q > best : q < best)) best = q; };
    for (const l of TK.lines) { if (l.view !== k || !ty.includes(l.type)) continue; const da = l.a[ax] - val, db = l.b[ax] - val;
      if (Math.abs(da) < .02 && Math.abs(db) < .02) { take(l.a[o]); take(l.b[o]); continue; } if (Math.abs(da) < .02) take(l.a[o]); if (Math.abs(db) < .02) take(l.b[o]); if (da * db < 0) take(l.a[o] + (l.b[o] - l.a[o]) * da / (da - db)); }
    for (const a of TK.arcs || []) { if (a.view !== k || !ty.includes(a.type)) continue; const dd = val - a.c[ax]; if (Math.abs(dd) > a.r + .02) continue; const h = Math.sqrt(Math.max(0, a.r * a.r - dd * dd)); for (const sg of [1, -1]) { const q = [0, 0]; q[ax] = val; q[o] = a.c[o] + sg * h; const an = nang(Math.atan2(q[1] - a.c[1], q[0] - a.c[0]) / D2R); let t = an - a.a0; while (t < -1e-6) t += 360; if (t <= a.a1 - a.a0 + .5) take(q[o]); } }
    if (best !== null) { const q = p.slice(); q[o] = side > 0 ? Math.max(best, p[o]) : Math.min(best, p[o]); return q; } }
  return p; }
function dimGeom(d) {
  if (d.kind === 'AL' || d.kind === 'IS') { const e = d.e, a = add(d.p1, mul(e, d.off)), b = add(d.p2, mul(e, d.off)); const u = nrm(sub(b, a)); let ang = Math.atan2(u[1], u[0]) / D2R; if (ang > 90.5) ang -= 180; if (ang < -89.5) ang += 180; const n = [-Math.sin(ang * D2R), Math.cos(ang * D2R)]; const tp = add(mul(add(a, b), .5), mul(n, 1.3)); return { e: [[d.p1, a], [d.p2, b]], a, b, tp, rot: -ang, tp0: tp }; }
  const k = viewOfPt(d.p1); const box = TK.views[k].box;
  if (d.kind === 'H') { const y = d.side > 0 ? box[3] + d.off : box[1] - d.off; const x1 = Math.min(d.p1[0], d.p2[0]), x2 = Math.max(d.p1[0], d.p2[0]); const e = [[extFrom(k, d.p1, 0, d.side), [d.p1[0], y]], [extFrom(k, d.p2, 0, d.side), [d.p2[0], y]]]; return { e, a: [x1, y], b: [x2, y], tp: [(x1 + x2) / 2, y + 1.2], rot: 0 }; }
  const x = d.side > 0 ? box[2] + d.off : box[0] - d.off; const y1 = Math.min(d.p1[1], d.p2[1]), y2 = Math.max(d.p1[1], d.p2[1]); const e = [[extFrom(k, d.p1, 1, d.side), [x, d.p1[1]]], [extFrom(k, d.p2, 1, d.side), [x, d.p2[1]]]]; return { e, a: [x, y1], b: [x, y2], tp: [x - 1.2, (y1 + y2) / 2], rot: -90 };
}
function angGeom() { const G = U.dimG; if (!G || G.l.length < 2) return null; const [A, B] = G.l.map(x => ({ l: S.lines.find(o => o.id === x.id), p: x.p })); if (!A.l || !B.l) return null; const X = lineX(A.l.a, A.l.b, B.l.a, B.l.b); if (!X) return null;
  const ray = q => { const u = nrm(sub(q.l.b, q.l.a)); return dot(sub(q.p, X), u) >= 0 ? u : mul(u, -1); }; const u1 = ray(A), u2 = ray(B); let a0 = nang(Math.atan2(u1[1], u1[0]) / D2R), a1 = nang(Math.atan2(u2[1], u2[0]) / D2R); let sw = a1 - a0; while (sw < 0) sw += 360; if (sw > 180) { [a0, a1] = [a1, a0]; sw = 360 - sw; }
  return { c: [Math.round(X[0] * 1000) / 1000, Math.round(X[1] * 1000) / 1000], a0, a1: a0 + sw, val: sw }; }
function dimSVG(d) {
  if (d.kind === 'G' || d.kind === 'LA') { const bad = !!d.err; const R = d.kind === 'G' ? d.r : d.r + d.off; const m = (d.a0 + d.a1) / 2; let s = `<path class="dim${bad ? ' bad' : ''}" d="${arcPath(d.c, R, d.a0, d.a1)}"/>`; const tp0 = arcPt({ c: d.c, r: R }, d.a0), tp1 = arcPt({ c: d.c, r: R }, d.a1); const t0 = [-Math.sin(d.a0 * D2R), Math.cos(d.a0 * D2R)];
    s += arrowHead(tp0, mul(t0, -1), bad) + arrowHead(tp1, [Math.sin(d.a1 * D2R), -Math.cos(d.a1 * D2R)], bad);
    if (d.kind === 'LA') for (const a of [d.a0, d.a1]) { const q0 = arcPt(d, a), q1 = arcPt({ c: d.c, r: R + 2 }, a); s += `<path class="dim${bad ? ' bad' : ''}" d="M${P(arcPt({ c: d.c, r: d.r + 1 }, a))}L${P(q1)}"/>`; }
    d.tp = arcPt({ c: d.c, r: R + 2.2 }, m); s += `<text class="dtx${bad ? ' bad' : ''}" x="${f2(d.tp[0])}" y="${f2(-d.tp[1] + 1.2)}" text-anchor="middle">${d.kind === 'LA' ? '⌒' : ''}${esc(d.val)}${d.kind === 'G' ? '°' : ''}</text>`; return s; }
  if (d.kind === 'N') { const bad = !!d.err; const sh = d.q[0] >= d.p[0] ? 1 : -1; const end = add(d.q, [sh * 4, 0]); const u = nrm(sub(d.p, d.q)); let s = `<path class="dim${bad ? ' bad' : ''}" d="M${P(d.p)}L${P(d.q)}L${P(end)}"/>` + (d.dot ? `<circle cx="${f2(d.p[0])}" cy="${f2(-d.p[1])}" r=".6" class="ah${bad ? ' bad' : ''}"/>` : arrowHead(d.p, u, bad)); d.tp = add(end, [sh * .8, -.4]); s += `<text class="dtx${bad ? ' bad' : ''}" x="${f2(d.tp[0])}" y="${f2(-d.tp[1] - .6)}" text-anchor="${sh > 0 ? 'start' : 'end'}">${esc(d.txt)}</text>`; return s; }
  const bad = !!d.err; let s = '';
  if (d.kind === 'D' || d.kind === 'R') {
    const la = d.la || 45; const u = [Math.cos(la * D2R), Math.sin(la * D2R)]; const tip = add(d.c, mul(u, d.r)); const knee = add(d.c, mul(u, d.r + 8)); const end = add(knee, [u[0] >= 0 ? 9 : -9, 0]);
    s += `<path class="dim${bad ? ' bad' : ''}" d="M${P(d.kind === 'D' ? sub(d.c, mul(u, d.r)) : tip)}L${P(knee)}L${P(end)}"/>` + arrowHead(tip, mul(u, -1), bad) + (d.kind === 'D' ? arrowHead(sub(d.c, mul(u, d.r)), u, bad) : '');
    d.tp = add(knee, [u[0] >= 0 ? 4.5 : -4.5, 1.2]); s += `<text class="dtx${bad ? ' bad' : ''}" x="${f2(d.tp[0])}" y="${f2(-d.tp[1])}" text-anchor="middle">${d.kind === 'D' ? 'Ø' : 'R'}${esc(d.val)}</text>`; return s;
  }
  const g = dimGeom(d); d.tp = g.tp;
  for (const [p, q] of g.e) { const u = nrm(sub(q, p)); s += `<path class="dim${bad ? ' bad' : ''}" d="M${P(add(p, mul(u, 1)))}L${P(add(q, mul(u, 2)))}"/>`; }
  const u = nrm(sub(g.b, g.a)); s += `<path class="dim${bad ? ' bad' : ''}" d="M${P(g.a)}L${P(g.b)}"/>` + arrowHead(g.a, mul(u, -1), bad) + arrowHead(g.b, u, bad);
  s += `<text class="dtx${bad ? ' bad' : ''}" x="${f2(g.tp[0])}" y="${f2(-g.tp[1])}" text-anchor="middle"${g.rot ? ` transform="rotate(${f2(g.rot)} ${f2(g.tp[0])} ${f2(-g.tp[1])})"` : ''}>${esc(d.val)}</text>`;
  return s;
}
function renderOver() {
  let s = '';
  // tutorial ghost target
  const C = S.mode === 'tut' && !S.finished ? coachNext() : null;
  if (C && C.ghost && !U.ghostOff) { const g = C.ghost; if (g.l) s += `<path class="ghost" d="M${P(g.l[0])}L${P(g.l[1])}"/>`; if (g.arc) s += `<path class="ghost" d="${arcPath(g.arc.c, g.arc.r, g.arc.a0, g.arc.a1)}"/>`; if (g.ell) s += `<path class="ghost" fill="none" d="${ellPath({ ...g.ell, t1: Math.min(g.ell.t1, g.ell.t0 + 359.9) })}"/>`; if (g.p) s += `<circle class="tgt" cx="${f2(g.p[0])}" cy="${f2(-g.p[1])}" r="${f2(Math.max(1.4, (U.k || .3) * 9))}"/>`; if (g.q) s += `<circle class="tgt" cx="${f2(g.q[0])}" cy="${f2(-g.q[1])}" r="${f2(Math.max(1.2, (U.k || .3) * 7))}" style="stroke:#7b3fe4"/>`; }
  // snap points near the current tool, small
  const r = Math.max(.5, (U.k || .3) * 3.2);
  if (['tsq', 'sq45', 'sq30', 'comp', 'scale', 'prot', 'conn', 'dim'].includes(S.tool)) for (const q of snapPoints()) s += `<circle class="snapd" cx="${f2(q.p[0])}" cy="${f2(-q.p[1])}" r="${f2(r * .55)}" opacity=".55"/>`;
  if (U.grid && U.hover) s += `<path class="guide" d="M10 ${f2(-U.hover[1])}H${FRAME.x1}M${f2(U.hover[0])} -10V${-FRAME.y1}"/>`;
  if (U.guide) s += `<path class="guide on" d="${U.guide}"/>`;
  s += aidOverlay(r);
  // previews
  if (U.start) { s += `<circle class="snap" cx="${f2(U.start.p[0])}" cy="${f2(-U.start.p[1])}" r="${f2(r * 1.8)}" style="stroke:#ff8a00"/><circle cx="${f2(U.start.p[0])}" cy="${f2(-U.start.p[1])}" r="${f2(r * .7)}" fill="#ff8a00"/><text class="stlab" x="${f2(U.start.p[0] + r * 2.2)}" y="${f2(-U.start.p[1] + r * 3.4)}" style="font-size:${f2(r * 3.6)}px">จุดเริ่ม</text>`; if (U.moved) s += `<circle cx="${f2(U.moved[0])}" cy="${f2(-U.moved[1])}" r="${f2(r * 1.4)}" fill="none" stroke="#999" stroke-dasharray="1 1"/>`; { const u = mul(U.start.e.u, U.dir), k = r * 12; const t = add(U.start.p, mul(u, k)); s += `<path class="dirar" d="M${P(add(U.start.p, mul(u, r * 2.2)))}L${P(t)}" style="stroke-width:${f2(r * .45)}px"/>` + `<path d="M${P(t)}L${P(add(sub(t, mul(u, r * 1.6)), mul([-u[1], u[0]], r * .9)))}L${P(sub(sub(t, mul(u, r * 1.6)), mul([-u[1], u[0]], r * .9)))}Z" fill="#ff8a00"/>`; } const L = num(U.len); if (L > 0) { const back = num(U.back) || 0; const a = add(U.start.p, mul(U.start.e.u, -U.dir * back)); const b = add(a, mul(U.start.e.u, U.dir * L)); s += `<path class="prev" d="M${P(a)}L${P(b)}"/>`; } }
  if (U.connA) s += `<circle class="snap" cx="${f2(U.connA[0])}" cy="${f2(-U.connA[1])}" r="${f2(r * 1.8)}" style="stroke:#ff8a00"/>`;
  if (U.dimBase && S.tool === 'dim') s += `<circle class="tgt" cx="${f2(U.dimBase[0])}" cy="${f2(-U.dimBase[1])}" r="${f2(r * 2)}" style="stroke:#7b3fe4"/>`;
  for (const p of U.dimPts) s += `<circle class="snap" cx="${f2(p[0])}" cy="${f2(-p[1])}" r="${f2(r * 1.8)}" style="stroke:#ff8a00"/>`;
  if (U.dimArc) s += `<path class="prev" d="${arcPath(U.dimArc.c, U.dimArc.r, 0, 360)}"/>`;
  if (S.tool === 'dim' && U.dimPts.length === 2) { const A = U.dimKind === 'A' ? U.dimAuto : { kind: U.dimKind, side: U.dimSide }; if (A) { const pd = { kind: A.kind, p1: U.dimPts[0], p2: U.dimPts[1], side: A.side, e: A.e, off: num(U.dimOff) || 10, val: U.dimVal || '?' }; s += `<g class="dimprev">${dimSVG(pd)}</g>`; } }
  if (S.tool === 'text' && txtObj()) { const b = textBox(txtObj()); s += `<rect x="${f2(b[0] - .8)}" y="${f2(-b[3] - .8)}" width="${f2(b[2] - b[0] + 1.6)}" height="${f2(b[3] - b[1] + 1.6)}" fill="rgba(95,211,255,.12)" stroke="#0a7cc2" stroke-width=".3" stroke-dasharray="1.2 .8"/>`; }
  if (S.tool === 'text' && U.txtPos) { const q = U.txtPos, hh = num(U.txtH || '3.5'); s += `<path d="M${f2(q[0] - 1.5)} ${f2(-q[1])}h3M${f2(q[0])} ${f2(-q[1] - 1.5)}v3" stroke="#ff8a00" stroke-width=".35"/>`; if (U.txtVal) s += `<text class="ltr" x="${f2(q[0])}" y="${f2(-q[1])}" style="font-size:${f2(hh * 1.42)}px;opacity:.5" text-anchor="${U.txtAl === 'c' ? 'middle' : 'start'}">${esc(U.txtVal)}</text>`; }
  { const o = (S.tool === 'sel' || !S.tool) && selObj(); if (o && o.a && (U.selOp === 'ext' || U.selOp === 'extTo')) { const w = U.extE || 'b'; for (const [k, q] of [['a', o.a], ['b', o.b]]) if (w === k || w === 'both') s += `<circle cx="${f2(q[0])}" cy="${f2(-q[1])}" r="${f2(r * 1.8)}" fill="none" stroke="#ff8a00" stroke-width="${f2(r * .45)}"/>`; } if (o) s += o.a ? `<path d="M${P(o.a)}L${P(o.b)}" stroke="#5fd3ff" stroke-opacity=".7" stroke-width="${f2(r * 1.1)}" stroke-linecap="round" fill="none"/>` : `<path d="${arcPath(o.c, o.r, o.a0, o.a1)}" stroke="#5fd3ff" stroke-opacity=".7" stroke-width="${f2(r * 1.1)}" fill="none"/>`; }
  if (U.pickStart === 'ref' && U.pickRefP) { const R = U.pickRefP; s += `<circle cx="${f2(R[0])}" cy="${f2(-R[1])}" r="${f2(r * 2)}" fill="none" stroke="#7b3fe4" stroke-width="${f2(r * .4)}"/>`; const dx = num(U.offX) || 0, dy = num(U.offY) || 0; if (dx || dy) { const T = [R[0] + dx, R[1] + dy]; s += `<path d="M${P(R)}H${f2(T[0])}V${f2(-T[1])}" fill="none" stroke="#7b3fe4" stroke-width="${f2(r * .25)}" stroke-dasharray="${f2(r * .8)} ${f2(r * .5)}"/><path d="M${f2(T[0] - r * 2)} ${f2(-T[1])}h${f2(r * 4)}M${f2(T[0])} ${f2(-T[1] - r * 2)}v${f2(r * 4)}" stroke="#ff8a00" stroke-width="${f2(r * .4)}"/>`; } }
  if (U.lastEnd && ['tsq', 'sq45', 'sq30'].includes(S.tool) && !(U.start && dist(U.start.p, U.lastEnd) < .05)) s += `<circle cx="${f2(U.lastEnd[0])}" cy="${f2(-U.lastEnd[1])}" r="${f2(r * 1.6)}" fill="none" stroke="#2a9d4b" stroke-width="${f2(r * .35)}" stroke-dasharray="${f2(r * .6)} ${f2(r * .4)}"/>`;
  { const o = (S.tool === 'sel' || !S.tool) && U.selOp === 'rot' && selObj(); if (o) s += rotPreview(o); }
  if (S.tool === 'lib' && U.libP && U.lib) { const G = libGeom(U.lib, U.libP); s += `<path class="prev" d="${G.lines.map(g => `M${P(g.a)}L${P(g.b)}`).join('')}${G.arcs.map(a => arcPath(a.c, a.r, 0, 360)).join('')}"/><circle class="snap" cx="${f2(U.libP[0])}" cy="${f2(-U.libP[1])}" r="${f2(r * 1.8)}" style="stroke:#ff8a00"/>`; }
  if (S.tool === 'bal' && U.balP) s += `<circle cx="${f2(U.balP[0])}" cy="${f2(-U.balP[1])}" r="${f2(Math.max(.7, r * .8))}" fill="#ff8a00"/>${U.hover ? `<path d="M${P(U.balP)}L${P(U.hover)}" stroke="#ff8a00" stroke-width="${f2(r * .3)}" stroke-dasharray="${f2(r)} ${f2(r * .6)}"/>` : ''}`;
  if (S.tool === 'hatch' && TK.asm) for (const R of TK.asm.regs) if (!live(S.hatch).some(h => h.reg === R.id)) s += `<path d="${R.polys.map(pl => 'M' + pl.map(q => P(q)).join('L') + 'Z').join('')}" fill="rgba(95,211,255,.13)" fill-rule="evenodd" stroke="none"/>`;
  if (U.moveS) { const B = layoutBox(TK); const ok = !fitsFrame(B).length; s += `<rect x="${f2(B[0])}" y="${f2(-B[3])}" width="${f2(B[2] - B[0])}" height="${f2(B[3] - B[1])}" fill="${ok ? 'rgba(42,157,75,.06)' : 'rgba(255,77,61,.08)'}" stroke="${ok ? '#2a9d4b' : '#ff4d3d'}" stroke-width=".5" stroke-dasharray="3 2"/>`; const S0 = TK.starts[0].p; s += `<circle cx="${f2(S0[0])}" cy="${f2(-S0[1])}" r="3.2" fill="none" stroke="#7b3fe4" stroke-width=".8"/>`; }
  if (S.tool === 'line' && U.ln && U.ln.p) { const L = U.ln, a = U.lnMouse && U.mouse ? lnHoverAng() : L.ang; let d = U.lnMouse && U.mouse ? Math.max(0, dot(sub(U.mouse, L.p), [Math.cos(a * D2R), Math.sin(a * D2R)])) : 25; if (U.lnMouse && U.mouse && !U.lnExact) d = Math.max(0, rStep(d)); const typed = num(U.lnIn); if (typed > 0) d = typed; const q = lnPolar(d || 1, a);
    s += `<circle cx="${f2(L.p[0])}" cy="${f2(-L.p[1])}" r="${f2(r * 1.6)}" fill="none" stroke="#ff8a00" stroke-width="${f2(r * .35)}"/><path class="prev" d="M${P(L.p)}L${P(q)}"/><text x="${f2(q[0] + 2)}" y="${f2(-q[1] - 2)}" font-size="${f2(Math.max(2.4, r * 2.2))}" fill="#0a7cc2">${fmt(Math.round(d * 10) / 10)} &lt;${fmt(a)}°</text>`; }
  if (S.tool === 'ell' && U.ell) { const G = ellGeom(U.ell); if (!G.why && G.t1 - G.t0 < 359.5) s += `<path class="prev" fill="none" d="${ellPath(G)}"/>`; else if (!G.why) s += `<ellipse class="prev" cx="${f2(G.c[0])}" cy="${f2(-G.c[1])}" rx="${f2(G.rx)}" ry="${f2(G.ry)}" fill="none" transform="rotate(${f2(-G.rot)} ${f2(G.c[0])} ${f2(-G.c[1])})"/>`; }
  if (S.tool === 'fil' && U.fil && U.fil.l1) { const l = S.lines.find(x => x.id === U.fil.l1.id); if (l) s += `<path d="M${P(l.a)}L${P(l.b)}" stroke="#ff8a00" stroke-width="${f2(r * .7)}" stroke-opacity=".6"/>`; }
  if (S.tool === 'ldr' && U.ldr && U.ldr.p) { const L = U.ldr; s += `<circle cx="${f2(L.p[0])}" cy="${f2(-L.p[1])}" r="1" fill="#ff8a00"/>`; if (L.q) s += `<path class="prev" d="M${P(L.p)}L${P(L.q)}h${L.q[0] >= L.p[0] ? 4 : -4}"/>`; else if (U.hover) s += `<path class="prev" d="M${P(L.p)}L${P(U.hover)}"/>`; }
  if (S.tool === 'match' && U.mSrc) { const o = [...S.lines, ...S.arcs].find(x => x.id === U.mSrc && !x.del); if (o) s += o.a ? `<path d="M${P(o.a)}L${P(o.b)}" stroke="#ffb300" stroke-width="${f2(r * .8)}" stroke-opacity=".55"/>` : `<path d="${arcPath(o.c, o.r, o.a0, o.a1)}" fill="none" stroke="#ffb300" stroke-width="${f2(r * .8)}" stroke-opacity=".55"/>`; }
  s += ccOver(r) + ccOverStatic();
  s = guidesSVG() + s;
  gOver.innerHTML = s;
}
function renderTools() {
  let s = ''; const B = CFG.board;
  // T-square is always on the board once attached
  const g = tsqGeom();
  if (g) {
    const y = g.y, wB = CFG.tsqW;
    s += `<g class="tsq"><rect class="ts-blade" x="${g.x0}" y="${f2(-y)}" width="${g.x1 - g.x0}" height="${wB}"/><rect class="ts-edge" x="${g.x0}" y="${f2(-y)}" width="${g.x1 - g.x0}" height="3.2"/>`;
    for (let x = Math.ceil(g.x0 / 10) * 10; x < g.x1 - 2; x += 10) s += `<path d="M${x} ${f2(-y + 3.2)}v2" stroke="#6b5313" stroke-width=".25"/>`;
    const hx = S.tsq.att === 'L' ? B.x0 - 14 + (S.tsq.dx || 0) : B.x1 - (S.tsq.dx || 0); s += `<rect class="ts-head" x="${hx}" y="${f2(-y - 30)}" width="14" height="${wB + 52}" rx="2"/><text class="ts-lab" x="${(g.x0 + g.x1) / 2}" y="${f2(-y + 10)}" text-anchor="middle">ไม้ที (T-square)</text></g>`;
    if (S.tool === 'tsq') s += `<path class="act" d="M${g.x0} ${f2(-y)}H${g.x1}"/>`;
  }
  const q = sqGeom();
  if (q) {
    const c30 = S.tool === 'sq30' ? ' s30' : '';
    const ic = [(q.ra[0] + q.foot[0] + q.top[0]) / 3, (q.ra[1] + q.foot[1] + q.top[1]) / 3];
    s += `<g><path class="sq${c30}" d="M${P(q.ra)}L${P(q.foot)}L${P(q.top)}Z"/><circle class="sq${c30} sqhole" cx="${f2(ic[0])}" cy="${f2(-ic[1])}" r="${Math.min(q.a, q.b) * .12}"/><text class="sqlab${c30}" x="${f2(ic[0])}" y="${f2(-ic[1] + Math.min(q.a, q.b) * .12 + 7)}" text-anchor="middle">${S.tool === 'sq45' ? '45°' : '30°/60°'}</text>`;
    for (const e of q.edges) s += `<path class="act" d="M${P(e.a)}L${P(e.b)}"/>`;
    s += '</g>';
  }
  if (S.tool === 'comp' && U.comp && (U.comp.pts || []).length) for (const q of U.comp.pts) s += `<circle cx="${f2(q[0])}" cy="${f2(-q[1])}" r="1.1" fill="#ff8a00"/>`;
  if (S.tool === 'comp' && U.comp && !compGeom(U.comp).why) { const G = compGeom(U.comp); const c = G.c, r = G.r; if (r > 0) { const a0 = G.a0, a1 = G.a1; s += `<path class="prev" d="${arcPath(c, r, a0, a1 > a0 ? a1 : a1 + 360)}"/>`; const tip = arcPt({ c, r }, U.comp.full ? 300 : a0); const hinge = add(mul(add(c, tip), .5), [0, Math.max(r, 20) * .9]); s += `<path class="comp" d="M${P(c)}L${P(hinge)}L${P(tip)}"/><circle cx="${f2(hinge[0])}" cy="${f2(-hinge[1])}" r="1.8" fill="#444"/>`; } }
  if (S.tool === 'scale' && U.scaleRef) { const dirs = scaleDirs(); const u = dirs[U.scaleDir % dirs.length].u; const n = [-u[1], u[0]]; const a = U.scaleRef, L = 160; const b = add(a, mul(u, L)); const c = add(b, mul(n, -12)), d = add(a, mul(n, -12)); s += `<path class="ruler" d="M${P(a)}L${P(b)}L${P(c)}L${P(d)}Z"/>`; const k = scaleFactor(); for (let i = 0; i * k <= L; i++) { const p = add(a, mul(u, i * k)); const tl = i % 10 === 0 ? 4 : i % 5 === 0 ? 2.8 : 1.6; if (k * 1 < .45 && i % 2) continue; s += `<path class="rtk" d="M${P(p)}L${P(add(p, mul(n, -tl)))}"/>`; if (i % 10 === 0) { const tp = add(p, mul(n, -6.5)); s += `<text class="rtx" x="${f2(tp[0])}" y="${f2(-tp[1])}" text-anchor="middle">${i}</text>`; } } const lab = add(a, add(mul(u, Math.min(L - 25, 100)), mul(n, -10))); s += `<text class="rtx" x="${f2(lab[0])}" y="${f2(-lab[1])}" style="font-weight:700">สเกล ${S.scale}</text>`; const dd = num(U.scaleD); if (dd > 0) { const m = add(a, mul(u, dd * k)); s += `<circle class="tgt" cx="${f2(m[0])}" cy="${f2(-m[1])}" r="1.2"/>`; } }
  if (S.tool === 'prot' && U.protRef) { const c = U.protRef, R = 45; s += `<path class="prot" d="M${f2(c[0] - R)} ${f2(-c[1])}A${R} ${R} 0 0 1 ${f2(c[0] + R)} ${f2(-c[1])}Z"/>`; for (let a = 0; a <= 180; a += 5) { const u = [Math.cos(a * D2R), Math.sin(a * D2R)]; const p1 = add(c, mul(u, R)), p2 = add(c, mul(u, R - (a % 10 ? 2 : 4))); s += `<path class="rtk" d="M${P(p1)}L${P(p2)}"/>`; if (a % 30 === 0) { const tp = add(c, mul(u, R - 7)); s += `<text class="rtx" x="${f2(tp[0])}" y="${f2(-tp[1] + 1)}" text-anchor="middle">${a}</text>`; } } const an = num(U.protA); if (!isNaN(an)) { const u = [Math.cos(an * D2R), Math.sin(an * D2R)]; s += `<path class="prev" d="M${P(c)}L${P(add(c, mul(u, R + 10)))}"/>`; } }
  gTool.innerHTML = s;
}
function renderAll() { if (!S || !svg) return; histInit(); if (U.cc && S.tool !== 'cc') U.cc = null; renderDraw(); renderOver(); renderTools(); renderSide(); renderTop(); renderToolbar(); renderCtx(); updateRibbon(); renderAidBar(); propPanel(); }

/* ---------------- coach (tutorial) ---------------- */
function scaleDirs() { const D = [{ a: 0, l: '→' }, { a: 90, l: '↑' }, { a: 180, l: '←' }, { a: 270, l: '↓' }]; if (S.kind === 'iso') D.push({ a: 30, l: '↗30°' }, { a: 150, l: '↖150°' }, { a: 210, l: '↙210°' }, { a: 330, l: '↘330°' }); return D.map(d => ({ ...d, u: [Math.cos(d.a * D2R), Math.sin(d.a * D2R)] })); }
function dirName(u) { const a = Math.round(nang(Math.atan2(u[1], u[0]) / D2R)); return ({ 0: 'ไปทางขวา →', 90: 'ขึ้น ↑', 180: 'ไปทางซ้าย ←', 270: 'ลง ↓', 30: 'เฉียงขึ้นขวา 30° ↗', 150: 'เฉียงขึ้นซ้าย 150° ↖', 210: 'เฉียงลงซ้าย 210° ↙', 330: 'เฉียงลงขวา 330° ↘' })[a] || a + '°'; }
function planPoint(X) { // how to obtain point X as a snap point
  if (isSnap(X)) return null;
  const dirs = scaleDirs(); let best = null;
  for (const q of snapPoints()) { const v = sub(X, q.p); const d = len(v); if (d < 0.01) continue; for (const D of dirs) if (Math.abs(crs(D.u, v)) < 0.02 && dot(D.u, v) > 0) { if (!best || d < best.d) best = { from: q.p, d, u: D.u }; } }
  if (best) return { steps: [best] };
  // two legs from nearest snap point along two directions
  let bb = null; const axes = S.kind === 'iso' ? [[30, 90], [150, 90], [30, 150], [0, 90]] : [[0, 90]];
  for (const q of snapPoints()) { const v = sub(X, q.p); for (const [a1, a2] of axes) { const u1 = [Math.cos(a1 * D2R), Math.sin(a1 * D2R)], u2 = [Math.cos(a2 * D2R), Math.sin(a2 * D2R)]; const den = crs(u1, u2); const k1 = crs(v, u2) / den, k2 = crs(u1, v) / den; const tot = Math.abs(k1) + Math.abs(k2); if (!bb || tot < bb.tot - 0.01) bb = { tot, from: q.p, k1, u1, k2, u2 }; } }
  if (!bb) return null;
  const mid = add(bb.from, mul(bb.u1, bb.k1));
  return { steps: [{ from: bb.from, d: Math.abs(bb.k1), u: mul(bb.u1, Math.sign(bb.k1) || 1), to: mid }, { from: mid, d: Math.abs(bb.k2), u: mul(bb.u2, Math.sign(bb.k2) || 1) }] };
}
const ptxt = p => `(${fmt(p[0])}, ${fmt(p[1])})`;
const pname = p => TK.starts.some(m => dist(m.p, p) < 0.03) ? 'จุด S' : 'จุดสีม่วง';
let COACHV = -2, COACHC = null;
function coachNext() { if (TK && TK.free) return { title: 'เขียนอิสระ', steps: [{ t: 'โหมดเขียนอิสระไม่มีเฉลย จึงไม่มีผู้ช่วยแนะนำขั้นตอนและไม่ให้คะแนน', d: false, now: true }], why: 'ระบบยังเตือนเรื่องวิธีใช้เครื่องมือ ดินสอ และชนิดเส้นตามปกติ' };
  if (COACHV === S.n + (S.tool || '') + S.pencil + S.lt + S.tsq.att + S.tsq.y + S.sq.x + S.sq.o45 + S.sq.o30) return COACHC;
  COACHV = S.n + (S.tool || '') + S.pencil + S.lt + S.tsq.att + S.tsq.y + S.sq.x + S.sq.o45 + S.sq.o30;
  COACHC = coachCompute(); return COACHC;
}
let REFQ = null;
function coachCompute() {
  REFQ = null;
  const bad = badObjs().filter(o => !(o.rx && o.err.soft))[0];
  if (bad) { const p = bad.a ? add(bad.a, mul(sub(bad.b, bad.a), .5)) : bad.c ? arcPt(bad, (bad.a0 + bad.a1) / 2) : bad.tp; return { title: 'แก้เส้นที่ผิดก่อน', steps: [{ t: 'อ่านคำเตือนของเส้นสีแดง (แตะสัญลักษณ์ ⚠)', d: false, now: true }, { t: (S.shield ? '' : 'เปิดแผ่นกันลบ (Erasing shield) แล้ว') + 'เลือกยางลบ (Eraser) แตะที่เส้นสีแดงเพื่อลบ', d: S.tool === 'erase' }, { t: 'เขียนเส้นนั้นใหม่ให้ถูกต้อง', d: false }], why: bad.err.msg, ghost: { p } }; }
  const cv = coverage(); const order = S.kind === 'iso' ? ['I'] : ['F', 'T', 'L'];
  const rankTarget = e => { if (e.rx) return .5; if (e.r) return e.type === 'vis' ? 1 : 6; if (e.type === 'cen') return 0; if (e.type === 'hid') return 5; return e.ang < 0.3 || e.ang > 179.7 ? 2 : Math.abs(e.ang - 90) < 0.3 ? 3 : 4; };
  let tgt = null;
  for (const k of order) {
    const items = [...TK.lines.filter(e => e.view === k), ...TK.arcs.filter(e => e.view === k), ...(TK.ells || []).filter(e => e.view === k)].filter(e => cv.map.get(e.id).gap);
    items.sort((a, b) => rankTarget(a) - rankTarget(b) || (a.a ? (rankTarget(a) === 3 ? a.a[0] - b.a[0] : a.a[1] - b.a[1]) || a.a[0] - b.a[0] : 0));
    if (items.length) { tgt = items[0]; break; }
  }
  if (!tgt) { const se = live(S.ells || []).find(o => o.err && o.err.soft);
    if (se) return { title: 'ตัดส่วนของวงรีที่ถูกบัง (Trim)', steps: [{ t: 'เลือกยางลบ แล้วเลือกโหมด ✂ ตัดเส้นเกิน (Trim) หรือกดปุ่ม "ตัดเส้นเกิน"', d: S.tool === 'erase' && U.eraseMode === 'trim' }, { t: 'แตะบนช่วงของวงรีสีส้มที่อยู่หลังเนื้อชิ้นงาน ระบบตัดที่จุดสัมผัส/จุดตัดกับเส้นอื่น', d: false }], why: 'ภาพไอโซเมตริกไม่เขียนเส้นที่ถูกบัง วงรีของรูหรือทรงกระบอกจึงเหลือเฉพาะส่วนที่มองเห็น', ghost: { p: ellPt(se, (eT0(se) + eT1(se)) / 2) } };
    if (TK.asm) { const A = asmStatus(); const Hs = live(S.hatch);
      const R = TK.asm.regs.find(r => !Hs.some(h => h.reg === r.id));
      if (R) { const c = TK.asm.comps[R.comp]; const H = hatDefault(R); return { title: `ลายตัด: ${c.name}`, steps: [{ t: 'เลือก "ลายตัด" (Hatching) ดินสอ 2H', d: S.tool === 'hatch' }, { t: `ลาย${PATN[H.pat].split(' (')[0]} มุม ${H.ang}° ระยะห่าง ${H.sp} mm (วัสดุ ${c.mat})`, d: false }, { t: 'แตะภายในพื้นที่ (วงสีส้ม)', d: false }], why: 'ใส่ลายตัดเฉพาะเนื้อวัสดุที่ระนาบตัดผ่าน ชิ้นที่ติดกันใช้ลายต่างทิศหรือระยะต่างกัน ชิ้นเดียวกันใช้ลายเดียวกันทุกพื้นที่ ส่วนเพลา สลัก โบลต์ นัต แหวน ลิ่ม ไม่ตัดตามแนวยาว (ISO 128-3)', ghost: { p: R.tp }, steps2: true }; }
      if (A.L.missing.length) return { title: 'ตารางรายการชิ้นส่วน (Parts list)', steps: [{ t: 'แตะตารางเหนือตารางรายการ (หรือปุ่ม "ตารางชิ้นส่วน")', d: false, now: true }, { t: 'กรอกชื่อ จำนวน วัสดุ ตามใบงาน (แท็บ "แบบงาน")', d: false }], why: 'ISO 7573: ลำดับที่ 1 อยู่แถวล่างสุดเหนือหัวตาราง ชิ้นที่เหมือนกันหลายชิ้นเขียนแถวเดียวแล้วใส่จำนวน · ยังขาด: ' + A.L.missing.join(', ') };
      const ci = TK.asm.comps.findIndex((c, i) => !live(S.bal).some(b => !b.err && compAt(b.p) === i));
      if (ci >= 0) { const c = TK.asm.comps[ci]; const n = rowOf(ci) || String(ci + 1); const bp = (TK.asm.bal.find(b => b.n === String(ci + 1)) || {}).p || c.bb.slice(0, 2); const a = ((TK.asm.bal.find(b => b.n === String(ci + 1)) || {}).ang || 45) * D2R; const q = [r05(bp[0] + Math.cos(a) * 16), r05(bp[1] + Math.sin(a) * 16)];
        return { title: `บอลลูนหมายเลข ${n}: ${c.name}`, steps: [{ t: 'เลือก "บอลลูน" (Balloon)', d: S.tool === 'bal' }, { t: `ตั้งหมายเลข ${n} (ตรงกับลำดับในตารางรายการชิ้นส่วน)`, d: S.tool === 'bal' && String(U.balN) === n }, { t: 'แตะภายในเนื้อชิ้นส่วน (วงสีส้ม) เป็นปลายเส้นชี้', d: !!U.balP }, { t: 'แตะตำแหน่งวงกลม (วงสีม่วง) นอกภาพ', d: false }], why: 'ISO 6433: บอลลูนวงกลม Ø8–12 mm เส้นชี้บางมีจุดดำในเนื้อชิ้นส่วน เรียงบอลลูนเป็นแนวเดียวกัน ไม่ทับภาพ', ghost: { p: bp, q } }; }
    }
    if (S.kind === 'ortho') { const ds = dimStatus(); const miss = ds.filter(x => !x.ok); if (miss.length) { const m = miss[0].rq; return { title: 'บอกขนาด (Dimensioning)', steps: [{ t: 'เลือกดินสอ 2H', d: S.pencil === '2H' }, { t: 'เลือกเครื่องมือ "บอกขนาด"', d: S.tool === 'dim' }, { t: m.k === 'ang' ? `บอกขนาดมุม ${m.txt} ที่จุดยอดมุมในภาพ${{ F: 'ด้านหน้า', T: 'ด้านบน', L: TK.third ? 'ด้านขวา' : 'ด้านซ้าย' }[m.v]} (โหมด ∠ มุม: แตะเส้นที่ 1 และเส้นที่ 2 ใกล้มุม)` : m.k === 'note' ? `เขียนเส้นชี้บอกรายละเอียด (Leader) ข้อความ "${m.txt}" ในภาพ${{ F: 'ด้านหน้า', T: 'ด้านบน', L: TK.third ? 'ด้านขวา' : 'ด้านซ้าย' }[m.v]} (ปุ่ม "เส้นชี้")` : m.k === 'lin' ? `บอกขนาด ${m.txt} mm ตามแนว${{ x: 'ยาว (x)', y: 'ลึก (y)', z: 'สูง (z)' }[m.ax]} ในภาพ${{ F: 'ด้านหน้า', T: 'ด้านบน', L: TK.third ? 'ด้านขวา' : 'ด้านซ้าย' }[m.v]}` : `บอกขนาด ${m.txt} ที่วงกลม/ส่วนโค้ง`, d: false, now: true }], why: `ยังขาดขนาดอีก ${miss.length} ค่า วางขนาดไว้ด้านนอกกลุ่มภาพ (ไม่แทรกระหว่างภาพ) เส้นบอกขนาดเส้นแรกห่างขอบรูป 10 mm เส้นถัดไปห่างกัน 7 mm เส้นช่วยเว้นห่างขอบรูป 1 mm และเลยหัวลูกศร 2 mm ตัวเลขแนวนอนอยู่เหนือเส้น ตัวเลขแนวตั้งหมุนอ่านจากล่างขึ้นบนทางซ้ายของเส้น ไม่บอกขนาดย่อยครบทุกช่วงพร้อมขนาดรวม` }; } }
    { const L = letterStatus(); if (L.missing.length) return { title: 'ตัวอักษร (Lettering)', steps: [{ t: 'กดปุ่ม "พิมพ์ตัวหนังสือ"', d: S.tool === 'text' }, ...L.missing.map((m, i) => ({ t: 'เขียน' + m, d: false, now: i === 0 }))], why: 'ชื่อภาพวางใต้ภาพแต่ละภาพ สูง 3.5–5 mm ไม่ทับเส้น · ตารางรายการต้องกรอกชื่อผู้เขียนและวันที่ (ใช้ปุ่มในแถบด้านล่าง)' }; }
    return { title: 'ครบถ้วนแล้ว 🎉', steps: [{ t: 'กดปุ่ม "ส่งงาน/ประเมิน" ด้านบน', d: false, now: true }], why: 'งานครบทุกเส้นแล้ว ระบบจะประเมินตามเกณฑ์ 6 ด้าน' };
  }
  const st = []; const pc = (t, d) => st.push({ t, d });
  const need = tgt.type; const vn = TK.views[tgt.view].name.split(' (')[0];
  pc(`เลือกดินสอ ${CFG.pencil[need]}`, S.pencil === CFG.pencil[need]);
  pc(`เลือกชนิดเส้น: ${LT[need].th} (${LT[need].en})`, S.lt === need);
  if (tgt.rx) { // isometric ellipse
    const gap = cv.map.get(tgt.id).gap; const full = tgt.t1 - tgt.t0 >= 359.5; const pl0 = Object.keys(ISOPL).find(k => ISOPL[k][1] === tgt.rot) || 'T';
    pc('เลือกเครื่องมือ "วงรี" (Ellipse) แบบวงรีไอโซเมตริก', S.tool === 'ell' && U.ell && U.ell.mode === 'iso');
    pc(`เลือก${ISOPL[pl0][0]} และใส่ R ${fmt(tgt.R)} (Ø ${fmt(tgt.R * 2)}) ของวงกลมจริง`, S.tool === 'ell' && U.ell && U.ell.plane === pl0 && Math.abs(num(U.ell.dm ? num(U.ell.r) / 2 : U.ell.r) - tgt.R) < .01);
    const pl = planPoint(tgt.c); if (pl) { REFQ = pl.steps[0].from; pl.steps.forEach((x, i) => pc(`ใช้บรรทัดสเกลหาจุดศูนย์กลาง: ${i ? 'จากเครื่องหมายที่ทำไว้' : 'จาก' + pname(x.from)} วัด ${fmt(x.d)} mm ${dirName(x.u)} แล้วทำเครื่องหมาย`, false)); }
    pc(full ? 'แตะจุดศูนย์กลาง แล้วกด "เขียนวงรี"' : `แตะจุดศูนย์กลาง ติ๊ก "เฉพาะบางส่วน" มุม ${fmt(Math.round(nang(gap[0]) * 10) / 10)}° ถึง ${fmt(Math.round((nang(gap[0]) + gap[1] - gap[0]) * 10) / 10)}° (หรือเขียนเต็มวงแล้วตัดส่วนที่ถูกบังด้วย Trim ภายหลัง)`, false);
    markNow(st);
    return { title: `ภาพไอโซเมตริก: วงรี R${fmt(tgt.R)} (${ISOPL[pl0][0]})`, steps: st, why: 'วงกลมบนผิวชิ้นงานจะปรากฏเป็นวงรีในภาพไอโซเมตริก แกนยาว 1.22×Ø แกนสั้น 0.71×Ø เขียนวงรีก่อนแล้วจึงต่อเส้นตรงให้สัมผัสวงรี (จุดสัมผัสเป็นจุดดูดได้)', ghost: { p: tgt.c, q: REFQ, ell: { c: tgt.c, rx: tgt.rx, ry: tgt.ry, rot: tgt.rot, R: tgt.R, t0: nang(gap[0]), t1: nang(gap[0]) + gap[1] - gap[0] } }, auto: { kind: 'ell', mark: (planPoint(tgt.c) || { steps: [null] }).steps[0], type: 'vis', c: isSnap(tgt.c) ? tgt.c : null, plane: pl0, R: tgt.R, full, t0: nang(gap[0]), t1: nang(gap[0]) + gap[1] - gap[0] } };
  }
  if (tgt.r) { // arc
    const gap = cv.map.get(tgt.id).gap; const full = tgt.a1 - tgt.a0 >= 359.5;
    pc('เลือกวงเวียน (Compass)', S.tool === 'comp');
    const pl = planPoint(tgt.c); if (pl) { REFQ = pl.steps[0].from; pl.steps.forEach((x, i) => pc(`ใช้บรรทัดสเกลหาจุดศูนย์กลาง: ${i ? 'จากเครื่องหมายที่ทำไว้' : 'จาก' + pname(x.from)} วัด ${fmt(x.d)} mm ${dirName(x.u)} แล้วทำเครื่องหมาย`, false)); }
    pc(`แตะจุดศูนย์กลาง (วงสีส้ม) กางวงเวียนรัศมี ${fmt(tgt.r)} mm ` + (full ? 'เขียนวงกลมเต็มวง' : `จากมุม ${fmt(nang(gap[0]))}° ถึง ${fmt(nang(gap[0]) + gap[1] - gap[0])}°`), false);
    markNow(st);
    return { title: `${vn}: ${full ? 'วงกลม' : 'ส่วนโค้ง'} R${fmt(tgt.r)} (${LT[need].th})`, steps: st, why: need === 'hid' ? 'วงกลมนี้ถูกบัง จึงเขียนด้วยเส้นประ' : 'เขียนส่วนโค้งและวงกลมก่อนเส้นตรง แล้วจึงต่อเส้นตรงให้สัมผัส', ghost: { arc: { c: tgt.c, r: tgt.r, a0: gap[0], a1: gap[1] }, p: tgt.c, q: REFQ }, auto: { kind: 'arc', mark: (planPoint(tgt.c) || { steps: [null] }).steps[0], type: need, c: isSnap(tgt.c) ? tgt.c : null, full, a0: nang(gap[0]), a1: nang(gap[0]) + gap[1] - gap[0] } };
  }
  const gap = cv.map.get(tgt.id).gap; const A = add(tgt.a, mul(tgt.u, gap[0])), B = add(tgt.a, mul(tgt.u, gap[1])); const L = gap[1] - gap[0];
  const tool = toolForAngle(tgt.ang);
  const ghost = { l: [A, B], p: A };
  if (tool === 'conn') {
    pc('เลือก "ขอบตรงต่อจุด" (Straightedge) — มุมนี้ไม่ใช่มุมของฉาก', S.tool === 'conn');
    for (const X of [A, B]) { const pl = planPoint(X); if (pl) { REFQ = REFQ || pl.steps[0].from; pl.steps.forEach((x, i) => pc(`ใช้บรรทัดสเกล: ${i ? 'จากเครื่องหมายที่ทำไว้' : 'จาก' + pname(x.from)} วัด ${fmt(x.d)} mm ${dirName(x.u)} ทำเครื่องหมาย`, false)); } }
    pc('แตะจุดล่างก่อน แล้วแตะจุดบน เพื่อลากเส้นขึ้น', false); markNow(st);
    return { title: `${vn}: ${LT[need].th}เอียง ยาว ${fmt(L)} mm`, steps: st, why: 'เส้นเอียงที่ไม่ใช่มุมมาตรฐานของฉาก ให้หาตำแหน่งปลายทั้งสองด้วยการวัดระยะ แล้วใช้ขอบตรงลากเส้นต่อจุด', ghost: { l: [A, B], p: A, q: REFQ || B }, auto: { kind: 'conn', type: need } };
  }
  if (tool === 'tsq') pc('เลือกไม้ที (T-square)', S.tool === 'tsq');
  else if (tool === 'sqV') pc('เลือกฉาก 45° หรือฉาก 30°/60°', S.tool === 'sq45' || S.tool === 'sq30');
  else pc(`เลือก${tool === 'sq45' ? 'ฉาก 45°' : 'ฉาก 30°/60°'}`, S.tool === tool);
  pc(`วางหัวไม้ทีชิดขอบ${S.hand === 'R' ? 'ซ้าย' : 'ขวา'}ของโต๊ะ`, S.tsq.att === (S.hand === 'R' ? 'L' : 'R'));
  if (tool !== 'tsq') {
    let ok = false, txt = '';
    if (tool === 'sqV') { const q = sqGeom(); ok = q && q.s === (S.hand === 'R' ? 1 : -1); txt = `หันฉากให้ขอบตั้งฉากอยู่ทาง${S.hand === 'R' ? 'ซ้าย' : 'ขวา'}`; }
    else if (tool === 'sq45') { ok = S.sq.o45 === orient45(tgt.ang); txt = `หมุนฉากให้ขอบเอียง ${Math.round(tgt.ang)}°`; }
    else { ok = S.sq.o30 === orient30(tgt.ang); txt = `หมุนฉากให้ขอบเอียง ${Math.round(tgt.ang)}°`; }
    pc(txt + ' (ปุ่มในแถบล่าง)', !!ok);
  }
  const pl = planPoint(A); let startP = A, back = 0;
  if (pl) { // maybe a snap point lies on the target segment ahead of A
    const on = snapPoints().filter(q => Math.abs(crs(tgt.u, sub(q.p, A))) < 0.03 && dot(sub(q.p, A), tgt.u) > 0.01 && dot(sub(q.p, A), tgt.u) < L + 0.01).sort((p, q) => dot(sub(p.p, A), tgt.u) - dot(sub(q.p, A), tgt.u))[0];
    if (on && need === 'cen') { startP = on.p; back = dot(sub(on.p, A), tgt.u); }
    else { REFQ = pl.steps[0].from; pl.steps.forEach((x, i) => pc(`ใช้บรรทัดสเกล: ${i ? 'จากเครื่องหมายที่ทำไว้' : 'จาก' + pname(x.from)} วัด ${fmt(x.d)} mm ${dirName(x.u)} แล้วทำเครื่องหมาย`, false)); }
  }
  const ed = activeEdges(); const onE = !!onEdge(startP, ed);
  pc(tool === 'tsq' ? `เลื่อนไม้ทีให้ขอบบนผ่านจุดเริ่ม (วงสีส้มกะพริบ)` : `เลื่อนไม้ทีลงใต้จุดเริ่ม แล้วเลื่อนฉากให้ขอบสีส้มผ่านจุดเริ่ม (วงสีส้มกะพริบ)`, onE && isSnap(startP));
  const dl = tool === 'tsq' ? (S.hand === 'R' ? '→' : '←') : tool === 'sqV' ? '↑' : '↗/↖ (ขึ้น)';
  pc(`แตะจุดเริ่มบนขอบเครื่องมือ${back ? ` ใส่ "ถอยจุดเริ่ม" ${fmt(back)} mm` : ''} พิมพ์ความยาว ${fmt(L)} mm ทิศ ${dl} แล้วกด "ลากเส้น"`, false);
  markNow(st); if (REFQ) ghost.q = REFQ;
  if (S.hand === 'L' && tool === 'tsq') { ghost.p = B; }
  const auto = { kind: 'line', type: need, tool, ang: tgt.ang, p: isSnap(startP) ? startP : null, back, mark: !isSnap(startP) && pl ? pl.steps[0] : null };
  return { title: `${vn}: ${LT[need].th} ยาว ${fmt(L)} mm`, steps: st, why: need === 'hid' ? 'ขอบนี้ถูกเนื้อวัสดุบังเมื่อมองจากทิศของภาพนี้ จึงเขียนเป็นเส้นประด้วยดินสอ H' : need === 'cen' ? 'เส้นศูนย์กลางยื่นเลยขอบรูปประมาณ 3 mm ทั้งสองข้าง' : tool === 'tsq' ? 'เส้นนอนทุกเส้นใช้ไม้ที ลากจากซ้ายไปขวา' : 'วางฉากบนขอบไม้ทีเสมอ ฉากจะได้มุมที่ถูกต้องเทียบกับเส้นนอน', ghost, auto };
}
function markNow(st) { const i = st.findIndex(x => !x.d); if (i >= 0) st[i].now = true; }

/* ---------------- side panel / top / toolbar ---------------- */
function renderTop() {
  const q = ROOT.querySelector('.dt-top'); if (!q || !TK) return;
  const cv = coverage(); const pct = Math.round(cv.frac * 100);
  q.querySelector('.ttl').innerHTML = TK.free ? `✏️ ${esc(TK.p.th)} <small>เขียนอิสระ (Free drawing) · ${S.kind === 'iso' ? 'ไอโซเมตริก' : 'ภาพฉาย'} · ไม่ตรวจคะแนน</small>` : `${esc(TK.p.code)} ${esc(TK.p.th)} <small>${TK.asm ? 'ภาพประกอบ ภาพตัด (Assembly, section)' : S.kind === 'ortho' ? 'ภาพฉายมุมที่ 1 (Orthographic, first angle)' : 'ภาพไอโซเมตริก (Isometric)'} · ${esc(TK.p.en)}</small>`;
  const md = q.querySelector('.pill.md'); md.className = 'pill md ' + (S.mode === 'test' ? 'test' : 'tut'); md.textContent = TK.free ? 'เขียนอิสระ' : (S.mode === 'test' ? 'โหมดทดสอบ' : 'โหมดฝึก (มีผู้ช่วย)') + (ASG ? ' · ' + stuTxt() : '');
  q.querySelector('.prog i').style.width = pct + '%'; q.querySelector('.pct').textContent = pct + '%';
  const badN = badObjs().length;
  const sb = q.querySelector('.submit'); sb.disabled = !!S.finished; sb.title = pct < 100 ? 'ต้องเขียนให้ครบทุกเส้นก่อน' : badN ? 'ยังมีเส้นที่ผิดค้างอยู่' : 'ส่งงานเพื่อประเมิน';
}
function renderSide() {
  const side = ROOT.querySelector('.dt-side'); if (!side || !TK) return; { const w = ROOT.querySelector('#dtWin'); if (w && !w.hidden && w.dataset.code !== TK.p.code + S.kind + (S.ref ? S.ref.v : '')) openSheet(true); } syncZoomBar();
  const warnN = S.log.filter(x => x.k === 'warn').length;
  side.querySelector('.tabs').innerHTML = [['ref', 'แบบงาน'], ['coach', S.mode === 'tut' ? 'ผู้ช่วย' : 'สถานะ'], ['log', 'คำเตือน' + (warnN ? `<span class="cnt">${warnN}</span>` : '')]].map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${U.side === k}">${l}</button>`).join('');
  const pane = side.querySelector('.pane'); let h = '';
  if (U.side === 'ref' && TK.free) { h += freePanel(); }
  else if (U.side === 'ref') {
    const cv = coverage();
    if (TK.asm) { h += `<div class="task"><b>คำสั่ง:</b> เขียนภาพประกอบ (Assembly) ภาพฉายมุมที่ 1 มาตราส่วน 1:1 ภาพด้านหน้าเป็นภาพตัดเต็มผ่านแนวแกน${TK.views.L ? ' ภาพด้านบนและภาพด้านซ้าย' : ' และภาพด้านบน'} ใส่ลายตัด บอลลูนหมายเลขชิ้นส่วน และตารางรายการชิ้นส่วน (เริ่มที่จุด S · ใช้ "ชิ้นส่วนสำเร็จรูป" วางสลัก โบลต์ นัต แหวน ตามขนาดในแบบได้)</div><div class="ref zoomable" title="แตะเพื่อขยายดูรายละเอียด">${TK.p.refIso}<span class="zhint">🔍 แตะเพื่อขยาย</span></div><table class="rub" style="margin-top:6px;font-size:12.5px"><thead><tr><th>ลำดับ</th><th>ชื่อชิ้นส่วน</th><th>จำนวน</th><th>วัสดุ</th></tr></thead><tbody>${TK.asm.comps.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.name)}</td><td>${c.qty}</td><td>${esc(c.mat)}</td></tr>`).join('')}</tbody></table><p class="en" style="margin:4px 0 0">ภาพไอโซเมตริกพร้อมขนาดและรายการชิ้นส่วนจากใบงาน (ใบงานพิมพ์ใช้ 1:2 เพราะต้องเว้นที่ให้ภาพ 3 มิติ บนโต๊ะนี้เขียน 1:1 พิมพ์ขนาดจริงได้ตรง)</p>`; } else {
    h += `<div class="task"><b>คำสั่ง:</b> ${S.kind === 'ortho' ? `เขียนภาพฉายมุมที่ ${angN()} (ภาพด้านหน้า ด้านบน ${TK.third ? 'ด้านขวา' : 'ด้านซ้าย'}) มาตราส่วน 1:1 ${TK.third ? 'ภาพด้านบนวางเหนือภาพด้านหน้า ภาพด้านขวาวางทางขวา' : 'ภาพด้านบนวางใต้ภาพด้านหน้า ภาพด้านซ้ายวางทางขวา'} เริ่มมุมล่างซ้ายของภาพด้านหน้าที่จุด S เว้นระยะระหว่างภาพ ${CFG.gap} mm แล้วบอกขนาดไว้ด้านนอกกลุ่มภาพให้ครบ` : 'เขียนภาพไอโซเมตริก มาตราส่วน 1:1 (วัดความยาวจริงตามแนวแกน) เริ่มที่มุมซ้ายสุดของชิ้นงานที่จุด S ใช้ไม้ทีกับฉาก 30°/60° ไม่ต้องเขียนเส้นประ'}</div>`;
    h += `<div class="ref zoomable" title="แตะเพื่อขยายดูรายละเอียด">${S.kind === 'ortho' ? TK.p.refIso : TK.p.refViews}<span class="zhint">🔍 แตะเพื่อขยาย</span></div><p class="en" style="margin:4px 0 0">${S.kind === 'ortho' ? 'ภาพไอโซเมตริกพร้อมขนาด (ไม่ตามมาตราส่วน) ลูกศร F = ทิศมองภาพด้านหน้า' : 'ภาพฉายมุมที่ 1 พร้อมขนาด ใช้อ่านขนาดเพื่อเขียนภาพ 3 มิติ'}</p>`; }
    h += '<div class="vp">' + Object.keys(TK.views).map(k => { const v = cv.byView[k] || [1, 1]; const p = Math.round(v[1] / v[0] * 100); return `<span>${esc(TK.views[k].name.split(' (')[0])}</span><span class="bar"><i style="width:${p}%"></i></span><span>${p}%</span>`; }).join('') + '</div>';
    h += `<ul class="goals">${TK.p.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>`;
  } else if (U.side === 'coach') {
    if (S.mode === 'tut') { const C = coachNext(); h += `<div class="coach">${C.auto ? '<button class="autob" data-auto="1">🪄 จัดเครื่องมือให้ (Auto setup)</button>' : ''}<h3>ขั้นต่อไป: ${esc(C.title)}</h3><ol>${C.steps.map((x, i) => `<li class="${x.d ? 'done' : x.now ? 'now' : ''}"><i>${x.d ? '✓' : i + 1}</i><span>${esc(x.t)}</span></li>`).join('')}</ol>${C.why ? `<div class="why">💡 ${esc(C.why)}</div>` : ''}</div>`; }
    else h += `<p>โหมดทดสอบไม่มีผู้ช่วยแนะนำขั้นตอน ระบบจะเตือนเมื่อทำผิดและหักคะแนนตามเกณฑ์</p>`;
    if (TK.asm) { const A = asmStatus(); h += `<h3 class="kan" style="font-size:14px;color:var(--bp);margin:12px 0 4px">ภาพประกอบ</h3><p style="font-size:13px;margin:0">ลายตัด ${A.H.ok}/${A.H.n} พื้นที่ · บอลลูน ${live(S.bal).filter(b => !b.err).length}/${TK.asm.comps.length} · ตารางชิ้นส่วน ${A.L.missing.length ? 'ยังไม่ครบ' : 'ครบ ✓'}</p>`; }
    else if (S.kind === 'ortho') { const ds = dimStatus(); h += `<h3 class="kan" style="font-size:14px;color:var(--bp);margin:12px 0 4px">การบอกขนาด ${ds.filter(x => x.ok).length}/${ds.length}</h3>`; if (S.mode === 'tut') h += `<p style="font-size:13px;margin:0">${ds.map(x => `<span style="display:inline-block;margin:2px 4px 2px 0;padding:1px 7px;border-radius:8px;background:${x.ok ? '#d8f5e5' : '#eef2f8'}">${x.ok ? '✓ ' : ''}${esc(x.rq.txt)}</span>`).join('')}</p>`; }
    h += `<h3 class="kan" style="font-size:14px;color:var(--bp);margin:12px 0 4px">ข้อผิดพลาดสะสม</h3><p style="font-size:13px;margin:0">${Object.keys(CATN).map(k => `${CATN[k]}: <b>${S.err[k]}</b>`).join('<br>')}</p>`;
  } else {
    h += S.log.length ? `<ul class="logl">${S.log.slice(0, 80).map(x => `<li><span class="ic">${x.k === 'warn' ? warnIcon(18) : '✅'}</span><div><b class="${x.k === 'ok' ? 'ok' : ''}">${esc(x.title)}</b><small>${esc(x.msg || '')}</small>${x.cat ? `<small>หมวด: ${CATN[x.cat]}</small>` : ''}</div></li>`).join('')}</ul>` : '<p>ยังไม่มีคำเตือน</p>';
  }
  pane.innerHTML = h;
}
function renderToolbar() {
  const tb = ROOT.querySelector('.dt-tools'); if (!tb || !S) return;
  tb.querySelectorAll('[data-pen]').forEach(b => b.setAttribute('aria-pressed', S.pencil === b.dataset.pen));
  tb.querySelectorAll('[data-lt]').forEach(b => b.setAttribute('aria-pressed', S.lt === b.dataset.lt));
  tb.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === 'shield' ? S.shield : S.tool === b.dataset.tool));
  const dimB = tb.querySelector('[data-tool=dim]'); if (dimB) dimB.hidden = false; for (const k of ['hatch', 'lib', 'bal']) { const b = tb.querySelector(`[data-tool=${k}]`); if (b) b.hidden = !TK.asm; } { const b = tb.querySelector('[data-lt=thin]'); if (b) b.hidden = !TK.asm; }
  const qk = tb.querySelector('.qk'); if (qk) { qk.hidden = !easy(); qk.querySelectorAll('[data-q]').forEach(b => { b.hidden = !TK.asm && ['hatch', 'lib', 'bal', 'plist'].includes(b.dataset.q); const m = { h: S.tool === 'tsq', v: (S.tool === 'sq45' || S.tool === 'sq30') && U.edgePref === 'sqV', d45: S.tool === 'sq45' && U.edgePref === 'sqH' && S.sq.o45 === 1, d135: S.tool === 'sq45' && U.edgePref === 'sqH' && S.sq.o45 === 0, d30: S.tool === 'sq30' && U.edgePref === 'sqH' && S.sq.o30 === 3, d150: S.tool === 'sq30' && U.edgePref === 'sqH' && S.sq.o30 === 1, d60: S.tool === 'sq30' && U.edgePref === 'sqH' && S.sq.o30 === 2, arc: S.tool === 'comp', mark: S.tool === 'scale', conn: S.tool === 'conn', dim: S.tool === 'dim', erase: S.tool === 'erase' && U.eraseMode !== 'trim', trim: S.tool === 'erase' && U.eraseMode === 'trim', sel: S.tool === 'sel' && !U.selOp, text: S.tool === 'text', offset: S.tool === 'sel' && U.selOp === 'off', extend: S.tool === 'sel' && (U.selOp === 'ext' || U.selOp === 'extTo'), rotate: S.tool === 'sel' && U.selOp === 'rot', hatch: S.tool === 'hatch', lib: S.tool === 'lib', bal: S.tool === 'bal' }; b.setAttribute('aria-pressed', !!m[b.dataset.q]); }); }
}
function buildToolbar() {
  const tb = ROOT.querySelector('.dt-tools');
  let h = '<button class="uisw" data-ui="cad" title="เปลี่ยนเป็นหน้าจอแบบ AutoCAD (ริบบอนด้านบน)">▦ หน้าจอแบบ AutoCAD</button><div class="qk"><h4>ต้องการเขียนอะไร?<span class="en">Quick choice (โหมดฝึก)</span></h4><div class="g">' + QUICK.map(([q, l, ic]) => `<button data-q="${q}" aria-pressed="false">${ic}<span>${l}</span></button>`).join('') + '</div></div>';
  h += '<h4>ดินสอ<span class="en">Pencil grade</span></h4><div class="g">';
  for (const p of ['2H', 'H', 'HB']) h += `<button class="pen" data-pen="${p}" aria-pressed="false">${p}<small>${PEN[p]}</small></button>`;
  h += '</div><h4>ชนิดเส้น<span class="en">Line type</span></h4><div class="g one">';
  for (const t of ['cons', 'vis', 'hid', 'cen', 'thin']) h += `<button class="lt" data-lt="${t}" aria-pressed="false">${LTICON(t)}<span>${LT[t].th}</span></button>`;
  h += '</div><h4>เครื่องมือ<span class="en">Instruments</span></h4><div class="g">';
  for (const t of ['tsq', 'sq45', 'sq30', 'comp', 'ell', 'scale', 'prot', 'conn', 'line', 'fil', 'proj', 'dim', 'ldr', 'text', 'sel', 'match', 'hatch', 'lib', 'bal', 'erase', 'shield']) h += `<button data-tool="${t}" aria-pressed="false" title="${TOOLS[t].th} (${TOOLS[t].en})">${ICON[t]}<span>${TOOLS[t].th}</span></button>`;
  h += '</div><p class="hand" id="dtHand"></p>';
  tb.innerHTML = h;
  tb.onclick = e => {
    const b = e.target.closest('button'); if (b && b.dataset.ui) { setUI(b.dataset.ui); return; } if (!b || !S || S.finished) return;
    if (b.dataset.pen) { S.pencil = b.dataset.pen; }
    else if (b.dataset.q) { quick(b.dataset.q); return; }
    else if (b.dataset.lt && selObj() && (S.tool === 'sel' || !S.tool)) { changeType(selObj(), b.dataset.lt); return; }
    else if (b.dataset.lt) { const had = S.pencil; setLt(b.dataset.lt); if (easy() && had !== S.pencil) info('เลือกดินสอให้อัตโนมัติ', `${LT[S.lt].th} ใช้ดินสอ ${S.pencil} (โหมดทดสอบต้องเลือกเอง)`); }
    else if (b.dataset.tool) selectTool(b.dataset.tool);
    U.start = null; save(); renderAll();
  };
}
function selectTool(t) {
  if (t === 'shield') { S.shield = !S.shield; if (S.shield && S.tool !== 'erase') S.tool = 'erase'; info(S.shield ? 'วางแผ่นกันลบแล้ว' : 'เก็บแผ่นกันลบ', S.shield ? 'ทาบช่องของแผ่นกันลบให้ตรงเส้นที่จะลบ แล้วใช้ยางลบลบเฉพาะในช่อง' : ''); return; }
  if ((t === 'sq45' || t === 'sq30') && !tsqHoriz() && easy()) ensureTsq();
  if ((t === 'sq45' || t === 'sq30') && !tsqHoriz()) { warn('tech', 'วางไม้ทีก่อนใช้ฉาก', 'ฉากต้องวางนั่งบนขอบบนของไม้ทีเสมอ จึงจะได้เส้นตั้งและมุมที่เที่ยงตรง เลือกไม้ทีแล้ววางหัวไม้ทีชิดขอบซ้ายของโต๊ะก่อน', { once: 'sqNoT' }); S.tool = 'tsq'; return; }
  if (t === 'line' && !U.ln) U.ln = { p: null, first: null, segs: [], ortho: true, ang: 0 }; if (t !== 'line' && U.ln) U.ln.p = null; if (t === 'ell' && !U.ell) U.ell = { mode: 'iso', plane: aid().ipl || 'T', r: '', rx: '', ry: '', rot: '0' }; if (t === 'fil') U.fil = U.fil || { mode: 'f', r: '5', d1: '5', d2: '5', l1: null }; if (t === 'fil') U.fil.l1 = null;
  if (t !== 'match') U.mSrc = null; U.trk = []; U.hoverL = null; U.hover = null; U.hoverK = null; if (t === 'ldr') U.ldr = { p: null, q: null };
  if (t !== 'cc') { U.cc = null; U.ccM = null; } if (t !== 'sel' && t !== 'cc') U.ss = [];
  S.tool = t; U.comp = t === 'comp' ? (U.comp || { r: '', a0: '0', a1: '360', full: true }) : U.comp; U.connA = null; U.dimPts = []; U.dimArc = null; U.dimBase = null; U.chainOff = null; U.dimAuto = null; if (t === 'dim' && S.kind === 'iso') U.dimKind = 'A'; U.scaleRef = t === 'scale' ? U.scaleRef : null; U.protRef = t === 'prot' ? U.protRef : null; U.balP = null; U.libP = null; if (t === 'lib' && !U.lib) U.lib = libDefaults('pin', 10); if (t === 'hatch' && !U.hat) U.hat = { pat: 'gen', ang: 45, sp: 3 }; if (t === 'bal') U.balN = nextBalN();
  if (t !== 'erase') S.shield = false;
  if (t === 'sq45' || t === 'sq30') { // place near the middle of the paper first time
    if (!S.once.sqPlaced) { S.sq.x = 150; S.once.sqPlaced = 1; }
  }
}

/* ---------------- easy mode (practice): quick choices, auto placement ---------------- */
const easy = () => S && S.mode === 'tut';
const QUICK = [
  ['h', 'เส้นนอน', '<svg viewBox="0 0 30 24"><path d="M3 12h24" stroke="#222" stroke-width="2.6"/><path d="M22 8l5 4-5 4" fill="none" stroke="#0a7cc2" stroke-width="1.6"/></svg>'],
  ['v', 'เส้นตั้ง', '<svg viewBox="0 0 30 24"><path d="M15 22V2" stroke="#222" stroke-width="2.6"/><path d="M11 7l4-5 4 5" fill="none" stroke="#0a7cc2" stroke-width="1.6"/></svg>'],
  ['d45', 'เอียง 45°', '<svg viewBox="0 0 30 24"><path d="M5 21L24 3" stroke="#222" stroke-width="2.6"/><path d="M5 21h12" stroke="#1e7a6e" stroke-dasharray="2 1.5"/></svg>'],
  ['d30', 'เอียง 30°', '<svg viewBox="0 0 30 24"><path d="M3 20L27 7" stroke="#222" stroke-width="2.6"/><path d="M3 20h18" stroke="#b2541c" stroke-dasharray="2 1.5"/></svg>'],
  ['d60', 'เอียง 60°', '<svg viewBox="0 0 30 24"><path d="M9 22L21 2" stroke="#222" stroke-width="2.6"/><path d="M9 22h12" stroke="#b2541c" stroke-dasharray="2 1.5"/></svg>'],
  ['d150', 'เอียง 150° ↖', '<svg viewBox="0 0 30 24"><path d="M27 20L3 7" stroke="#222" stroke-width="2.6"/><path d="M27 20H9" stroke="#b2541c" stroke-dasharray="2 1.5"/></svg>'],
  ['d135', 'เอียง 135° ↖', '<svg viewBox="0 0 30 24"><path d="M25 21L6 3" stroke="#222" stroke-width="2.6"/><path d="M25 21H13" stroke="#1e7a6e" stroke-dasharray="2 1.5"/></svg>'],
  ['line', 'LINE พิมพ์ความยาว', ICON.line],
  ['rec', 'สี่เหลี่ยม REC', RI.rec],
  ['pol', 'หลายเหลี่ยม POL', RI.pol],
  ['move', 'ย้าย Move', RI.move],
  ['copy', 'คัดลอก Copy', RI.copy],
  ['mirror', 'สะท้อน Mirror', RI.mirror],
  ['arc', 'วงกลม/โค้ง', ICON.comp],
  ['ell', 'วงรี', ICON.ell],
  ['fillet', 'Fillet มุมมน', ICON.fil],
  ['chamfer', 'Chamfer ตัดมุม', '<svg viewBox="0 0 30 24"><path d="M4 4V12L12 20H26" fill="none" stroke="#222" stroke-width="2"/><path d="M4 12V20H12" fill="none" stroke="#ff4d3d" stroke-width=".9" stroke-dasharray="2 1.5"/></svg>'],
  ['mark', 'วัดระยะ', ICON.scale],
  ['conn', 'ต่อ 2 จุด', ICON.conn],
  ['dim', 'บอกขนาด', ICON.dim],
  ['offset', 'Offset เส้นขนาน', '<svg viewBox="0 0 30 24"><path d="M3 8h24" stroke="#222" stroke-width="2.2"/><path d="M3 18h24" stroke="#0a7cc2" stroke-width="2.2" stroke-dasharray="3 1.5"/><path d="M15 9.5v7" stroke="#555"/><path d="M13 14l2 3 2-3" fill="none" stroke="#555"/></svg>'],
  ['rotate', 'Rotate หมุน', '<svg viewBox="0 0 30 24"><path d="M6 18h14" stroke="#222" stroke-width="2.2"/><path d="M6 18L16 6" stroke="#0a7cc2" stroke-width="2" stroke-dasharray="3 1.5"/><path d="M22 17a12 12 0 0 0-4-8" fill="none" stroke="#555" stroke-width="1.3"/><path d="M15.5 8.5l3-.5-.2 3" fill="none" stroke="#555" stroke-width="1.3"/><circle cx="6" cy="18" r="1.8" fill="#7b3fe4"/></svg>'],
  ['extend', 'Extend ยืด/หด', '<svg viewBox="0 0 30 24"><path d="M3 12h14" stroke="#222" stroke-width="2.4"/><path d="M17 12h8" stroke="#0a7cc2" stroke-width="2.2" stroke-dasharray="2 1.5"/><path d="M27 4v16" stroke="#555" stroke-width="1.4"/></svg>'],
  ['proj', 'เส้นฉาย ตรวจตำแหน่ง', ICON.proj],
  ['ldr', 'เส้นชี้ Leader', ICON.ldr],
  ['match', 'แปรงสี Match', ICON.match],
  ['text', 'พิมพ์ตัวหนังสือ', ICON.text],
  ['hatch', 'ลายตัด', ICON.hatch],
  ['lib', 'ชิ้นส่วนสำเร็จรูป', ICON.lib],
  ['plist', 'ตารางชิ้นส่วน', ICON.plist],
  ['bal', 'บอลลูน', ICON.bal],
  ['sel', 'เลือกเส้น เปลี่ยนชนิด', '<svg viewBox="0 0 30 24"><path d="M3 18h24" stroke="#222" stroke-width="2.4" stroke-dasharray="4 2"/><path d="M9 3l0 13 3-3 2.5 5 2-1-2.5-5h4z" fill="#fff" stroke="#0a7cc2" stroke-width="1.2"/></svg>'],
  ['erase', 'ลบเส้น', ICON.erase],
  ['trim', 'ตัดเส้นเกิน', '<svg viewBox="0 0 30 24"><path d="M3 12h14" stroke="#222" stroke-width="2.4"/><path d="M17 12h10" stroke="#ff4d3d" stroke-width="2" stroke-dasharray="2 1.5"/><path d="M17 3v18" stroke="#0a7cc2" stroke-width="1.4"/><circle cx="23" cy="7" r="2.2" fill="none" stroke="#555"/><circle cx="23" cy="17" r="2.2" fill="none" stroke="#555"/></svg>'],
];
function ensureTsq() { const want = S.hand === 'R' ? 'L' : 'R'; if (S.tsq.att !== want) { S.tsq.att = want; if (!S.once.tsqY) { S.tsq.y = TK.starts[0].p[1] - 8; S.once.tsqY = 1; } info('วางไม้ทีให้แล้ว', `หัวไม้ทีชิดขอบ${want === 'L' ? 'ซ้าย' : 'ขวา'}ของโต๊ะ (Head on the ${want === 'L' ? 'left' : 'right'} edge) ซึ่งเป็นตำแหน่งที่ถูกต้องเสมอ`); } }
function quick(q) {
  if (CCI[q]) { ccStart(CCI[q]); return; }
  U.q = q; U.start = null; U.connA = null; U.dimPts = []; U.dimArc = null;
  if (q === 'h') { ensureTsq(); S.tool = 'tsq'; U.edgePref = 'tsq'; }
  else if (q === 'v') { ensureTsq(); S.tool = S.tool === 'sq30' ? 'sq30' : 'sq45'; if (S.tool === 'sq45') S.sq.o45 = S.hand === 'R' ? 0 : 1; else S.sq.o30 = S.hand === 'R' ? 0 : 2; U.edgePref = 'sqV'; }
  else if (q === 'd45') { ensureTsq(); S.tool = 'sq45'; S.sq.o45 = 1; U.edgePref = 'sqH'; }
  else if (q === 'd30') { ensureTsq(); S.tool = 'sq30'; S.sq.o30 = 3; U.edgePref = 'sqH'; }
  else if (q === 'd150') { ensureTsq(); S.tool = 'sq30'; S.sq.o30 = 1; U.edgePref = 'sqH'; }
  else if (q === 'd135') { ensureTsq(); S.tool = 'sq45'; S.sq.o45 = 0; U.edgePref = 'sqH'; }
  else if (q === 'd60') { ensureTsq(); S.tool = 'sq30'; S.sq.o30 = 2; U.edgePref = 'sqH'; }
  else if (q === 'arc') selectTool('comp');
  else if (q === 'line') { selectTool('line'); }
  else if (q === 'proj' || q === 'ldr' || q === 'match') { selectTool(q); if (q === 'ldr') S.pencil = '2H'; }
  else if (q === 'ell') selectTool('ell');
  else if (q === 'fillet' || q === 'chamfer') { selectTool('fil'); U.fil.mode = q === 'fillet' ? 'f' : 'c'; U.fil.l1 = null; }
  else if (q === 'mark') selectTool('scale');
  else if (q === 'conn') selectTool('conn');
  else if (q === 'dim') { selectTool('dim'); if (S.pencil !== '2H') { S.pencil = '2H'; info('เปลี่ยนเป็นดินสอ 2H ให้', 'เส้นบอกขนาดเป็นเส้นบาง ใช้ดินสอ 2H'); } }
  else if (q === 'text') { selectTool('text'); }
  else if (q === 'hatch') { selectTool('hatch'); S.pencil = '2H'; }
  else if (q === 'lib') { selectTool('lib'); }
  else if (q === 'bal') { selectTool('bal'); S.pencil = '2H'; }
  else if (q === 'plist') { openPL(); return; }
  else if (q === 'sel') { selectTool('sel'); U.sel = null; U.selOp = null; }
  else if (q === 'offset') { selectTool('sel'); U.selOp = 'off'; if (!selObj() || !selObj().a) U.sel = null; }
  else if (q === 'rotate') { selectTool('sel'); U.selOp = 'rot'; if (!selObj()) { U.sel = null; info('Rotate: แตะเส้นที่จะหมุน', 'แล้วเลือกจุดหมุน พิมพ์มุม กด "หมุน ✓"'); } }
  else if (q === 'extend') { selectTool('sel'); U.selOp = 'ext'; if (!selObj() || !selObj().a) U.sel = null; }
  else if (q === 'erase') { selectTool('erase'); S.shield = true; U.eraseMode = 'all'; }
  else if (q === 'trim') { selectTool('erase'); S.shield = true; U.eraseMode = 'trim'; }
  if ((S.tool === 'sq45' || S.tool === 'sq30') && !S.once.sqPlaced) { S.sq.x = 150; S.once.sqPlaced = 1; }
  if (['h', 'v', 'd45', 'd30', 'd60', 'arc', 'conn'].includes(q) && !S.lt) { S.lt = 'vis'; S.pencil = CFG.pencil.vis; }
  save(); renderAll();
}
function setLt(t) { S.lt = t; if (easy()) S.pencil = CFG.pencil[t]; }
// move instruments so that an edge passes through P (animated)
function autoPlace(P, pref) {
  if (!tsqHoriz()) ensureTsq();
  const toY = S.tool === 'tsq' ? P[1] : Math.max(CFG.board.y0 + 16, P[1] - 10);
  let toX = S.sq.x;
  if (S.tool !== 'tsq') { const y0 = toY; const tmp = S.tsq.y; S.tsq.y = y0; const q = sqGeom(); S.tsq.y = tmp;
    if ((pref || 'sqV') === 'sqV') toX = P[0]; else toX = P[0] - q.s * q.a * (1 - (P[1] - y0) / q.b); }
  const y1 = S.tsq.y, x1 = S.sq.x, t0 = performance.now(), D = 320;
  return new Promise(res => { const step = now => { const k = Math.min(1, (now - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; S.tsq.y = y1 + (toY - y1) * e; S.sq.x = x1 + (toX - x1) * e; renderTools(); if (k < 1) requestAnimationFrame(step); else { S.tsq.y = toY; S.sq.x = toX; save(); renderAll(); res(); } }; requestAnimationFrame(step); });
}
function okDirOf(e) { return e.k === 'tsq' ? (S.hand === 'R' ? 1 : -1) : 1; }
function setStart(p, e) {
  U.start = { p, e }; U.dir = okDirOf(e); U.back = ''; U.moved = null; U.pickStart = false;
  if (easy()) { // the student chooses the start; if the expected line only goes the other way from here, point the direction that way
    const q = TK.lines.map(l => dist(l.a, p) < .05 ? l.b : dist(l.b, p) < .05 ? l.a : null).filter(q => q && Math.abs(Math.abs(dot(nrm(sub(q, p)), e.u)) - 1) < 1e-3);
    if (q.length && q.every(x => Math.sign(dot(sub(x, p), e.u)) !== U.dir)) { U.dir = -U.dir; if (!S.once.dirTip) { S.once.dirTip = 1; info('ตั้งทิศให้ลากต่อจากจุดนี้ได้', e.k === 'tsq' ? 'เปลี่ยนทิศได้ที่ปุ่ม ② ทิศ · ตามหลักการเขียนจริง เส้นนอนนิยมลากจากซ้ายไปขวา' : 'เปลี่ยนทิศได้ที่ปุ่ม ② ทิศ · ตามหลักการเขียนจริง เส้นตั้ง/เส้นเอียงนิยมลากจากล่างขึ้นบน'); } }
  }
  renderAll(); focusLen();
}
function linePref() { const t = S.tool; return t === 'tsq' ? 'tsq' : (U.edgePref && U.edgePref !== 'tsq' ? U.edgePref : 'sqV'); }
function pickAt(P) {
  const pref = linePref(); U.pickStart = false;
  const oe = onEdge(P, activeEdges().filter(e => e.k === pref)) || onEdge(P); if (oe) { if (!needPen()) return; setStart(P, oe.e); return; }
  if (easy()) { if (!needPen()) return; autoPlace(P, pref).then(() => { if (!startAt(P, pref)) info('วางเครื่องมือที่จุดนี้ไม่ได้', 'ลองเลือกจุดอื่น หรือเลือกเครื่องมือใหม่'); }); return; }
  info('จุดนี้ยังไม่อยู่บนขอบเครื่องมือ', S.tool === 'tsq' ? 'ลากไม้ทีให้ขอบบนผ่านจุดนี้ก่อน แล้วแตะจุดอีกครั้ง' : 'เลื่อนไม้ทีและฉากให้ขอบ (สีส้ม) ผ่านจุดนี้ก่อน แล้วแตะจุดอีกครั้ง'); renderAll();
}
function startBtns() { if (!(S.tool === 'tsq' || S.tool === 'sq45' || S.tool === 'sq30') || (S.tool === 'tsq' && !S.tsq.att)) return '';
  if (U.pickStart === 'ref') { const R = U.pickRefP; return `<span class="lab">📐 ระบุระยะจากจุดอ้างอิง</span>${R ? `<span class="hint" style="flex-basis:auto">จุดอ้างอิง (วงสีม่วง) · แตะจุดอื่นเพื่อเปลี่ยน</span><label>X <input id="dtOX" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" value="${esc(U.offX || '')}" placeholder="0"> mm</label><label>Y <input id="dtOY" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" value="${esc(U.offY || '')}" placeholder="0"> mm</label><button class="b go" data-act="offok">ตั้งจุดเริ่ม ✓</button><span class="hint">X บวก = ไปทางขวา ลบ = ทางซ้าย · Y บวก = ขึ้น ลบ = ลง · ระบบทำเครื่องหมายจุดด้วยบรรทัดสเกลให้ (เหมือนวัดจริง)</span>` : '<span class="hint" style="flex-basis:auto">① แตะจุดอ้างอิง เช่น จุด S หรือมุมของภาพที่เขียนแล้ว</span>'}<button class="b" data-act="pickoff">ยกเลิก</button>`; }
  if (U.pickStart) return `<span class="lab">🎯 เลือกจุดเริ่ม</span><span class="hint" style="flex-basis:auto">แตะจุดที่จะเริ่มเส้น: ปลายเส้นที่เขียนแล้ว จุดตัด เครื่องหมาย หรือตำแหน่งใดก็ได้บนกระดาษ${easy() ? ' (เครื่องมือจะเลื่อนไปวางให้)' : ''}</span><button class="b" data-act="pickref">📐 ระบุระยะจากจุดอ้างอิง</button><button class="b" data-act="pickoff">ยกเลิก</button>`;
  return `<button class="b" data-act="pick">🎯 เลือกจุดเริ่มเอง</button><button class="b" data-act="pickref">📐 ระยะจากจุดอ้างอิง</button>${U.lastEnd && !(U.start && dist(U.start.p, U.lastEnd) < .05) ? `<button class="b" data-act="cont">➡ ต่อจากปลายเส้นล่าสุด</button>` : ''}`; }
function startAt(P, pref) {
  const oe = onEdge(P, activeEdges().filter(e => !pref || e.k === pref)) || onEdge(P); if (!oe) return false;
  setStart(P, oe.e); return true;
}
// one click: pencil, line type, tool, orientation and placement for the coach's next line
async function autoSetup() {
  const C = coachNext(); const a = C && C.auto; if (!a) { info('ทำตามขั้นตอนในแท็บผู้ช่วย', C ? C.title : ''); return; }
  if (a.mark && !(a.kind === 'line' && a.p) && !((a.kind === 'arc' || a.kind === 'ell') && a.c)) { // first measure the start point with the scale
    selectTool('scale'); S.scale = '1:1'; U.scaleRef = a.mark.from; const dirs = scaleDirs(); U.scaleDir = Math.max(0, dirs.findIndex(d => dot(d.u, a.mark.u) > 0.999)); U.scaleD = '';
    save(); renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtSD'); if (i) i.focus(); }, 30);
    info('ต้องวัดตำแหน่งจุดเริ่มก่อน', `วางบรรทัดสเกลที่${pname(a.mark.from)}ให้แล้ว พิมพ์ระยะ ${fmt(a.mark.d)} mm แล้วกด "ทำเครื่องหมาย" จากนั้นกด 🪄 อีกครั้ง`); return; }
  S.lt = a.type; S.pencil = CFG.pencil[a.type];
  if (a.kind === 'arc') { selectTool('comp'); if (a.c) { U.comp.c = a.c; U.comp.full = a.full; if (!a.full) { U.comp.a0 = String(Math.round(a.a0 * 10) / 10); U.comp.a1 = String(Math.round(a.a1 * 10) / 10); } } save(); renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtR'); if (i) i.focus(); }, 30); info('จัดเครื่องมือให้แล้ว', `ดินสอ ${S.pencil} · ${LT[a.type].th} · วงเวียน` + (a.c ? ' ปักที่จุดศูนย์กลางแล้ว พิมพ์รัศมีเอง' : ' ทำเครื่องหมายจุดศูนย์กลางก่อน')); return; }
  if (a.kind === 'ell') { selectTool('ell'); Object.assign(U.ell, { mode: 'iso', plane: a.plane, r: String(a.R), dm: false, part: !a.full, t0: String(Math.round(a.t0 * 10) / 10), t1: String(Math.round(a.t1 * 10) / 10) }); if (a.c) U.ell.c = a.c; save(); renderAll(); info('จัดเครื่องมือให้แล้ว', `ดินสอ ${S.pencil} · วงรีไอโซเมตริก R${fmt(a.R)} ${ISOPL[a.plane][0]}` + (a.c ? ' ที่จุดศูนย์กลางแล้ว กด "เขียนวงรี"' : ' แตะจุดศูนย์กลาง')); return; }
  if (a.kind === 'conn') { selectTool('conn'); save(); renderAll(); info('จัดเครื่องมือให้แล้ว', 'ขอบตรงต่อจุด: แตะจุดล่างแล้วแตะจุดบน'); return; }
  ensureTsq(); U.q = null;
  if (a.tool === 'tsq') { S.tool = 'tsq'; U.edgePref = 'tsq'; }
  else if (a.tool === 'sqV') { if (S.tool !== 'sq30') S.tool = 'sq45'; if (S.tool === 'sq45') S.sq.o45 = S.hand === 'R' ? 0 : 1; else S.sq.o30 = S.hand === 'R' ? 0 : 2; U.edgePref = 'sqV'; }
  else if (a.tool === 'sq45') { S.tool = 'sq45'; S.sq.o45 = orient45(a.ang); U.edgePref = 'sqH'; }
  else { S.tool = 'sq30'; S.sq.o30 = orient30(a.ang); U.edgePref = 'sqH'; }
  if (!S.once.sqPlaced) S.once.sqPlaced = 1;
  renderAll();
  if (a.p) { await autoPlace(a.p, U.edgePref); startAt(a.p, U.edgePref); if (a.back) { U.back = String(Math.round(a.back * 10) / 10); renderCtx(); } info('จัดเครื่องมือให้แล้ว', `ดินสอ ${S.pencil} · ${LT[a.type].th} · ${TOOLS[S.tool].th} วางที่จุดเริ่มแล้ว เหลือพิมพ์ความยาวแล้วกด "ลากเส้น"`); }
  else info('จัดเครื่องมือให้แล้ว', 'ต้องทำเครื่องหมายจุดเริ่มด้วยบรรทัดสเกลก่อน (ดูขั้นตอนในแท็บผู้ช่วย)');
}
const ISOU = [[Math.cos(30 * D2R), Math.sin(30 * D2R)], [Math.cos(150 * D2R), Math.sin(150 * D2R)], [0, 1]];
function isoAxis(u) { for (let i = 0; i < 3; i++) if (Math.abs(Math.abs(dot(u, ISOU[i])) - 1) < 1e-3) return i; return -1; }
function hasSeg(a, b) { return live(S.lines).some(l => !l.err && ((dist(l.a, a) < .05 && dist(l.b, b) < .05) || (dist(l.a, b) < .05 && dist(l.b, a) < .05) || (segPt(a, l.a, l.b) < .05 && segPt(b, l.a, l.b) < .05))) ; }
function extCands(p1, p2) { // candidate extension directions
  const u = nrm(sub(p2, p1)); if (S.kind === 'iso') { const i = isoAxis(u); if (i < 0) return null; const o = [0, 1, 2].filter(j => j !== i).map(j => ISOU[j]); return [o[0], mul(o[0], -1), o[1], mul(o[1], -1)]; }
  const n = [-u[1], u[0]]; return [n, mul(n, -1)];
}
function genOff(p1, p2, e) { // stack parallel dims 7 mm apart
  const u = nrm(sub(p2, p1)); const sp = p => crs(u, p) / crs(u, e); const tp = p => crs(e, p) / crs(e, u); const base = sp(p1); const t0 = Math.min(tp(p1), tp(p2)), t1 = Math.max(tp(p1), tp(p2));
  let best = base + 10 - 7; const k = viewOfPt(p1);
  for (const d of live(S.dims)) { if (!(d.kind === 'AL' || d.kind === 'IS') || viewOfPt(d.p1) !== k) continue; const du = nrm(sub(d.p2, d.p1)); if (Math.abs(Math.abs(dot(du, u)) - 1) > 1e-3 || dot(d.e, e) < 0.999) continue; const a0 = Math.min(tp(d.p1), tp(d.p2)), a1 = Math.max(tp(d.p1), tp(d.p2)); if (Math.min(a1, t1) - Math.max(a0, t0) < -0.3) continue; best = Math.max(best, sp(d.p1) + d.off); }
  return Math.round((best + 7 - base) * 10) / 10;
}
function planAuto() { // U.dimPts set (2 points): choose kind/side/extension/offset
  const [p1, p2] = U.dimPts; const dx = Math.abs(p2[0] - p1[0]), dy = Math.abs(p2[1] - p1[1]); const k = viewOfPt(p1); const bx = TK.views[k].box; const cen = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2]; const mid = mul(add(p1, p2), .5);
  if (S.kind === 'iso') { const C = extCands(p1, p2); if (!C) { U.dimAuto = null; return false; } let bi = 0, bv = -1e9; C.forEach((c, i) => { const v = dot(c, sub(mid, cen)); if (v > bv) { bv = v; bi = i; } }); if (U.dimFlip != null) bi = U.dimFlip % C.length; U.dimAuto = { kind: 'IS', e: C[bi], n: C.length, i: bi }; U.dimOff = String(genOff(p1, p2, C[bi])); return true; }
  let ax = U.dimAx; if (!ax) ax = dx < .2 ? 'V' : dy < .2 ? 'H' : hasSeg(p1, p2) ? 'AL' : dx >= dy ? 'H' : 'V';
  if (ax === 'AL') { const C = extCands(p1, p2); let bi = dot(C[0], sub(mid, cen)) >= 0 ? 0 : 1; if (U.dimFlip != null) bi = U.dimFlip % 2; U.dimAuto = { kind: 'AL', e: C[bi], n: 2, i: bi }; U.dimOff = String(genOff(p1, p2, C[bi])); return true; }
  let side = ax === 'H' ? (mid[1] >= cen[1] ? 1 : -1) : (mid[0] >= cen[0] ? 1 : -1); const os = outSideOf(k, ax); if (os) side = os; if (U.dimFlip != null) side = U.dimFlip % 2 ? -side : side;
  U.dimAuto = { kind: ax, side, n: 2, i: U.dimFlip || 0 }; U.dimOff = String(nextOff(k, ax, side)); return true;
}
// side of a view that faces away from the other views (+1 = above/right, -1 = below/left, 0 = both free)
function outSideOf(k, ax) { if (S.kind !== 'ortho' || !TK.views[k]) return 0; const V = TK.views, t3 = !!TK.third;
  if (k === 'F') return ax === 'H' ? (V.T ? (t3 ? -1 : 1) : 0) : (V.L ? -1 : 0);
  if (k === 'T') return ax === 'H' ? (t3 ? 1 : -1) : 0;
  if (k === 'L') return ax === 'V' ? 1 : 0; return 0; }
// ISO 129-1: a closed chain (every part + the overall size) is over-dimensioning
function closedChain() { const D = live(S.dims).filter(o => !o.err && (o.kind === 'H' || o.kind === 'V')).map(o => ({ o, w: dimWorld(o) })).filter(x => x.w);
  const K = v => (Math.round(v * 10) / 10).toFixed(1);
  for (const X of D) { const oth = D.filter(Y => Y !== X && Y.w.ax === X.w.ax && Y.w.a >= X.w.a - .3 && Y.w.b <= X.w.b + .3 && !(Math.abs(Y.w.a - X.w.a) < .3 && Math.abs(Y.w.b - X.w.b) < .3));
    if (oth.length < 2) continue; const reach = new Set([K(X.w.a)]); let ch = true; while (ch) { ch = false; for (const Y of oth) if (reach.has(K(Y.w.a)) && !reach.has(K(Y.w.b))) { reach.add(K(Y.w.b)); ch = true; } }
    if (reach.has(K(X.w.b))) return { tot: X.o, parts: oth.filter(Y => reach.has(K(Y.w.a))).map(Y => Y.o) }; }
  return null; }
function autoOff() { const k = viewOfPt(U.dimPts[0]); if ((U.dimMode || 'par') === 'chain' && U.chainOff) return U.chainOff; return nextOff(k, U.dimKind, U.dimSide); }
function nextOff(k, kind, side) { const o = live(S.dims).filter(d => (d.kind === kind) && d.side === side && viewOfPt(d.p1) === k).map(d => d.off); return o.length ? Math.max(...o) + 7 : 10; }

/* ---------------- context bar (inputs per tool) ---------------- */
function focusLen() { setTimeout(() => { const i = ROOT.querySelector('#dtLen'); if (i) { i.focus(); i.select(); } }, 30); }
function renderCtx() {
  const c = ROOT.querySelector('.dt-ctx'); if (!c || !S) return;
  const active = document.activeElement; const keepId = active && c.contains(active) ? active.id : null; const selS = active && active.selectionStart;
  let h = '';
  const t = S.tool;
  if (S.finished) h = '';
  else if (t === 'cc' && U.cc) h = ccPanel();
  else if ((t === 'sel' || !t) && !U.selOp && ssObjs().length > 1) h = ssPanel();
  else if ((t === 'sel' || !t) && selObj()) { const o = selObj(); h = `<span class="lab">เลือกแล้ว: ${LT[o.t] ? LT[o.t].th : o.t}${o.a ? ' ยาว ' + fmt(Math.round(dist(o.a, o.b) * 10) / 10) + ' mm' : o.rx ? ' วงรี ' + fmt(Math.round(o.rx * 200) / 100) + '×' + fmt(Math.round(o.ry * 200) / 100) : ' R' + fmt(o.r)}</span><span class="hint" style="flex-basis:auto">เปลี่ยนเป็น:</span><span class="seg">${['cons', 'vis', 'hid', 'cen'].map(k => `<button class="b" data-chlt="${k}" aria-pressed="${o.t === k}">${LT[k].th}</button>`).join('')}</span>${o.a ? `<button class="b" data-selop="off" aria-pressed="${U.selOp === 'off'}">⇉ Offset (เส้นขนาน)</button><button class="b" data-selop="ext" aria-pressed="${U.selOp === 'ext' || U.selOp === 'extTo'}">↔ Extend (ยืด/หด)</button>` : ''}${o.rx ? '' : `<button class="b" data-selop="rot" aria-pressed="${U.selOp === 'rot'}">⟲ Rotate (หมุน)</button>`}<button class="b" data-selop="size" aria-pressed="${U.selOp === 'size'}">📏 แก้ขนาด</button><button class="b" data-act="seldel">🗑 ลบเส้นนี้</button><button class="b" data-act="selnone">ยกเลิก</button>${o.a && U.selOp === 'off' ? `<span class="lab">⇉ Offset</span><label>ระยะ <input id="dtOD" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(U.offD || '')}"> mm</label><span class="hint" style="flex-basis:auto">กดด้านที่จะสร้างเส้นขนาน:</span><span class="seg">${sideNames(o).map(([k, l]) => `<button class="b go" data-os="${k}">${l}</button>`).join('')}</span>` : ''}${o.a && (U.selOp === 'ext' || U.selOp === 'extTo') ? `<span class="lab">↔ Extend</span><span class="seg">${[['a', endNames(o)[0]], ['b', endNames(o)[1]], ['both', 'ทั้งสองปลาย']].map(([k, l]) => `<button class="b" data-ee="${k}" aria-pressed="${(U.extE || 'b') === k}">${l}</button>`).join('')}</span><label>ระยะ <input id="dtED" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" value="${esc(U.extD || '')}"> mm</label><button class="b go" data-act="extok">ยืด/หด ✓</button><button class="b" data-act="extto" aria-pressed="${U.selOp === 'extTo'}">⟶| ยืดไปชนเส้น</button>${U.selOp === 'extTo' ? '<span class="hint" style="flex-basis:auto">👉 แตะเส้นขอบเขตที่ต้องการให้ยืดไปชน</span>' : '<span class="hint" style="flex-basis:auto">ค่าบวก = ยืดออก · ค่าลบ = หดเข้า</span>'}` : ''}${U.selOp === 'size' ? sizePanel(o) : ''}${U.selOp === 'rot' ? `<span class="lab">⟲ หมุน</span><span class="hint" style="flex-basis:auto">จุดหมุน:</span><span class="seg">${(o.a ? [['a', endNames(o)[0]], ['b', endNames(o)[1]], ['m', 'กึ่งกลางเส้น']] : [['a', 'จุดศูนย์กลางโค้ง']]).concat([['pick', U.rotC && U.rotW === 'pick' ? '🎯 ' + ptxt(U.rotC) : '🎯 แตะเลือกจุด']]).map(([k, l]) => `<button class="b" data-rw="${k}" aria-pressed="${(U.rotW || 'a') === k}">${l}</button>`).join('')}</span><label>มุม <input id="dtRA" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="1" value="${esc(U.rotA || '')}">°</label><span class="seg">${['90', '-90', '180', '45', '30'].map(v => `<button class="b" data-ra="${v}">${v}°</button>`).join('')}</span><span class="seg">${[['one', 'เส้นนี้'], ['view', 'ทั้งภาพนี้']].map(([k, l]) => `<button class="b" data-rs="${k}" aria-pressed="${(U.rotScope || 'one') === k}">${l}</button>`).join('')}</span><label><input type="checkbox" id="dtRC" ${U.rotCopy ? 'checked' : ''}> คัดลอก (เก็บของเดิม)</label><button class="b go" data-act="rotok">หมุน ✓</button><span class="hint" style="flex-basis:auto">มุมบวก = ทวนเข็มนาฬิกา ↺ · มุมลบ = ตามเข็มนาฬิกา ↻ · เส้นประสีฟ้า = ตำแหน่งหลังหมุน${U.rotW === 'pick' && !U.rotC ? ' · 👉 แตะจุดหมุนบนกระดาษ' : ''}</span>` : ''}<span class="hint">${easy() ? 'ระบบเปลี่ยนดินสอให้ตามชนิดเส้น' : 'ใช้ดินสอที่เลือกอยู่ (' + (S.pencil || '-') + ') ตรวจให้ตรงกับชนิดเส้น'} · แตะเส้นอื่นเพื่อเลือกต่อ</span>` + (U.selOp ? '' : ssBtns()); }
  else if (t === 'text' && txtObj()) { const hs = U.txtH || '3.5'; h = `<span class="lab">✏️ แก้ไขข้อความ</span><span class="hint" style="flex-basis:auto">ลากข้อความบนกระดาษเพื่อย้ายตำแหน่งได้</span><label>ข้อความ <input id="dtTX" type="text" maxlength="80" style="width:14em" value="${esc(U.txtVal || '')}"></label><label>สูง <select id="dtTH">${['2.5', '3.5', '5', '7'].map(v => `<option${v === hs ? ' selected' : ''}>${v}</option>`).join('')}</select> mm</label><span class="seg">${[['l', 'ชิดซ้าย'], ['c', 'กึ่งกลาง']].map(([k, l]) => `<button class="b" data-tal="${k}" aria-pressed="${(U.txtAl || 'l') === k}">${l}</button>`).join('')}</span><button class="b go" data-act="txtsave">บันทึก ✓</button><button class="b" data-act="txtdel">🗑 ลบ</button><button class="b" data-act="txtdone">เสร็จ</button>`; }
  else if (t === 'text') { const hs = U.txtH || '3.5'; h = `<span class="lab">ตัวหนังสือ (Lettering)</span>${U.txtPos ? '' : '<span class="hint" style="flex-basis:auto">👉 แตะตำแหน่งบนกระดาษ (มุมล่างซ้ายของข้อความ) หรือใส่ในตารางรายการ:</span>'}<button class="b" data-act="tbedit">📋 แก้ไขตารางรายการ</button><span class="hint" style="flex-basis:auto">ไม่ต้องเขียนชื่อภาพ (FRONT VIEW, TOP VIEW, SIDE VIEW) ตาม ISO/มอก. ตำแหน่งภาพและสัญลักษณ์ระบบการฉายในตารางรายการบอกอยู่แล้ว</span>${U.txtPos ? `<label>ข้อความ <input id="dtTX" type="text" maxlength="80" style="width:14em" value="${esc(U.txtVal || '')}"></label><label>สูง <select id="dtTH">${['2.5', '3.5', '5', '7'].map(v => `<option${v === hs ? ' selected' : ''}>${v}</option>`).join('')}</select> mm</label><span class="seg">${[['l', 'ชิดซ้าย'], ['c', 'กึ่งกลาง']].map(([k, l]) => `<button class="b" data-tal="${k}" aria-pressed="${(U.txtAl || 'l') === k}">${l}</button>`).join('')}</span><button class="b go" data-act="txtok">วางข้อความ ✓</button><button class="b" data-act="txtcancel">ยกเลิก</button>` : ''}<span class="hint">ตัวอักษรตามมาตรฐาน ISO 3098: ตัวเลขขนาดสูง 3.5 mm · หัวข้อ/ชื่อภาพ 5–7 mm · ใช้ดินสอ H หรือ HB</span>`; }
  else if (t === 'hatch') { const H = U.hat || (U.hat = { pat: 'gen', ang: 45, sp: 3 }); const au = easy() && U.hatAuto !== false; h = `<span class="lab">ลายตัด (Hatching)</span>${easy() ? `<label><input type="checkbox" id="dtHAuto" ${au ? 'checked' : ''}> 🪄 เลือกลายให้อัตโนมัติ</label>` : ''}${au ? '' : `<span class="seg">${Object.keys(PATN).map(k => `<button class="b" data-hp="${k}" aria-pressed="${H.pat === k}" title="${PATN[k]}">${PATI[k]} ${PATN[k].split(' (')[0]}</button>`).join('')}</span><label>มุม <select id="dtHA">${[45, 135, 30, 60, 120, 150].map(v => `<option${H.ang === v ? ' selected' : ''}>${v}</option>`).join('')}</select>°</label><label>ระยะห่าง <select id="dtHS">${[1.5, 2, 2.5, 3, 4, 5].map(v => `<option${H.sp === v ? ' selected' : ''}>${v}</option>`).join('')}</select> mm</label>`}<span class="hint" style="flex-basis:auto">👉 แตะภายในพื้นที่ผิวตัด (สีฟ้าอ่อน) ทีละพื้นที่</span><span class="hint">ชิ้นที่ติดกันใช้ลายต่างทิศ (45°/135°) หรือระยะห่างต่างกัน · ชิ้นเดียวกันใช้ลายเดียวกันทุกพื้นที่ · ไม่ตัดเพลา สลัก โบลต์ นัต แหวน ลิ่ม ตามแนวยาว · เส้นบาง ดินสอ 2H · พื้นที่แคบใช้ระยะห่างน้อยลง</span>`; }
  else if (t === 'lib') { const L = U.lib || (U.lib = libDefaults('pin', 10)); h = `<span class="lab">ชิ้นส่วนสำเร็จรูป</span><span class="seg">${Object.keys(LIBN).map(k => `<button class="b" data-lib="${k}" aria-pressed="${L.type === k}">${LIBN[k].split(' (')[0]}</button>`).join('')}</span>${LIBF[L.type].map(([f, lab]) => `<label>${lab} <input id="dtLB_${f}" data-lf="${f}" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(L[f])}"></label>`).join('')}${L.type !== 'brg' ? '<button class="b" data-act="libstd">ตามสัดส่วนมาตรฐานจาก d</button>' : ''}<span class="lab">ทิศแกน</span><span class="seg">${[[0, '→'], [90, '↑'], [180, '←'], [270, '↓']].map(([a, l]) => `<button class="b" data-lan="${a}" aria-pressed="${L.ang === a}">${l}</button>`).join('')}</span><label><input type="checkbox" id="dtLC" ${L.cen !== false ? 'checked' : ''}> เส้นศูนย์กลาง</label>${U.libP ? `<span>จุดวาง ${ptxt(U.libP)}</span><button class="b go" data-act="libok">วางชิ้นส่วน ✓</button><button class="b" data-act="libcancel">ยกเลิก</button>` : `<span class="hint" style="flex-basis:auto">👉 แตะจุดวาง = ${LIBANCH[L.type]} · ลูกศรทิศแกนชี้จากจุดวางไปทาง${L.type === 'pin' || L.type === 'bolt' ? 'ปลายก้าน' : 'ความหนา'}</span>`}${(S.libs || []).length ? '<button class="b" data-act="libundo">↶ เอาชิ้นล่าสุดออก</button>' : ''}<span class="hint">ใส่ขนาดตามแบบ (mm) ระบบเขียนเส้นแบบมาตรฐานให้ (เส้นเต็มหนา HB · เส้นโคนเกลียว/ศูนย์กลาง 2H) ส่วนที่ถูกชิ้นอื่นบังจะเป็นสีส้ม ให้ตัดออกด้วย ✂ Trim</span>`; }
  else if (t === 'bal') h = `<span class="lab">บอลลูน (Balloon)</span><label>หมายเลข <input id="dtBN" type="text" maxlength="3" style="width:3.4em" value="${esc(U.balN || nextBalN())}"></label><label>Ø <select id="dtBD">${['8', '10', '12'].map(v => `<option${(U.balD || '10') === v ? ' selected' : ''}>${v}</option>`).join('')}</select> mm</label><span class="hint" style="flex-basis:auto">${U.balP ? '② แตะตำแหน่งวงกลมบอลลูน (นอกภาพ เรียงเป็นแนวเดียวกัน)' : '① แตะภายในเนื้อชิ้นส่วน = ปลายเส้นชี้ (จุดดำ)'}</span>${U.balP ? '<button class="b" data-act="balcancel">ยกเลิก</button>' : ''}<button class="b" data-act="pledit">📋 ตารางรายการชิ้นส่วน</button><span class="hint">หมายเลขต้องตรงกับลำดับในตารางรายการชิ้นส่วน · ชิ้นเหมือนกันหลายชิ้นใช้บอลลูนเดียว · เส้นชี้ไม่เป็นแนวนอน/ตั้งพอดี และไม่ขนานลายตัด</span>`;
  else if (t === 'sel') h = `<span class="lab">${U.selOp === 'off' ? '⇉ Offset (เส้นขนาน)' : U.selOp ? '↔ Extend (ยืด/หด)' : 'เลือกเส้น (Select)'}</span><span class="hint" style="flex-basis:auto">👉 แตะเส้นที่เขียนแล้ว${U.selOp === 'off' ? ' แล้วพิมพ์ระยะและกดด้านที่จะสร้างเส้นขนาน' : U.selOp ? ' แล้วเลือกปลายเส้น พิมพ์ระยะยืด/หด หรือกด "ยืดไปชนเส้น"' : ' แล้วเลือกชนิดเส้นใหม่ หรือใช้ Offset / Extend'}</span>`;
  else if (U.moveS) { const B = layoutBox(TK); h = `<span class="lab">📍 ย้ายจุดเริ่ม S</span><span class="hint" style="flex-basis:auto">แตะตำแหน่งใหม่ของจุด S บนกระดาษ หรือกดลูกศรเลื่อนทีละ 5 mm · กรอบเส้นประสีเขียว = พื้นที่รูปรวมที่บอกขนาด ต้องอยู่ในกรอบกระดาษ</span><span class="seg">${[['-5,0', '←'], ['0,5', '↑'], ['0,-5', '↓'], ['5,0', '→']].map(([d, l]) => `<button class="b" data-nudge="${d}">${l}</button>`).join('')}</span><button class="b" data-act="centre">จัดกลางกระดาษอัตโนมัติ</button><button class="b go" data-act="moveSdone">เสร็จ ✓</button><span class="hint">ระยะห่างจากกรอบ: ซ้าย ${fmt(Math.round(B[0] - FRAME.x0))} · ขวา ${fmt(Math.round(FRAME.x1 - B[2]))} · บน ${fmt(Math.round(FRAME.y1 - B[3]))} · ล่าง ${fmt(Math.round(B[1] - FRAME.y0))} mm</span>`; }
  else if (!t && TK.free) h = `<span class="lab">เขียนอิสระ</span><span class="hint" style="flex-basis:auto">เลือกคำสั่งจากริบบอน (Line, Circle ...) หรือเครื่องมือเขียนแบบ แล้วเริ่มเขียนได้เลย · นำเข้าแบบงานที่แท็บ "แบบงาน" ทางขวา</span>`;
  else if (!t) h = easy() ? `<span class="lab">เริ่มอย่างไร?</span><button class="b go" data-act="auto">🪄 จัดเครื่องมือให้สำหรับเส้นถัดไป</button><button class="b" data-act="moveS">📍 ย้ายจุดเริ่ม S</button><span class="hint">หรือกดปุ่ม "ต้องการเขียนอะไร?" ที่แถบซ้าย (เส้นนอน เส้นตั้ง เอียง 45° ...) ระบบจะเลือกเครื่องมือ ดินสอ และวางไม้ที/ฉากให้ แล้วแตะจุดเริ่มบนกระดาษ</span>` : `<span class="hint">เลือกดินสอ ชนิดเส้น และเครื่องมือจากแถบซ้าย · ลากพื้นโต๊ะเพื่อเลื่อน · ปุ่ม + − ขยาย/ย่อ</span>`;
  else if (t === 'tsq' && !S.tsq.att) h = `<span class="lab">วางหัวไม้ทีชิดขอบโต๊ะ:</span><span class="seg"><button class="b" data-att="L">ขอบซ้าย</button><button class="b" data-att="R">ขอบขวา</button><button class="b" data-att="T">ขอบบน</button></span><span class="hint">หัวไม้ที (Head) ต้องแนบสนิทกับขอบใช้งานของโต๊ะเสมอ จึงจะได้เส้นนอนขนานกันทุกเส้น</span>`;
  else if ((t === 'tsq' || t === 'sq45' || t === 'sq30')) {
    if (U.start) {
      const e = U.start.e; const fw = e.k === 'tsq' ? '→' : e.k === 'sqV' ? '↑' : (e.u[0] > 0 ? '↗' : '↖'); const bw = e.k === 'tsq' ? '←' : e.k === 'sqV' ? '↓' : (e.u[0] > 0 ? '↙' : '↘');
      const nm = e.k === 'tsq' ? ['ไปทางขวา', 'ไปทางซ้าย'] : e.k === 'sqV' ? ['ขึ้น', 'ลง'] : (e.u[0] > 0 ? ['ขึ้นขวา', 'ลงซ้าย'] : ['ขึ้นซ้าย', 'ลงขวา']); const showBack = U.showBack || num(U.back) > 0;
      h = `<span class="lab">① จุดเริ่ม</span><span class="hint" style="flex-basis:auto">วงสีส้ม ● = ปลายเส้นด้านที่เริ่มลาก (แตะจุดอื่นบนขอบเครื่องมือเพื่อเปลี่ยน)</span><button class="b" data-act="pick">🎯 เปลี่ยนจุดเริ่ม</button>${U.lastEnd && dist(U.start.p, U.lastEnd) > .05 ? '<button class="b" data-act="cont">➡ ต่อจากปลายเส้นล่าสุด</button>' : ''}<span class="lab">② ทิศ</span><span class="seg" role="group" aria-label="ทิศทาง"><button class="b" data-dir="1" aria-pressed="${U.dir === 1}">${fw} ${nm[0]}</button><button class="b" data-dir="-1" aria-pressed="${U.dir === -1}">${bw} ${nm[1]}</button></span><label><span class="lab">③ ความยาว</span> <input id="dtLen" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(U.len)}"> mm</label><button class="b go" data-act="draw">ลากเส้น ✓</button><button class="b" data-act="cancel">ยกเลิก</button>${showBack ? `<label>ยื่นเลยจุดเริ่ม <input id="dtBack" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(U.back)}" placeholder="0"> mm</label>` : '<button class="b" data-act="showback">+ ยื่นเลยจุดเริ่ม</button>'}<span class="hint">ดินสอ ${S.pencil || '-'} · ${S.lt ? LT[S.lt].th : 'ยังไม่เลือกชนิดเส้น'} · เส้นเริ่มที่วงสีส้มแล้ววิ่งไปตามลูกศรเท่ากับความยาวที่พิมพ์${showBack ? ' · "ยื่นเลยจุดเริ่ม" ใช้กับเส้นศูนย์กลางที่ต้องยื่นเลยขอบรูป 3 mm' : ''}</span>`;
    } else if (t === 'tsq') h = easy() ? `<span class="lab">เส้นนอน · ไม้ที (T-square)</span><span class="hint" style="flex-basis:auto">👉 แตะจุดเริ่มบนกระดาษ ไม้ทีจะเลื่อนไปวางให้เอง</span><button class="b" data-act="auto">🪄 จัดให้ตามเส้นถัดไป</button>` : `<span class="lab">ไม้ที (T-square)</span><span class="hint">ลากตัวไม้ทีขึ้น-ลงให้ขอบบนผ่านจุดที่ต้องการ (ดูดเข้าหาจุดอัตโนมัติ) แล้วแตะจุดบนขอบเพื่อเริ่มลากเส้นนอน</span><button class="b" data-act="detach">ย้ายหัวไม้ที</button>`;
    else {
      const opts = t === 'sq45' ? [[0, '◣ ขอบตั้งซ้าย · เอียง 135°'], [1, '◢ ขอบตั้งขวา · เอียง 45°']] : [[0, '◣ ตั้งซ้าย · 120°'], [1, '◣ ตั้งซ้าย · 150°'], [2, '◢ ตั้งขวา · 60°'], [3, '◢ ตั้งขวา · 30°']];
      const cur = t === 'sq45' ? S.sq.o45 : S.sq.o30;
      h = `<span class="lab">${TOOLS[t].th}</span><span class="seg" role="group" aria-label="การวางฉาก">${opts.map(([k, l]) => `<button class="b" data-or="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</span>${easy() ? `<span class="seg">${[['sqV', 'ใช้ขอบตั้ง ↑'], ['sqH', 'ใช้ขอบเอียง']].map(([k, l]) => `<button class="b" data-ep="${k}" aria-pressed="${(U.edgePref || 'sqV') === k}">${l}</button>`).join('')}</span><span class="hint">👉 แตะจุดเริ่มบนกระดาษ ไม้ทีและฉากจะเลื่อนไปวางให้เอง · ${orientName()}</span>` : `<span class="hint">ฉากนั่งบนขอบไม้ทีเสมอ ลากฉากซ้าย-ขวาให้ขอบผ่านจุด (ขอบสีส้มคือขอบที่ใช้ลากเส้น) แล้วแตะจุดบนขอบเพื่อเริ่ม · ${orientName()}</span>`}`;
    }
  } else if (t === 'comp') {
    const C = U.comp;
    const md = C.mode || 'cr', cen = md === 'cr' || md === 'cd'; const G = compGeom(C);
    h = `<span class="lab">วงเวียน (Compass) · CIRCLE / ARC</span><span class="seg">${CMODE.map(([k, l, en]) => `<button class="b" data-cm="${k}" aria-pressed="${md === k}" title="${en}">${l}</button>`).join('')}</span>`;
    if (!cen) { const nm = { '2p': ['ปลายเส้นผ่านศูนย์กลางจุดที่ 1', 'จุดที่ 2'], '3p': ['จุดที่ 1', 'จุดที่ 2', 'จุดที่ 3'], a3: ['จุดเริ่มโค้ง', 'จุดผ่านกลางโค้ง', 'จุดจบโค้ง'], cse: ['จุดศูนย์กลาง', 'จุดเริ่ม (กำหนดรัศมี)', 'จุดจบ (ทวนเข็มนาฬิกา)'] }[md]; const P = C.pts || [];
      h += `<span class="hint" style="flex-basis:auto">${P.length < nm.length ? '👉 แตะ' + nm[P.length] + ` (${P.length + 1}/${nm.length})` : '✓ ครบแล้ว'}</span>${P.length ? '<button class="b" data-act="cmreset">เริ่มจุดใหม่</button>' : ''}${G.why ? '' : `<span>R ${fmt(Math.round(G.r * 100) / 100)} · Ø ${fmt(Math.round(G.r * 200) / 100)}${G.a1 - G.a0 < 359.5 ? ` · ${fmt(Math.round(G.a0 * 10) / 10)}°→${fmt(Math.round(nang(G.a1) * 10) / 10)}°` : ''}</span><button class="b go" data-act="arc">เขียน ✓</button>`}<span class="hint">จุดต้องเป็นจุดที่มีอยู่ เช่น ปลายเส้น จุดตัด จุดศูนย์กลาง หรือเครื่องหมายจากบรรทัดสเกล · ไส้วงเวียนเบอร์เดียวกับดินสอของเส้นชนิดนั้น</span>`; }
    else h += `${C.c ? `<span>ศูนย์กลาง ${ptxt(C.c)}</span>` : '<span class="hint" style="flex-basis:auto">แตะจุดศูนย์กลาง (ต้องเป็นจุดตัดหรือเครื่องหมาย)</span>'}${md === 'cd' ? `<label>เส้นผ่านศูนย์กลาง Ø <input id="dtD" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(C.d || '')}"> mm</label>` : ''}<label${md === 'cd' ? ' hidden' : ''}>รัศมี R <input id="dtR" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(C.r)}"> mm</label><label><input type="checkbox" id="dtFull" ${C.full ? 'checked' : ''}> วงกลมเต็มวง</label>${C.full ? '' : `<label>มุมเริ่ม <input id="dtA0" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(C.a0)}">°</label><label>มุมจบ <input id="dtA1" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(C.a1)}">°</label>`}<button class="b go" data-act="arc">เขียนส่วนโค้ง ✓</button><span class="hint">มุมวัดทวนเข็มนาฬิกาจากแนวขวา (0°) · ${md === 'cd' ? 'ระบบหารสองเป็นรัศมีให้' : 'แบบบอก Ø ให้เลือก "ศูนย์กลาง + D" หรือพิมพ์ 30/2'} · ทุกช่องพิมพ์สูตรได้ เช่น 60/2+5 · ไส้วงเวียนต้องเบอร์เดียวกับดินสอของเส้นชนิดนั้น</span>`;
  } else if (t === 'ell') { const E = U.ell; const G = ellGeom(E);
    h = `<span class="lab">วงรี (ELLIPSE)</span><span class="seg">${[['iso', 'วงรีไอโซเมตริก (Isocircle)'], ['axis', 'กำหนดแกน (Axis)']].map(([k, l]) => `<button class="b" data-elm="${k}" aria-pressed="${E.mode === k}">${l}</button>`).join('')}</span>${E.c ? `<span>ศูนย์กลาง ${ptxt(E.c)}</span>` : '<span class="hint" style="flex-basis:auto">👉 แตะจุดศูนย์กลาง (จุดตัดของเส้นศูนย์กลาง/เครื่องหมาย)</span>'}`;
    if (E.mode === 'iso') h += `<span class="seg">${Object.entries(ISOPL).map(([k, [l]]) => `<button class="b" data-epl="${k}" aria-pressed="${(E.plane || 'T') === k}">${l}</button>`).join('')}</span><span class="seg"><button class="b" data-edm="0" aria-pressed="${!E.dm}">R</button><button class="b" data-edm="1" aria-pressed="${!!E.dm}">Ø</button></span><label>${E.dm ? 'Ø วงกลมจริง' : 'R วงกลมจริง'} <input id="dtER" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.r || '')}"> mm</label><label><input type="checkbox" id="dtEP" ${E.part ? 'checked' : ''}> เฉพาะบางส่วน</label>${E.part ? `<label>มุมเริ่ม <input id="dtET0" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.t0 || '')}">°</label><label>มุมจบ <input id="dtET1" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.t1 || '')}">°</label>` : ''}`;
    else h += `<label>ครึ่งแกนยาว a <input id="dtERx" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.rx || '')}"></label><label>ครึ่งแกนสั้น b <input id="dtERy" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.ry || '')}"></label><label>มุมแกนยาว <input id="dtERot" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(E.rot || '0')}">°</label>`;
    h += `${G.why ? '' : `<span>แกนยาว ${fmt(Math.round(G.rx * 200) / 100)} · แกนสั้น ${fmt(Math.round(G.ry * 200) / 100)} mm</span>`}<button class="b go" data-act="ellok">เขียนวงรี ✓</button><span class="hint">${E.mode === 'iso' ? 'วงกลมบนผิวของภาพไอโซเมตริกจะเป็นวงรี: แกนยาว = 1.22 × Ø แกนสั้น = 0.71 × Ø · ระนาบบนแกนยาวเป็นแนวนอน · เขียนด้วยมือใช้วิธี 4 จุดศูนย์กลาง (Four-centre method)' : 'มุมวัดทวนเข็มนาฬิกาจากแนวขวา'} · พิมพ์สูตรได้ เช่น 40/2</span>`;
  } else if (t === 'fil') { const F = U.fil;
    h = `<span class="lab">${F.mode === 'f' ? 'FILLET มุมมน' : 'CHAMFER ตัดมุม'}</span><span class="seg"><button class="b" data-fm="f" aria-pressed="${F.mode === 'f'}">Fillet</button><button class="b" data-fm="c" aria-pressed="${F.mode === 'c'}">Chamfer</button></span>${F.mode === 'f' ? `<label>รัศมี R <input id="dtFR" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(F.r)}"> mm</label>` : `<label>ระยะ 1 <input id="dtFD1" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(F.d1)}"></label><label>ระยะ 2 <input id="dtFD2" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(F.d2)}"> mm</label>`}<span class="hint" style="flex-basis:auto">${F.l1 ? '② แตะเส้นที่สอง (ฝั่งที่จะเก็บไว้)' : '① แตะเส้นแรก ตรงฝั่งที่จะเก็บไว้'}</span>${F.l1 ? '<button class="b" data-act="filcancel">ยกเลิก</button>' : ''}<span class="hint">ระบบตัดหรือยืดเส้นทั้งสองให้ชนส่วนโค้ง/เส้นตัดมุม แล้วตรวจกับแบบทันที · R = 0 คือต่อมุมให้ชนกันพอดี · ใช้ชนิดเส้นและดินสอของเส้นแรก</span>`;
  } else if (t === 'line') { const L = U.ln; const ha = lnHoverAng();
    h = `<span class="lab">คำสั่งเส้น (LINE)</span>${L.p ? `<span>จาก ${ptxt(L.p)}</span><label>ความยาว / @dx,dy / @L&lt;มุม <input id="dtLN" type="text" inputmode="text" autocomplete="off" spellcheck="false" style="width:9em" value="${esc(U.lnIn || '')}" placeholder="เช่น 40 หรือ 60/2"></label><button class="b go" data-act="lnok">↵ Enter</button><span class="seg">${(S.kind === 'iso' ? [0, 90, 180, 270, 30, 150, 210, 330] : [0, 90, 180, 270, 45, 135, 30, 60, 120, 150]).map(a => `<button class="b" data-lna="${a}" aria-pressed="${!U.lnMouse && L.ang === a}">${dirArrow(a)}</button>`).join('')}</span><span class="hint" style="flex-basis:auto">ทิศ: ${fmt(U.lnMouse ? ha : L.ang)}° ${U.lnMouse ? '(ตามเมาส์)' : ''}</span><button class="b" data-act="lnundo">↶ Undo (U)</button>${L.segs.length >= 2 ? '<button class="b" data-act="lnclose">⟲ Close (C)</button>' : ''}<button class="b" data-act="lnend">จบ</button>` : '<span class="hint" style="flex-basis:auto">👉 แตะจุดที่ 1 (ดูดเข้าจุด S ปลายเส้น จุดตัด หรือเครื่องหมาย)</span>'}<label><input type="checkbox" id="dtLO" ${angList() ? 'checked' : ''}> ล็อกมุม ${aid().ortho ? 'ORTHO' : 'POLAR ' + fmt(aid().pinc) + '°'}</label><span class="hint">ชี้เมาส์หรือกดลูกศรเพื่อเลือกทิศ แล้วพิมพ์ความยาวกด Enter เส้นต่อจากปลายเดิมไปเรื่อย ๆ · @30,20 = ไปขวา 30 ขึ้น 20 · @40&lt;30 = ยาว 40 มุม 30° · C = ปิดรูป · U = ย้อน · Enter ว่าง = จบ · ระบบเลือกไม้ที/ฉาก/ขอบตรงตามมุมให้ และลากในทิศที่ถูกวิธี</span>`;
  } else if (t === 'match') { const o = U.mSrc && [...S.lines, ...S.arcs, ...(S.ells || [])].find(x => x.id === U.mSrc && !x.del);
    h = `<span class="lab">🖌 แปรงสี (Match properties)</span><span class="hint" style="flex-basis:auto">${o ? `ต้นแบบ: ${LT[o.t].th} · ดินสอ ${o.pen || '-'} · เลเยอร์ ${esc(layOf(o).name.split(' (')[0])} 👉 แตะเส้นอื่นทีละเส้นเพื่อเปลี่ยนให้เหมือนต้นแบบ` : '① แตะเส้นต้นแบบ (เส้น ส่วนโค้ง หรือวงรี)'}</span>${o ? '<button class="b" data-act="mreset">เลือกต้นแบบใหม่</button>' : ''}<span class="hint">คัดลอกชนิดเส้น น้ำหนักดินสอ และเลเยอร์ เส้นที่เปลี่ยนแล้วระบบตรวจกับแบบใหม่ทันที</span>`;
  } else if (t === 'ldr') { const L = U.ldr || (U.ldr = {});
    h = `<span class="lab">เส้นชี้ (Leader)</span><span class="hint" style="flex-basis:auto">${!L.p ? '① แตะจุดที่หัวลูกศรชี้ (บนเส้นของชิ้นงาน)' : !L.q ? '② แตะตำแหน่งข้อความ (นอกภาพ เส้นชี้เอียง ไม่ขนานเส้นอื่น)' : '③ พิมพ์ข้อความ'}</span>${L.q ? `<label>ข้อความ <input id="dtLT" type="text" style="width:10em" value="${esc(U.ldrT || '')}" placeholder="เช่น 2× 5×45° หรือ 4×Ø8"></label><span class="seg">${['Ø', '×', '°', '2× ', 'R', '⌴', '⌵'].map(x => `<button class="b" data-lins="${x}">${x.trim()}</button>`).join('')}</span><button class="b go" data-act="ldrok">ใส่เส้นชี้ ✓</button>` : ''}${L.p ? '<button class="b" data-act="ldrcancel">ยกเลิก</button>' : ''}<label><input type="checkbox" id="dtLD" ${U.ldrDot ? 'checked' : ''}> ปลายเป็นจุด (ชี้ในพื้นผิว)</label><span class="hint">ใช้บอกลบมุม (เช่น 5×45°) จำนวนรู (4×Ø8) และหมายเหตุ · ดินสอ 2H · ตัวอักษรสูง 3.5 mm</span>`;
  } else if (t === 'proj') { h = `<span class="lab">เส้นฉาย (Projection lines)</span><span class="hint" style="flex-basis:auto">👉 แตะจุดบนภาพใดก็ได้ ระบบลากเส้นฉายแนวนอน/แนวตั้งข้ามภาพ และส่งต่อระหว่างภาพบน-ภาพซ้ายผ่านเส้น 45° ให้ (ไม่คิดคะแนน ไม่พิมพ์)</span>${(S.guides || []).length ? `<button class="b" data-act="gundo">↶ เอาเส้นล่าสุดออก</button><button class="b" data-act="gclear">🧹 ล้างเส้นฉาย (${S.guides.length})</button>` : ''}<label><input type="checkbox" id="dtGH" ${U.guidesOff ? '' : 'checked'}> แสดงเส้นฉาย</label>`;
  } else if (t === 'scale') {
    const dirs = scaleDirs();
    h = `<span class="lab">บรรทัดสเกล (Scale)</span><label>สเกล <select id="dtScale">${['1:1', '1:2', '2:1', '1:5'].map(x => `<option ${S.scale === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${U.scaleRef ? `<span>จาก ${ptxt(U.scaleRef)}</span>` : '<span class="hint" style="flex-basis:auto">แตะจุดอ้างอิงที่จะเริ่มวัด</span>'}<span class="seg">${dirs.map((d, i) => `<button class="b" data-sdir="${i}" aria-pressed="${U.scaleDir === i}">${d.l}</button>`).join('')}</span><label>ระยะ <input id="dtSD" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" step="0.5" min="0" value="${esc(U.scaleD || '')}"> mm</label><button class="b go" data-act="mark">ทำเครื่องหมาย ✓</button><span class="hint">ทำเครื่องหมายจุดด้วยดินสอเบา ๆ ตามระยะที่วัด แล้วใช้จุดนั้นเป็นจุดเริ่มหรือจุดปลายของเส้น</span>`;
  } else if (t === 'prot') {
    h = `<span class="lab">โปรแทรกเตอร์ (Protractor)</span>${U.protRef ? `<span>จุดยอดมุม ${ptxt(U.protRef)}</span>` : '<span class="hint" style="flex-basis:auto">แตะจุดยอดมุม</span>'}<label>มุม <input id="dtPA" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.protA || '')}">°</label><label>ระยะ <input id="dtPD" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.protD || '')}"> mm</label><button class="b go" data-act="pmark">ทำเครื่องหมาย ✓</button><span class="hint">ใช้กับมุมที่ฉากทำไม่ได้เท่านั้น แล้วใช้ "ขอบตรงต่อจุด" ลากเส้นผ่านจุด</span>`;
  } else if (t === 'conn') h = `<span class="lab">ขอบตรงต่อจุด (Straightedge)</span><span class="hint" style="flex-basis:auto">${U.connA ? 'แตะจุดที่สอง' : 'แตะจุดแรก (จุดล่าง)'}</span>${U.connA ? '<button class="b" data-act="cancel">ยกเลิก</button>' : ''}<span class="hint">ใช้ลากเส้นเอียงที่ไม่ใช่มุมของฉาก ผ่านจุดสองจุดที่วัดไว้แล้ว</span>`;
  else if (t === 'erase') h = `<span class="lab">ยางลบ (Eraser)</span><span class="seg">${[['all', 'ลบทั้งเส้น'], ['trim', '✂ ตัดเส้นเกิน (Trim)']].map(([k, l]) => `<button class="b" data-em="${k}" aria-pressed="${(U.eraseMode || 'all') === k}">${l}</button>`).join('')}</span>${U.eraseMode === 'trim' ? '<span class="hint" style="flex-basis:auto">✂ แตะช่วงที่เกิน (เส้นตรง วงกลม ส่วนโค้ง วงรี) ระบบลบเฉพาะช่วงระหว่างจุดตัด · <b>Power Trim:</b> กดลากเส้นผ่านหลายช่วงเพื่อตัดทีเดียว</span>' : ''}<label><input type="checkbox" id="dtShield" ${S.shield ? 'checked' : ''}> วางแผ่นกันลบ (Erasing shield)</label><span class="hint">แตะเส้น เครื่องหมาย หรือขนาดที่ต้องการลบ · เส้นสีแดงมี ⚠ คือเส้นที่ผิดและต้องลบ</span>`;
  else if (t === 'dim') {
    const k = U.dimKind; const need = k === 'H' || k === 'V' ? 2 : 1;
    const dm = U.dimMode || 'par';
    h = `<span class="lab">บอกขนาด</span><span class="seg">${(S.kind === 'iso' ? [['A', 'แตะ 2 จุด (อัตโนมัติ)']] : [['A', 'แตะ 2 จุด (อัตโนมัติ)'], ['H', 'แนวนอน ↔'], ['V', 'แนวตั้ง ↕'], ['D', 'Ø/R วงกลม·โค้ง'], ['G', '∠ มุม'], ['LA', '⌒ ความยาวโค้ง']]).map(([x, l]) => `<button class="b" data-dk="${x}" aria-pressed="${k === x}">${l}</button>`).join('')}</span>`;
    if (k === 'G') { const G = U.dimG || (U.dimG = { l: [] }); const gg = angGeom();
      h += `<span class="hint" style="flex-basis:auto">${G.l.length < 2 ? (G.l.length ? '② แตะเส้นที่ 2 ใกล้มุม (ฝั่งที่จะวัด)' : '① แตะเส้นที่ 1 ใกล้มุม (ฝั่งที่จะวัด)') : `มุมระหว่างเส้น ${gg ? fmt(Math.round(gg.val * 10) / 10) + '°' : '-'}`}</span>${G.l.length === 2 ? `<label>รัศมีเส้นบอกมุม <input id="dtGR" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimGR || '12')}"> mm</label><label>ค่ามุม <input id="dtDV" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimVal || '')}">°</label><button class="b go" data-act="dimok">ใส่มุม ✓</button>` : ''}<button class="b" data-act="cancel">ยกเลิก</button><span class="hint">ISO 129-1: เส้นบอกมุมเป็นส่วนโค้งที่มีจุดศูนย์กลางที่จุดยอดมุม หัวลูกศรสองข้าง ตัวเลขมีหน่วยองศา (°)</span>`; }
    else if (k === 'LA') { h += `<span class="hint" style="flex-basis:auto">${U.dimArc ? `ส่วนโค้ง R${fmt(U.dimArc.r)} ยาวจริง ${fmt(Math.round(U.dimArc.r * (U.dimArc.a1 - U.dimArc.a0) * D2R * 100) / 100)} mm` : 'แตะที่ส่วนโค้ง'}</span>${U.dimArc ? `<label>ห่าง <input id="dtDO" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimOff || '8')}"> mm</label><label>ความยาวโค้ง <input id="dtDV" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimVal || '')}"></label><button class="b go" data-act="dimok">ใส่ขนาด ✓</button>` : ''}<button class="b" data-act="cancel">ยกเลิก</button><span class="hint">สัญลักษณ์ ⌒ อยู่หน้าตัวเลข (ISO 129-1) ส่วนนี้ไม่คิดคะแนน ใช้ฝึก</span>`; }
    else if (k === 'A') {
      if (U.dimPts.length < 2) h += `<span class="hint" style="flex-basis:auto">${U.dimPts.length ? '② แตะจุดที่ 2 (ปลายอีกข้างของขอบที่จะบอกขนาด)' : '① แตะจุดที่ 1 (มุมหรือจุดตัด)'}${S.kind === 'iso' ? ' · ภาพ 3 มิติ: ขอบต้องขนานแกน 30° หรือแนวตั้ง' : ''}</span>`;
      else { const A = U.dimAuto || {}; if (S.kind !== 'iso') h += `<span class="seg">${[['H', '↔'], ['V', '↕'], ['AL', '↗ ตามแนวเส้น']].map(([x, l]) => `<button class="b" data-dax="${x}" aria-pressed="${A.kind === x}">${l}</button>`).join('')}</span>`;
        h += `<button class="b" data-act="flip">สลับด้าน ⇄</button><label>ห่างขอบ <input id="dtDO" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimOff || '10')}"> mm</label>${easy() ? `<span class="hint" style="flex-basis:auto">วัดบนกระดาษได้ ${fmt(Math.round((A.kind === 'H' ? Math.abs(U.dimPts[1][0] - U.dimPts[0][0]) : A.kind === 'V' ? Math.abs(U.dimPts[1][1] - U.dimPts[0][1]) : dist(U.dimPts[0], U.dimPts[1])) * 10) / 10)} mm · ตรวจกับแบบแล้วพิมพ์</span>` : ''}<label>ตัวเลขขนาด <input id="dtDV" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimVal || '')}"></label><button class="b go" data-act="dimok">ใส่ขนาด ✓</button>`; }
      h += `<button class="b" data-act="cancel">ยกเลิก</button><button class="b" data-act="dimhelp">❓ วิธีบอกขนาด</button>`;
    } else {
    if (k !== 'D') h += `<span class="seg">${[['par', 'แบบขนาน (Parallel)'], ['chain', 'แบบต่อเนื่อง (Chain)'], ['one', 'ทีละค่า']].map(([x, l]) => `<button class="b" data-dm="${x}" aria-pressed="${dm === x}">${l}</button>`).join('')}</span><span class="seg">${(k === 'H' ? [[1, 'ด้านบน'], [-1, 'ด้านล่าง']] : [[-1, 'ด้านซ้าย'], [1, 'ด้านขวา']]).map(([s, l]) => `<button class="b" data-ds="${s}" aria-pressed="${U.dimSide === s}">${l}</button>`).join('')}</span>`;
    if (k === 'D') h += `<span class="seg">${[['auto', 'อัตโนมัติ'], ['D', 'Ø เส้นผ่านศูนย์กลาง'], ['R', 'R รัศมี']].map(([x, l]) => `<button class="b" data-drd="${x}" aria-pressed="${(U.dimRD || 'auto') === x}">${l}</button>`).join('')}</span><span class="hint" style="flex-basis:auto">ทิศเส้นชี้:</span><span class="seg">${[45, 135, 225, 315, 30, 60].map(a => `<button class="b" data-dla="${a}" aria-pressed="${(U.dimLA || 45) === a}">${a}°</button>`).join('')}</span>`;
    const ready = k === 'D' ? !!U.dimArc : U.dimPts.length === 2;
    if (!ready) h += `<span class="hint" style="flex-basis:auto">${k === 'D' ? 'แตะที่เส้นรอบวงกลมหรือส่วนโค้ง' : dm === 'one' ? `แตะจุดที่ ${U.dimPts.length + 1} จาก 2 (มุมหรือจุดตัดของเส้น)` : !U.dimBase ? (dm === 'par' ? '① แตะจุดอ้างอิง (Datum) เช่น มุมล่างซ้ายของภาพ' : '① แตะจุดเริ่มของโซ่ขนาด') : (dm === 'par' ? '② แตะจุดที่จะวัดจากจุดอ้างอิง (เส้นบอกขนาดจะเรียงขนานห่างกัน 7 mm ให้เอง)' : '② แตะจุดถัดไปของโซ่ขนาด')}</span>${U.dimBase && dm !== 'one' ? '<button class="b" data-act="newbase">เปลี่ยนจุดอ้างอิง</button>' : ''}`;
    else {
      if (k !== 'D') h += `<label>ห่างขอบภาพ <input id="dtDO" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimOff || '10')}"> mm</label>`;
      h += `<label>ตัวเลขขนาด <input id="dtDV" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1" value="${esc(U.dimVal || '')}"></label><button class="b go" data-act="dimok">ใส่ขนาด ✓</button>`;
    }
    h += `<button class="b" data-act="cancel">ยกเลิก</button><button class="b" data-act="dimhelp">❓ วิธีบอกขนาด</button>`; }
    h += `<span class="hint">ดินสอ 2H · เส้นบอกขนาดแรกห่างขอบรูป 10 mm เส้นถัดไปห่าง 7 mm · ตัวเลขคือขนาดจริงของชิ้นงาน (mm)</span>`;
  }
  if (t === 'tsq' && S.tsq.att && !U.start) h += `<span class="seg"><button class="b" data-act="tsqfree" aria-pressed="${!!S.tsq.free}">${S.tsq.free ? '🔓 จับไม้ทีอิสระ' : '🔒 ไม้ทีดูดเข้าจุด'}</button>${S.tsq.dx ? '<button class="b" data-act="tsqhome">⇤ แนบหัวไม้ทีกับขอบโต๊ะ</button>' : ''}</span>`;
  if (!S.finished && !U.moveS && !U.start) h += startBtns();
  c.innerHTML = h;
  if (keepId) { const el = c.querySelector('#' + keepId); if (el) { el.focus(); try { if (selS != null) el.setSelectionRange(selS, selS); } catch (e) { } } }
}
function ctxEvents() {
  const c = ROOT.querySelector('.dt-ctx');
  c.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !S) return;
    if (b.dataset.cco != null) { ccInput(b.dataset.cco); return; } if (b.dataset.act === 'ccok') { const i = c.querySelector('#dtCC'); ccInput(i ? i.value : ''); return; }
    if (b.dataset.ccgo) { ccStart(b.dataset.ccgo); return; } if (b.dataset.sslt) { const L = ssObjs(); const lt = b.dataset.sslt; batch(() => L.forEach(o => { if (o.txt == null && o.t !== lt) changeType(o, lt); })); U.ss = []; U.sel = null; renderAll(); return; }
    if (b.dataset.act === 'ssdel') { eraseSS(); return; } if (b.dataset.act === 'ssnone') { U.ss = []; U.sel = null; renderAll(); return; }
    if (b.dataset.att) { const a = b.dataset.att;
      if (a === 'T') { warn('tool', 'ไม่วางไม้ทีชิดขอบบน', 'ไม้ทีใช้ลากเส้นนอนโดยให้หัวไม้ทีชิดขอบซ้ายของโต๊ะ (ผู้ถนัดขวา) ถ้าต้องการเส้นตั้งให้วางฉากบนไม้ที ไม่ใช่หมุนไม้ทีไปชิดขอบบน'); return; }
      if (a !== (S.hand === 'R' ? 'L' : 'R')) warn('tool', 'วางหัวไม้ทีผิดด้าน', S.hand === 'R' ? 'ผู้ถนัดขวาวางหัวไม้ทีชิดขอบซ้ายของโต๊ะ มือซ้ายกดหัวไม้ทีให้แนบขอบ มือขวาลากดินสอ (ถ้าถนัดซ้าย เปลี่ยนที่การตั้งค่าเริ่มงาน)' : 'ผู้ถนัดซ้ายวางหัวไม้ทีชิดขอบขวาของโต๊ะ');
      S.tsq.att = a; if (!S.once.tsqY) { S.tsq.y = TK.starts[0].p[1] - 8; S.once.tsqY = 1; } save(); renderAll(); return; }
    if (b.dataset.act === 'detach') { S.tsq.att = null; if (S.tool !== 'tsq') S.tool = 'tsq'; save(); renderAll(); return; }
    if (b.dataset.selop) { U.selOp = U.selOp === b.dataset.selop ? null : b.dataset.selop; renderCtx(); setTimeout(() => { const i = ROOT.querySelector(U.selOp === 'off' ? '#dtOD' : '#dtED'); if (i) i.focus(); }, 30); return; }
    if (b.dataset.os) { const o = selObj(); if (o) doOffset(o, +b.dataset.os); return; }
    if (b.dataset.rw) { U.rotW = b.dataset.rw; if (U.rotW === 'pick') { U.rotC = null; info('แตะจุดหมุนบนกระดาษ', 'เช่น มุมของรูป จุดตัด หรือจุด S (ดูดเข้าหาจุดใกล้เคียง)'); } renderCtx(); renderOver(); return; }
    if (b.dataset.ra) { U.rotA = b.dataset.ra; renderCtx(); renderOver(); return; }
    if (b.dataset.rs) { U.rotScope = b.dataset.rs; renderCtx(); renderOver(); return; }
    if (b.dataset.ee) { U.extE = b.dataset.ee; renderCtx(); renderOver(); return; }
    if (b.dataset.vlab) { autoLabel(b.dataset.vlab, b.dataset.lang); return; }
    if (b.dataset.hp) { U.hat.pat = b.dataset.hp; renderCtx(); return; }
    if (b.dataset.lins) { U.ldrT = (U.ldrT || '') + b.dataset.lins; renderCtx(); setTimeout(() => { const i = ROOT.querySelector('#dtLT'); if (i) { i.focus(); i.selectionStart = i.selectionEnd = i.value.length; } }, 20); return; }
    if (b.dataset.cm) { U.comp.mode = b.dataset.cm; U.comp.pts = []; if (b.dataset.cm === 'cd' || b.dataset.cm === 'cr') { } renderAll(); return; }
    if (b.dataset.elm) { U.ell.mode = b.dataset.elm; renderCtx(); renderOver(); return; }
    if (b.dataset.epl) { U.ell.plane = b.dataset.epl; renderCtx(); renderOver(); return; }
    if (b.dataset.edm) { U.ell.dm = b.dataset.edm === '1'; renderCtx(); renderOver(); return; }
    if (b.dataset.fm) { U.fil.mode = b.dataset.fm; U.fil.l1 = null; renderCtx(); return; }
    if (b.dataset.lna) { U.ln.ang = +b.dataset.lna; U.lnMouse = false; renderCtx(); renderOver(); focusLn(); return; }
    if (b.dataset.skeep) { U.selKeep = b.dataset.skeep; renderCtx(); return; }
    if (b.dataset.spl) { U.selPl = b.dataset.spl; renderCtx(); return; }
    if (b.dataset.lib) { const d = num(U.lib && U.lib.d) || 10; U.lib = libDefaults(b.dataset.lib, d, U.lib); renderCtx(); renderOver(); return; }
    if (b.dataset.lan != null) { U.lib.ang = +b.dataset.lan; renderCtx(); renderOver(); return; }
    if (b.dataset.tb) { const nm = b.dataset.tb; if (nm === 'date') { const d = new Date(); putText(TB_CELLS.date, `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear() + 543}`, 3.5); } else { U.txtPos = TB_CELLS.name.slice(); U.txtVal = U.txtVal || LS.get('dt-name', ''); renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtTX'); if (i) { i.focus(); i.select(); } }, 30); info('พิมพ์ชื่อผู้เขียน', 'ชื่อจะอยู่บนกระดาษในเครื่องนี้เท่านั้น ไม่ได้ส่งไปที่ใด'); } return; }
    if (b.dataset.tal) { U.txtAl = b.dataset.tal; renderCtx(); renderOver(); return; }
    if (b.dataset.chlt) { const o = selObj(); if (o) changeType(o, b.dataset.chlt); return; }
    if (b.dataset.em) { U.eraseMode = b.dataset.em; if (U.eraseMode === 'trim') S.shield = true; renderCtx(); return; }
    if (b.dataset.ep) { U.edgePref = b.dataset.ep; renderCtx(); return; }
    if (b.dataset.or != null) { if (S.tool === 'sq45') S.sq.o45 = +b.dataset.or; else S.sq.o30 = +b.dataset.or; U.start = null; save(); renderAll(); return; }
    if (b.dataset.dir) { U.dir = +b.dataset.dir; renderCtx(); renderOver(); return; }
    if (b.dataset.sdir != null) { U.scaleDir = +b.dataset.sdir; renderCtx(); renderTools(); return; }
    if (b.dataset.drd) { U.dimRD = b.dataset.drd; renderCtx(); return; } if (b.dataset.dla) { U.dimLA = +b.dataset.dla; renderCtx(); renderOver(); return; }
    if (b.dataset.dk) { U.dimG = { l: [] }; U.dimKind = b.dataset.dk; U.dimBase = null; U.dimAuto = null; U.dimFlip = null; U.dimAx = null; U.dimPts = []; U.chainOff = null; U.dimArc = null; U.dimSide = b.dataset.dk === 'V' ? -1 : 1; renderCtx(); renderOver(); return; }
    if (b.dataset.ds) { U.dimSide = +b.dataset.ds; U.chainOff = null; if (U.dimPts.length === 2) U.dimOff = String(autoOff()); renderCtx(); return; }
    if (b.dataset.dax) { U.dimAx = b.dataset.dax; U.dimFlip = null; planAuto(); renderCtx(); renderOver(); return; }
    if (b.dataset.dm) { U.dimMode = b.dataset.dm; U.dimBase = null; U.dimPts = []; U.chainOff = null; renderCtx(); renderOver(); return; }
    if (b.dataset.nudge) { const [dx, dy] = b.dataset.nudge.split(',').map(Number); moveOrigin([dx, dy], true); return; }
    const act = b.dataset.act;
    if (act === 'auto') autoSetup();
    else if (act === 'moveS') { U.moveS = true; renderAll(); }
    else if (act === 'moveSdone') { U.moveS = false; renderAll(); }
    else if (act === 'centre') { centreOrigin(); renderCtx(); }
    else if (act === 'draw') drawAlongEdge();
    else if (act === 'flip') { if (!U.dimAuto) return; U.dimFlip = (U.dimAuto.i + 1) % U.dimAuto.n; planAuto(); renderCtx(); renderOver(); }
    else if (act === 'dimhelp') info(S.kind === 'iso' ? 'บอกขนาดภาพไอโซเมตริก' : 'บอกขนาดภาพฉาย', S.kind === 'iso' ? 'แตะปลายสองข้างของขอบที่ขนานแกน ระบบวางเส้นบอกขนาดขนานขอบนั้น และเส้นช่วยขนานแกนอีกแกน ถ้าด้านที่วางไม่สวย กด "สลับด้าน"' : 'แตะ 2 จุด ระบบเลือกแนวนอน/แนวตั้งและด้านที่อยู่นอกรูปให้ (เปลี่ยนได้ด้วยปุ่ม ↔ ↕) แล้วพิมพ์ตัวเลขขนาดจริง', S.kind === 'iso' ? 'iso' : 'ortho');
    else if (act === 'pick') { U.start = null; U.pickStart = true; renderAll(); }
    else if (act === 'txtok') { if (U.txtPos) { if (dist(U.txtPos, TB_CELLS.name) < .01 && U.txtVal) LS.set('dt-name', U.txtVal); putText(U.txtPos, U.txtVal, dist(U.txtPos, TB_CELLS.name) < .01 ? 3.5 : num(U.txtH || '3.5'), U.txtAl || 'l'); } }
    else if (act === 'tbedit') openTB();
    else if (act === 'pledit') openPL();
    else if (act === 'libok') placeLib();
    else if (act === 'libcancel') { U.libP = null; renderAll(); }
    else if (act === 'libundo') undoLib();
    else if (act === 'libstd') { U.lib = libDefaults(U.lib.type, num(U.lib.d) || 10, U.lib); renderCtx(); renderOver(); }
    else if (act === 'balcancel') { U.balP = null; renderAll(); }
    else if (act === 'txtsave') { const x = txtObj(); if (x) { const v = String(U.txtVal || '').trim(); if (!v) { info('ข้อความว่าง', 'พิมพ์ข้อความ หรือกด "ลบ"'); return; } x.txt = v.slice(0, 80); x.h = num(U.txtH || x.h); x.al = U.txtAl || x.al; if (inCell(textBox(x), CELL.name)) LS.set('dt-name', x.txt); bump(); good('แก้ไขข้อความแล้ว ✓', ''); } }
    else if (act === 'txtdel') { const x = txtObj(); if (x) { x.del = true; U.txtSel = null; bump(); } }
    else if (act === 'txtdone') { U.txtSel = null; renderAll(); }
    else if (act === 'txtcancel') { U.txtPos = null; renderAll(); }
    else if (act === 'extok') { const o = selObj(); if (o) doExtend(o); }
    else if (act === 'rotok') { const o = selObj(); if (o) doRotate(o); }
    else if (act === 'extto') { U.selOp = U.selOp === 'extTo' ? 'ext' : 'extTo'; renderCtx(); }
    else if (act === 'seldel') { const o = selObj(); if (o) { o.del = true; U.sel = null; bump(); renderAll(); } }
    else if (act === 'selnone') { U.sel = null; renderAll(); }
    else if (act === 'pickoff') { U.pickStart = false; renderAll(); }
    else if (act === 'pickref') { U.start = null; U.pickStart = 'ref'; U.pickRefP = U.pickRefP || U.lastEnd || TK.starts[0].p; renderAll(); }
    else if (act === 'offok') { const R = U.pickRefP; const dx = num(U.offX) || 0, dy = num(U.offY) || 0; if (!R) return; if (!dx && !dy) { pickAt(R); return; } const P = [Math.round((R[0] + dx) * 1000) / 1000, Math.round((R[1] + dy) * 1000) / 1000]; const W = CFG.paper.w, H = CFG.paper.h; if (P[0] < 0 || P[0] > W || P[1] < 0 || P[1] > H) { info('จุดนี้อยู่นอกกระดาษ', 'ตรวจระยะ X/Y และเครื่องหมาย + − อีกครั้ง'); return; } addMark(P, 'scale'); U.offX = ''; U.offY = ''; pickAt(P); }
    else if (act === 'cont') { if (U.lastEnd) { U.start = null; pickAt(U.lastEnd); } }
    else if (act === 'restart') { U.start = null; U.moved = null; info('แตะจุดเริ่มใหม่', 'แตะปลายเส้นด้านที่จะเริ่มลาก (ซ้ายสำหรับเส้นนอน ล่างสำหรับเส้นตั้ง/เส้นเอียง)'); renderAll(); }
    else if (act === 'showback') { U.showBack = true; renderCtx(); }
    else if (act === 'newbase') { U.dimBase = null; U.dimPts = []; U.chainOff = null; renderCtx(); renderOver(); }
    else if (act === 'cancel') { U.dimG = { l: [] }; U.dimBase = null; U.start = null; U.connA = null; U.dimPts = []; U.dimArc = null; renderAll(); }
    else if (act === 'mreset') { U.mSrc = null; renderAll(); } else if (act === 'ldrok') doLeader(); else if (act === 'ldrcancel') { U.ldr = { p: null, q: null }; renderAll(); } else if (act === 'gundo') { S.guides.pop(); save(); renderAll(); } else if (act === 'gclear') { S.guides = []; save(); renderAll(); }
    else if (act === 'tsqfree') { S.tsq.free = !S.tsq.free; save(); info(S.tsq.free ? 'ไม้ทีจับอิสระ' : 'ไม้ทีดูดเข้าจุด', S.tsq.free ? 'ลากขึ้น-ลงได้ละเอียดทุกตำแหน่ง และเลื่อนซ้าย-ขวาได้ ระบบดูดเข้าจุดเฉพาะเมื่ออยู่ใกล้มาก ๆ' : 'ลากแล้วขอบไม้ทีดูดเข้าจุดที่ใกล้ที่สุด'); renderAll(); }
    else if (act === 'tsqhome') { S.tsq.dx = 0; save(); renderAll(); }
    else if (act === 'ellok') doEll(); else if (act === 'filcancel') { U.fil.l1 = null; renderAll(); } else if (act === 'lnok') lnEnter(U.lnIn); else if (act === 'lnundo') lnUndo(); else if (act === 'lnclose') lnClose(); else if (act === 'lnend') lnEnd(); else if (act === 'seledit') { const o = selObj(); if (o) editSel(o); } else if (act === 'arc') doArc(); else if (act === 'cmreset') { U.comp.pts = []; renderAll(); }
    else if (act === 'mark') doScaleMark();
    else if (act === 'pmark') doProtMark();
    else if (act === 'dimok') doDim();
  });
  c.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'dtTX') { e.preventDefault(); if (txtObj()) { ROOT.querySelector('[data-act=txtsave]').click(); return; } if (U.txtPos) putText(U.txtPos, U.txtVal, num(U.txtH || '3.5'), U.txtAl || 'l'); } });
  c.addEventListener('input', e => {
    const id = e.target.id, v = e.target.value;
    if (e.target.dataset.ccv && U.cc) { const k = e.target.dataset.ccv; if (k === 'n') { const n = Math.round(num(v)); if (n >= 3 && n <= 64) U.cc.o.n = n; } else U.cc.o[k] = v; renderOver(); return; } if (id === 'dtCC') { U.ccIn = v; renderOver(); return; }
    if (id === 'dtLen') U.len = v; else if (id === 'dtBack') U.back = v;
    else if (id === 'dtER') { U.ell.r = v; renderOver(); } else if (id === 'dtET0') { U.ell.t0 = v; renderOver(); } else if (id === 'dtET1') { U.ell.t1 = v; renderOver(); } else if (id === 'dtERx') { U.ell.rx = v; renderOver(); } else if (id === 'dtERy') { U.ell.ry = v; renderOver(); } else if (id === 'dtERot') { U.ell.rot = v; renderOver(); }
    else if (id === 'dtGR') U.dimGR = v; else if (id === 'dtLT') U.ldrT = v; else if (id === 'dtFR') U.fil.r = v; else if (id === 'dtFD1') U.fil.d1 = v; else if (id === 'dtFD2') U.fil.d2 = v; else if (id === 'dtLN') U.lnIn = v;
    else if (id === 'dtSL') U.selL = v; else if (id === 'dtSR') U.selR = v; else if (id === 'dtSD2') U.selD = v; else if (id === 'dtSA0') U.selA0 = v; else if (id === 'dtSA1') U.selA1 = v; else if (id === 'dtSRx') U.selRx = v; else if (id === 'dtSRy') U.selRy = v; else if (id === 'dtSRot') U.selRot = v;
    else if (id === 'dtR') { U.comp.r = v; renderTools(); } else if (id === 'dtD') { U.comp.d = v; renderTools(); } else if (id === 'dtA0') U.comp.a0 = v; else if (id === 'dtA1') U.comp.a1 = v;
    else if (id === 'dtSD') U.scaleD = v; else if (id === 'dtPA') U.protA = v; else if (id === 'dtPD') U.protD = v;
    else if (id === 'dtTX') U.txtVal = v; else if (id === 'dtTH') U.txtH = v;
    else if (id === 'dtOD') U.offD = v; else if (id === 'dtED') U.extD = v; else if (id === 'dtRA') U.rotA = v;
    else if (id === 'dtOX') U.offX = v; else if (id === 'dtOY') U.offY = v;
    else if (id === 'dtDO') U.dimOff = v; else if (id === 'dtDV') U.dimVal = v;
    else if (id === 'dtBN') U.balN = v; else if (e.target.dataset.lf) U.lib[e.target.dataset.lf] = v;
    renderOver(); renderTools();
  });
  c.addEventListener('change', e => {
    const id = e.target.id;
    if (id === 'dtLD') { U.ldrDot = e.target.checked; return; } if (id === 'dtGH') { U.guidesOff = !e.target.checked; renderOver(); return; }
    if (id === 'dtEP') { U.ell.part = e.target.checked; renderCtx(); renderOver(); return; }
    if (id === 'dtLO') { const A = aid(); if (e.target.checked) { if (!A.ortho) A.polar = 1; } else { A.ortho = 0; A.polar = 0; } saveAid(); renderAidBar(); renderCtx(); renderOver(); return; }
    if (id === 'dtFull') { U.comp.full = e.target.checked; renderCtx(); renderTools(); }
    else if (id === 'dtShield') { S.shield = e.target.checked; save(); renderToolbar(); }
    else if (id === 'dtRC') { U.rotCopy = e.target.checked; }
    else if (id === 'dtHAuto') { U.hatAuto = e.target.checked; renderCtx(); }
    else if (id === 'dtHA') { U.hat.ang = +e.target.value; } else if (id === 'dtHS') { U.hat.sp = +e.target.value; }
    else if (id === 'dtBD') { U.balD = e.target.value; } else if (id === 'dtLC') { U.lib.cen = e.target.checked; renderOver(); }
    else if (id === 'dtScale') { S.scale = e.target.value; if (S.scale !== '1:1') warn('tool', 'เลือกสเกลไม่ตรงกับใบงาน', `ใบงานกำหนดมาตราส่วน 1:1 แต่เลือกสเกล ${S.scale} ระยะที่วัดจะผิดทั้งหมด ให้เลือกสเกลให้ตรงกับมาตราส่วนที่กำหนดเสมอ`); save(); renderTools(); }
  });
  c.addEventListener('keydown', e => { if (e.key === 'Escape' && U.cc) { ccCancel(); return; } if (e.key === 'Escape' && e.target.id === 'dtLN') { lnEnd(); return; } if (e.key === 'Enter') { e.preventDefault(); if (e.target.id === 'dtLN') { lnEnter(e.target.value); return; } const go = c.querySelector('.b.go'); if (go) go.click(); } });
}
const CMODE = [['cr', 'ศูนย์กลาง + R', 'Center, Radius'], ['cd', 'ศูนย์กลาง + D (Ø)', 'Center, Diameter'], ['2p', '2 จุด (2P)', 'วงกลมผ่าน 2 จุดปลายเส้นผ่านศูนย์กลาง'], ['3p', '3 จุด (3P)', 'วงกลมผ่าน 3 จุด'], ['a3', 'โค้ง 3 จุด', 'Arc: start, second, end'], ['cse', 'โค้ง ศูนย์กลาง-เริ่ม-จบ', 'Arc: center, start, end (ทวนเข็ม)']];
const CNEED = { '2p': 2, '3p': 3, a3: 3, cse: 3 };
function circ3(a, b, c) { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return null; const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2; const o = [(A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d]; return { c: o, r: dist(o, a) }; }
const angAt = (c, p) => nang(Math.atan2(p[1] - c[1], p[0] - c[0]) / D2R);
function compGeom(C) { // -> {c, r, a0, a1} or {why}
  const m = C.mode || 'cr', P = C.pts || [];
  if (m === 'cr' || m === 'cd') { if (!C.c) return { why: 'แตะจุดศูนย์กลางก่อน' }; const r = m === 'cd' ? num(C.d) / 2 : num(C.r); if (!(r > 0)) return { why: m === 'cd' ? 'พิมพ์เส้นผ่านศูนย์กลาง D' : 'พิมพ์รัศมี R' };
    if (C.full) return { c: C.c, r, a0: 0, a1: 360 }; let a0 = num(C.a0), a1 = num(C.a1); if (isNaN(a0) || isNaN(a1)) return { why: 'พิมพ์มุมเริ่มและมุมจบ' }; if (a1 <= a0) a1 += 360; if (a1 - a0 > 360) a1 = a0 + 360; return { c: C.c, r, a0, a1 }; }
  if (P.length < CNEED[m]) return { why: 'แตะจุดที่ ' + (P.length + 1) };
  if (m === '2p') return { c: mul(add(P[0], P[1]), .5), r: dist(P[0], P[1]) / 2, a0: 0, a1: 360 };
  if (m === 'cse') { const r = dist(P[0], P[1]); if (!(r > 0)) return { why: 'จุดเริ่มต้องไม่ใช่จุดศูนย์กลาง' }; let a0 = angAt(P[0], P[1]), a1 = angAt(P[0], P[2]); if (a1 <= a0 + 1e-6) a1 += 360; return { c: P[0], r, a0, a1 }; }
  const o = circ3(P[0], P[1], P[2]); if (!o) return { why: 'สามจุดอยู่แนวเดียวกัน สร้างวงกลมไม่ได้' };
  if (m === '3p') return { c: o.c, r: o.r, a0: 0, a1: 360 };
  let A1 = angAt(o.c, P[0]), A2 = angAt(o.c, P[1]), A3 = angAt(o.c, P[2]); const sw = (x, y) => { let d = y - x; while (d < 0) d += 360; return d; };
  if (sw(A1, A2) <= sw(A1, A3)) return { c: o.c, r: o.r, a0: A1, a1: A1 + sw(A1, A3) }; return { c: o.c, r: o.r, a0: A3, a1: A3 + sw(A3, A1) };
}
/* ELLIPSE: isocircle (isometric circle on a plane) or by axes */
const ISOPL = { T: ['ระนาบบน (Top)', 0], R: ['ระนาบขวา (แกน 30°)', 60], L: ['ระนาบซ้าย (แกน 150°)', 120] };
function ellGeom(E) { if (!E.c) return { why: 'แตะจุดศูนย์กลางก่อน' }; if (E.mode === 'iso') { const R = E.dm ? num(E.r) / 2 : num(E.r); if (!(R > 0)) return { why: 'พิมพ์รัศมีของวงกลมจริง' }; const rg = E.part ? (() => { let a = num(E.t0), b = num(E.t1); if (isNaN(a) || isNaN(b)) return null; a = nang(a); b = nang(b); if (b <= a) b += 360; return [a, b]; })() : [0, 360]; if (!rg) return { why: 'พิมพ์มุมเริ่มและมุมจบของส่วนโค้ง' }; return { c: E.c, rx: R * Math.sqrt(1.5), ry: R * Math.SQRT1_2, rot: ISOPL[E.plane || 'T'][1], R, t0: rg[0], t1: rg[1] }; }
  const a = num(E.rx), b = num(E.ry), rot = num(E.rot) || 0; if (!(a > 0 && b > 0)) return { why: 'พิมพ์ครึ่งแกนยาวและครึ่งแกนสั้น' }; return { c: E.c, rx: Math.max(a, b), ry: Math.min(a, b), rot: a >= b ? rot : rot + 90 }; }
function sameEll(x, e) { return dist(x.c, e.c) < .3 && Math.abs(x.rx - e.rx) < .3 && Math.abs(x.ry - e.ry) < .3 && Math.abs(((x.rot - e.rot) % 180 + 180) % 180) < 1; }
function eIv(x, tol = 1.5) { if (eFull(x)) return [[-1, 721]]; return [-360, 0, 360].map(k => [eT0(x) + k - tol, eT1(x) + k + tol]); }
function checkEll(e, t) { if (TK.free) return null; const tg = (TK.ells || []).filter(x => sameEll(x, e));
  if (!tg.length) { const near = (TK.ells || []).find(x => dist(x.c, e.c) < .3); return { cat: 'acc', title: near ? 'ขนาดหรือระนาบของวงรีไม่ตรงแบบ' : 'วงรีนี้ไม่มีในแบบงาน', msg: !(TK.ells || []).length ? 'งานนี้ไม่มีวงรีในเฉลย ถ้าใช้ฝึกหรือช่วยร่าง ให้เขียนเป็นเส้นร่าง (Construction) แล้วลบออกก่อนส่ง' : near ? `จุดศูนย์กลางถูกแล้ว แต่ต้องเป็นวงรีของวงกลม R${fmt(near.R)} บน${(ISOPL[Object.keys(ISOPL).find(k => ISOPL[k][1] === near.rot)] || ['ระนาบที่ถูกต้อง'])[0]}` : 'ตำแหน่งจุดศูนย์กลางไม่ตรงกับรูหรือส่วนโค้งในแบบ ตรวจระยะที่วัดจากมุมของชิ้นงานตามแนวแกนไอโซเมตริก' }; }
  if (t !== 'vis') return { cat: 'line', title: 'ชนิดเส้นไม่ถูกต้อง', msg: 'ภาพไอโซเมตริกเขียนเฉพาะเส้นที่มองเห็นด้วยเส้นเต็มหนา' };
  const s0 = eT0(e), s1 = eT1(e); const iv = tg.flatMap(x => eIv(x)); if (insideU([s0, s1], iv) || eFull(e) && tg.some(eFull)) return null;
  if (overlapU([s0, s1], iv) || eFull(e)) return { cat: 'acc', soft: true, title: 'ตัดส่วนของวงรีที่มองไม่เห็นออก', msg: 'วงรีนี้ถูกต้อง แต่บางส่วนถูกเนื้อชิ้นงานบัง (ภาพไอโซเมตริกไม่เขียนเส้นที่ถูกบัง) ใช้ ✂ ตัดเส้นเกิน (Trim) แตะช่วงที่ต้องเอาออก ไม่หักคะแนน แต่ต้องตัดก่อนส่ง' };
  return { cat: 'acc', title: 'ส่วนนี้ของวงรีถูกบัง', msg: 'ช่วงนี้มองไม่เห็นในภาพไอโซเมตริก ให้ลบออก' }; }
function makeEll(G, t, pen) { const e = { id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c: G.c.map(v => Math.round(v * 1000) / 1000), rx: G.rx, ry: G.ry, rot: nang(G.rot) % 180, iso: G.R || null, t0: G.t0 == null ? 0 : G.t0, t1: G.t1 == null ? 360 : G.t1, t, pen, at: S.n, err: null };
  const pm = penCheck(t); if (pm) { e.err = { cat: 'line', title: 'ดินสอไม่เหมาะกับชนิดเส้น', msg: pm }; warn('line', e.err.title, pm); }
  else if (t !== 'cons') { const er = checkEll(e, t); if (er) { e.err = er; if (!er.soft) warn(er.cat, er.title, er.msg, { free: S.mode === 'tut' && er.cat === 'acc' && !(TK.ells || []).length }); else info(er.title, er.msg); } }
  S.ells.push(e); S.order.push(e.id); bump(); return e; }
function doEll() { const G = ellGeom(U.ell); if (G.why) { info(G.why, 'พิมพ์สูตรคำนวณได้ เช่น 40/2'); return; } if (!needPen()) return; makeEll(G, S.lt, S.pencil); if (S.lt !== 'cons' && !live(S.ells).at(-1).err) good('เขียนวงรีแล้ว ✓', `แกนยาว ${fmt(Math.round(G.rx * 200) / 100)} · แกนสั้น ${fmt(Math.round(G.ry * 200) / 100)} mm`); }
/* FILLET / CHAMFER on two straight lines (keeps the side you tapped, like AutoCAD) */
function lineX(a1, b1, a2, b2) { const d1 = sub(b1, a1), d2 = sub(b2, a2), den = crs(d1, d2); if (Math.abs(den) < 1e-9) return null; const t = crs(sub(a2, a1), d2) / den; return add(a1, mul(d1, t)); }
function doFil(l1, p1, l2, p2) {
  const F = U.fil; const X = lineX(l1.a, l1.b, l2.a, l2.b); if (!X) { info('สองเส้นนี้ขนานกัน', 'Fillet/Chamfer ใช้กับเส้นสองเส้นที่ตัดกันหรือต่อกันได้'); return; }
  const side = (l, p) => { const u = nrm(sub(l.b, l.a)); const s = dot(sub(p, X), u) >= 0 ? 1 : -1; const far = dot(sub(l.a, X), u) * s > dot(sub(l.b, X), u) * s ? 'a' : 'b'; return { u: mul(u, s), far }; };
  const A = side(l1, p1), B = side(l2, p2); const cosT = Math.max(-1, Math.min(1, dot(A.u, B.u))), th = Math.acos(cosT); if (th < 1e-3 || th > Math.PI - 1e-3) { info('มุมระหว่างเส้นไม่เหมาะ', ''); return; }
  let d1, d2, R = 0; if (F.mode === 'f') { R = num(F.r); if (!(R >= 0)) { info('พิมพ์รัศมี Fillet', '0 = ต่อมุมให้ชนกันพอดี'); return; } d1 = d2 = R / Math.tan(th / 2); } else { d1 = num(F.d1); d2 = F.d2 === '' || F.d2 == null ? d1 : num(F.d2); if (!(d1 >= 0 && d2 >= 0)) { info('พิมพ์ระยะ Chamfer', ''); return; } }
  const T1 = add(X, mul(A.u, d1)), T2 = add(X, mul(B.u, d2)); const rd = q => [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000];
  const L1 = dist(l1[A.far], X), L2 = dist(l2[B.far], X); if (d1 > L1 + .01 || d2 > L2 + .01) { info('ระยะยาวเกินเส้น', `เส้นยาวจากมุม ${fmt(Math.round(L1 * 10) / 10)} และ ${fmt(Math.round(L2 * 10) / 10)} mm`); return; }
  const remk = (l, S0, T) => S0.far === 'a' ? remakeLine(l, l.a, rd(T)) : remakeLine(l, rd(T), l.b);
  const n1 = remk(l1, A, T1), n2 = remk(l2, B, T2); let n3 = null; const kl = S.lt, kp = S.pencil; S.lt = l1.t; S.pencil = l1.pen;
  if (F.mode === 'f' && R > 0) { const bis = nrm(add(A.u, B.u)); const C = add(X, mul(bis, R / Math.sin(th / 2))); let a0 = angAt(C, T1), a1 = angAt(C, T2); let sw = a1 - a0; while (sw < 0) sw += 360; if (sw > 180) { [a0, a1] = [a1, a0]; sw = 360 - sw; } const k = U.comp; U.comp = { mode: 'cr', c: rd(C), r: String(R), full: false, a0: String(a0), a1: String(a0 + sw) }; doArc(); n3 = S.arcs.at(-1); U.comp = k; }
  else if (F.mode === 'c' && (d1 > 0 || d2 > 0)) { const [a, b] = T1[1] < T2[1] || (T1[1] === T2[1] && T1[0] < T2[0]) ? [T1, T2] : [T2, T1]; n3 = addLine(rd(a), rd(b), 'conn'); }
  S.lt = kl; S.pencil = kp; F.l1 = null; const bad = [n1, n2, n3].filter(x => x && x.err && !x.err.soft).length;
  if (!bad) good(F.mode === 'f' ? `Fillet R${fmt(R)} ✓` : `Chamfer ${fmt(d1)} × ${fmt(d2)} ✓`, 'ตัด/ยืดเส้นทั้งสองให้แล้ว'); else info(F.mode === 'f' ? 'ทำ Fillet แล้ว' : 'ทำ Chamfer แล้ว', `${bad} รายการไม่ตรงแบบ (สีแดง) ตรวจระยะอีกครั้ง`); renderAll();
}
/* LINE: point 1 by tap, next points by typed length (direction from pointer / buttons) or @dx,dy, @L<ang */
const LNANG = [0, 90, 180, 270, 30, 150, 210, 330, 45, 135, 225, 315, 60, 120, 240, 300];
function dirArrow(a) { return ({ 0: '→', 90: '↑', 180: '←', 270: '↓', 45: '↗45', 135: '↖135', 30: '↗30', 60: '↗60', 120: '↖120', 150: '↖150', 210: '↙210', 330: '↘330' })[a] || a + '°'; }
function howFor(a, b) { const g = Math.round(nang(Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R) * 100) / 100 % 180; if (g === 0) return ['tsq']; if (g === 90 || g === 45 || g === 135) return ['sq45']; if (g === 30 || g === 60 || g === 120 || g === 150) return ['sq30']; return ['conn']; }
function lnAdd(a, b) { if (dist(a, b) < .05) return null; let [p, q] = [a, b]; const g = nang(Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R); const hz = Math.abs(Math.sin(g * D2R)) < 1e-6;
  if (hz ? (S.hand === 'R' ? b[0] < a[0] : b[0] > a[0]) : b[1] < a[1]) [p, q] = [b, a]; const how = howFor(p, q)[0]; const l = addLine(p, q, how); l.lnCmd = 1; return l; }
function lnPolar(L, ang) { return [Math.round((U.ln.p[0] + L * Math.cos(ang * D2R)) * 1000) / 1000, Math.round((U.ln.p[1] + L * Math.sin(ang * D2R)) * 1000) / 1000]; }
function lnHoverAng() { const L = U.ln; if (!L.p || !U.mouse) return L.ang; let a = nang(Math.atan2(U.mouse[1] - L.p[1], U.mouse[0] - L.p[0]) / D2R); const AL = U.lnExact ? null : angList(); if (AL) { let best = 0, bd = 1e9; for (const x of AL) { const d = Math.abs(((a - x) % 360 + 540) % 360 - 180); if (d < bd) { bd = d; best = x; } } a = best; } return Math.round(a * 100) / 100; }
function lnEnter(raw) { const L = U.ln; const v = String(raw || '').trim(); U.lnIn = '';
  if (!L.p && /[,<]/.test(v)) { if (!needPen()) return; const S0 = S0p(); const q = v.trim()[0] === '@' ? ccParsePt(v.trim().slice(1), U.lastEnd || S0) : ccParsePt(v.replace(/^\s*#/, ''), S0); if (!q) { info('รูปแบบพิกัดไม่ถูกต้อง', 'จุดที่ 1: พิมพ์ X,Y นับจากจุด S เช่น 20,15 · หรือ @dx,dy จากปลายเส้นล่าสุด'); return; } L.p = q; L.first = q; L.segs = []; U.hoverL = null; renderAll(); focusLn(); cmdEcho('จุดที่ 1 = ' + v, cmdPrompt()); return; }
  if (!L.p) { info('แตะจุดที่ 1 ก่อน', 'แตะจุดเริ่มบนกระดาษ (ดูดเข้าจุด S ปลายเส้น จุดตัด หรือเครื่องหมาย)'); return; }
  if (!v) { lnEnd(); return; } if (/^c$/i.test(v)) { lnClose(); return; } if (/^u$/i.test(v)) { lnUndo(); return; }
  let q = null; const m = /^(@)?\s*([^<,]+)\s*(?:([<,])\s*(.+))?$/.exec(v.replace(/×/g, '*'));
  if (m && m[3] === ',') { const dx = num(m[2]), dy = num(m[4]); if (isNaN(dx) || isNaN(dy)) { info('รูปแบบ @dx,dy ไม่ถูกต้อง', 'เช่น @30,20 หรือ @-15,0'); return; } q = [Math.round((L.p[0] + dx) * 1000) / 1000, Math.round((L.p[1] + dy) * 1000) / 1000]; }
  else if (m && m[3] === '<') { const d = num(m[2]), a = num(m[4]); if (!(d > 0) || isNaN(a)) { info('รูปแบบ @ความยาว<มุม ไม่ถูกต้อง', 'เช่น @40<30 (ยาว 40 มุม 30° ทวนเข็มจากแนวขวา)'); return; } q = lnPolar(d, a); L.ang = a; }
  else { const d = num(m ? m[2] : v); if (!(d > 0)) { info('พิมพ์ความยาว', 'ตัวเลขหรือสูตร เช่น 40, 60/2+5 · หรือ @dx,dy · @ความยาว<มุม · C = ปิดรูป · U = ย้อน'); return; } const a = U.mouse && U.lnMouse ? lnHoverAng() : L.ang; L.ang = a; q = lnPolar(d, a); }
  lnTo(q); }
function lnTo(q) { const L = U.ln; if (!needPen()) return; const l = lnAdd(L.p, q); if (!l) return; L.segs.push({ id: l.id, from: L.p }); L.p = q; U.lastEnd = q; renderAll(); focusLn(); }
function lnUndo() { const L = U.ln; const s = L.segs.pop(); if (!s) { L.p = null; L.first = null; renderAll(); return; } const o = S.lines.find(x => x.id === s.id); if (o) o.del = true; L.p = s.from; bump(); focusLn(); }
function lnClose() { const L = U.ln; if (!L.first || L.segs.length < 2) { info('ต้องมีอย่างน้อย 2 เส้นก่อนปิดรูป', ''); return; } lnTo(L.first); lnEnd(); }
function lnEnd() { const L = U.ln; const n = L.segs.length; L.p = null; L.first = null; L.segs = []; renderAll(); if (n) info('จบคำสั่งเส้น', `เขียน ${n} เส้น · แตะจุดใหม่เพื่อเริ่มชุดต่อไป`); }
function focusLn() { setTimeout(() => { const i = ROOT.querySelector('#dtLN'); if (i) i.focus(); }, 30); }
/* size edit of the selected object */
function sizePanel(o) { const C = 'type="text" inputmode="text" autocomplete="off" spellcheck="false" data-calc="1"';
  if (o.a) return `<span class="lab">📏 ความยาว</span><span class="seg">${[['a', 'ยึด' + endNames(o)[0]], ['b', 'ยึด' + endNames(o)[1]]].map(([k, l]) => `<button class="b" data-skeep="${k}" aria-pressed="${(U.selKeep || 'a') === k}">${l}</button>`).join('')}</span><label>ยาว <input id="dtSL" ${C} value="${esc(U.selL != null ? U.selL : fmt(Math.round(dist(o.a, o.b) * 100) / 100))}"> mm</label><button class="b go" data-act="seledit">ปรับขนาด ✓</button>`;
  if (o.rx) return o.iso ? `<span class="lab">📏 วงรีไอโซเมตริก</span><span class="seg">${Object.entries(ISOPL).map(([k, [l]]) => `<button class="b" data-spl="${k}" aria-pressed="${(U.selPl || Object.keys(ISOPL).find(q => ISOPL[q][1] === Math.round(o.rot))) === k}">${l}</button>`).join('')}</span><label>R วงกลมจริง <input id="dtSR" ${C} value="${esc(U.selR != null ? U.selR : fmt(Math.round(o.iso * 100) / 100))}"> mm</label><button class="b go" data-act="seledit">ปรับขนาด ✓</button>` : `<span class="lab">📏 วงรี</span><label>ครึ่งแกนยาว <input id="dtSRx" ${C} value="${esc(U.selRx != null ? U.selRx : fmt(Math.round(o.rx * 100) / 100))}"></label><label>ครึ่งแกนสั้น <input id="dtSRy" ${C} value="${esc(U.selRy != null ? U.selRy : fmt(Math.round(o.ry * 100) / 100))}"></label><label>มุม <input id="dtSRot" ${C} value="${esc(U.selRot != null ? U.selRot : fmt(Math.round(o.rot * 10) / 10))}">°</label><button class="b go" data-act="seledit">ปรับขนาด ✓</button>`;
  const full = o.a1 - o.a0 >= 359.5; return `<span class="lab">📏 ${full ? 'วงกลม' : 'ส่วนโค้ง'}</span><label>รัศมี R <input id="dtSR" ${C} value="${esc(U.selR != null ? U.selR : fmt(o.r))}"></label><label>หรือ Ø <input id="dtSD2" ${C} value="${esc(U.selD || '')}" placeholder="${fmt(o.r * 2)}"></label>${full ? '' : `<label>มุมเริ่ม <input id="dtSA0" ${C} value="${esc(U.selA0 != null ? U.selA0 : fmt(Math.round(o.a0 * 10) / 10))}">°</label><label>มุมจบ <input id="dtSA1" ${C} value="${esc(U.selA1 != null ? U.selA1 : fmt(Math.round(o.a1 * 10) / 10))}">°</label>`}<button class="b go" data-act="seledit">ปรับขนาด ✓</button><span class="hint">ใส่ Ø แล้วระบบหารสองให้ · พิมพ์สูตรได้ เช่น 30/2</span>`; }
function matchProps(src, o) { const kp = S.pencil, kl = S.lt; let n = o;
  if (o.t !== src.t || o.pen !== src.pen) { o.del = true; S.lt = src.t; S.pencil = src.pen; if (o.rx) n = makeEll({ c: o.c, rx: o.rx, ry: o.ry, rot: o.rot, R: o.iso, t0: o.t0, t1: o.t1 }, src.t, src.pen); else if (o.a) n = remakeLine({ ...o, t: src.t, pen: src.pen }, o.a, o.b, true); else { const k = U.comp; U.comp = { mode: 'cr', c: o.c, r: String(o.r), full: o.a1 - o.a0 >= 359.5, a0: String(o.a0), a1: String(o.a1) }; doArc(); n = S.arcs.at(-1); U.comp = k; } S.lt = kl; S.pencil = kp; }
  if (n) { n.layer = src.layer; if (!n.err) good('🖌 เปลี่ยนให้เหมือนต้นแบบแล้ว', `${LT[src.t].th} · ดินสอ ${src.pen || '-'}`); } save(); renderAll(); }
function doLeader() { const L = U.ldr; const txt = String(U.ldrT || '').trim(); if (!L || !L.p || !L.q) return; if (!txt) { info('พิมพ์ข้อความของเส้นชี้', 'เช่น 2× 5×45° หรือ 4×Ø8'); return; }
  if (S.pencil !== '2H') { if (easy()) S.pencil = '2H'; else warn('line', 'เส้นชี้ใช้ดินสอ 2H', 'เส้นชี้เป็นเส้นบาง', { once: 'ldrpen' + S.n }); }
  const d = { id: 'd' + Date.now().toString(36), kind: 'N', p: L.p, q: L.q, txt, dot: !!U.ldrDot, val: txt, err: null };
  const ang = Math.abs(Math.atan2(L.q[1] - L.p[1], L.q[0] - L.p[0]) / D2R) % 90; if (ang < 10 || ang > 80) warn('tech', 'เส้นชี้ไม่ควรเป็นแนวนอนหรือแนวตั้ง', 'ISO 128: เส้นชี้ควรเอียง (ประมาณ 30°–60°) เพื่อไม่ให้สับสนกับเส้นของชิ้นงาน', { once: 'ldrang', free: S.mode === 'tut' });
  const rq = TK.req.filter(q => q.k === 'note'); if (rq.length && !TK.req.some(q => (q.k === 'note' && noteKey(q.txt) === noteKey(txt)) || ((q.k === 'D' || q.k === 'R') && new RegExp((q.k === 'R' ? 'R' : '[Ø⌀]') + '\\s*' + fmt(q.k === 'R' ? q.r : 2 * q.r).replace('.', '\\.') + '(?![\\d.])').test(txt)))) info('ข้อความนี้ไม่ตรงกับหมายเหตุในแบบ', 'ตรวจข้อความในใบงานอีกครั้ง เช่น ' + rq.map(q => q.txt).join(', '));
  S.dims.push(d); U.ldr = { p: null, q: null }; U.ldrT = ''; if (S.mode === 'tut') good('ใส่เส้นชี้แล้ว ✓', txt); bump(); }
function guidesSVG() { if (U.guidesOff || !(S.guides || []).length) return ''; const F = FRAME; let d = '', m = ''; const V = TK.views; const t3 = !!TK.third; const k = S.kind === 'ortho' && V.T && V.L ? (t3 ? TK.tf.L[0] - TK.tf.T[1] : TK.tf.L[0] + TK.tf.T[1]) : null;
  for (const q of S.guides) { d += `M${f2(F.x0)} ${f2(-q[1])}H${f2(F.x1)}M${f2(q[0])} ${f2(-F.y0)}V${f2(-F.y1)}`; if (k != null) { const v = viewOfPt(q); if (v === 'T') d += `M${f2(t3 ? k + q[1] : k - q[1])} ${f2(-F.y0)}V${f2(-F.y1)}`; else if (v === 'L') d += `M${f2(F.x0)} ${f2(-(t3 ? q[0] - k : k - q[0]))}H${f2(F.x1)}`; } }
  if (k != null) { const x0 = V.T.box[2] + 2, x1 = F.x1; const y0 = t3 ? x0 - k : k - x0, y1 = t3 ? x1 - k : k - x1; m = `<path class="miter" d="M${f2(x0)} ${f2(-y0)}L${f2(x1)} ${f2(-y1)}"/>`; }
  return `<g class="guides"><path class="guide" d="${d}"/>${m}${S.guides.map(q => `<circle class="gpt" cx="${f2(q[0])}" cy="${f2(-q[1])}" r=".8"/>`).join('')}</g>`; }
function editSel(o) { if (o.a) { const Ln = num(U.selL); if (!(Ln > 0)) { info('พิมพ์ความยาว', ''); return; } const u = nrm(sub(o.b, o.a)); const keepA = (U.selKeep || 'a') === 'a'; const n = keepA ? remakeLine(o, o.a, add(o.a, mul(u, Ln)).map(v => Math.round(v * 1000) / 1000)) : remakeLine(o, sub(o.b, mul(u, Ln)).map(v => Math.round(v * 1000) / 1000), o.b); U.sel = n.id; if (!n.err) good('ปรับความยาวเป็น ' + fmt(Ln) + ' mm ✓', ''); renderAll(); return; }
  if (o.rx) { const E = { mode: o.iso ? 'iso' : 'axis', c: o.c, plane: U.selPl || Object.keys(ISOPL).find(k => ISOPL[k][1] === Math.round(o.rot)) || 'T', r: U.selR, rx: U.selRx, ry: U.selRy, rot: U.selRot }; const G = ellGeom(E); if (G.why) { info(G.why, ''); return; } G.t0 = o.t0; G.t1 = o.t1; o.del = true; const n = makeEll(G, o.t, o.pen); U.sel = n.id; renderAll(); return; }
  const r = U.selD ? num(U.selD) / 2 : num(U.selR); if (!(r > 0)) { info('พิมพ์รัศมีหรือเส้นผ่านศูนย์กลาง', ''); return; } const full = o.a1 - o.a0 >= 359.5; const a0 = full ? 0 : num(U.selA0 != null && U.selA0 !== '' ? U.selA0 : o.a0), a1 = full ? 360 : num(U.selA1 != null && U.selA1 !== '' ? U.selA1 : o.a1);
  const k = U.comp, kl = S.lt, kp = S.pencil; S.lt = o.t; S.pencil = o.pen; o.del = true; U.comp = { mode: 'cr', c: o.c, r: String(r), full, a0: String(a0), a1: String(a1) }; doArc(); const n = S.arcs.at(-1); U.comp = k; S.lt = kl; S.pencil = kp; U.sel = n.id; if (!n.err) good(`แก้ขนาดเป็น R${fmt(Math.round(r * 1000) / 1000)} (Ø${fmt(Math.round(r * 2000) / 1000)}) ✓`, ''); renderAll(); }
function doArc() {
  const C = U.comp; const G = compGeom(C); if (G.why) { info(G.why, (C.mode || 'cr').length === 2 && C.mode[0] === 'c' ? 'จุดศูนย์กลางต้องเป็นจุดตัดของเส้นศูนย์กลางหรือเครื่องหมายที่วัดไว้ · พิมพ์สูตรคำนวณได้ เช่น 60/2' : 'แตะจุดที่มีอยู่ เช่น ปลายเส้น จุดตัด หรือเครื่องหมาย'); return; }
  if (!needPen()) return; const r = Math.round(G.r * 1000) / 1000; let a0 = G.a0, a1 = G.a1;
  const t = S.lt; const a = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c: [Math.round(G.c[0] * 1000) / 1000, Math.round(G.c[1] * 1000) / 1000], r, a0: nang(a0), a1: nang(a0) + (a1 - a0), t, pen: S.pencil, at: S.n, err: null };
  if (C.pts) C.pts = [];
  if (t === 'cen') { warn('line', 'ส่วนโค้งไม่ใช้เส้นศูนย์กลาง', 'วงกลมและส่วนโค้งของชิ้นงานเขียนด้วยเส้นเต็มหนาหรือเส้นประ (ยกเว้นวงกลมแนวศูนย์กลางรูของหน้าแปลน ซึ่งไม่มีในงานนี้)'); a.err = { cat: 'line', title: 'ชนิดเส้นไม่ถูกต้อง', msg: 'ส่วนโค้งนี้ไม่ใช่เส้นศูนย์กลาง' }; }
  else {
    const pm = penCheck(t); if (pm) { a.err = { cat: 'line', title: 'ไส้วงเวียนไม่เหมาะกับชนิดเส้น', msg: pm }; warn('line', a.err.title, pm); }
    if (t !== 'cons') { const r2 = checkArc(a.c, r, a.a0, a.a1, t); if (r2) { const m = geomMsg(r2, t); if (!a.err) { a.err = m; warn(m.cat, m.title, m.msg); } else S.err[m.cat]++; } else if (!a.err && S.mode === 'tut' && !TK.free) good('ถูกต้อง ✓', 'ส่วนโค้งตรงตามแบบ'); }
  }
  S.arcs.push(a); S.order.push(a.id); bump();
}
function doScaleMark() {
  if (!U.scaleRef) { info('แตะจุดอ้างอิงก่อน', 'เริ่มวัดจากจุดที่มีอยู่แล้ว เช่น จุดเริ่ม S มุมของเส้น หรือจุดตัด'); return; }
  const d = num(U.scaleD); if (!(d > 0)) { info('พิมพ์ระยะ', 'ระยะเป็นขนาดจริงของชิ้นงาน (mm)'); return; }
  const u = scaleDirs()[U.scaleDir].u; addMark(add(U.scaleRef, mul(u, d * scaleFactor())), 'scale');
  U.scaleRef = S.marks.at(-1).p; renderAll();
}
function doProtMark() {
  if (!U.protRef) { info('แตะจุดยอดมุมก่อน', ''); return; }
  const a = num(U.protA), d = num(U.protD); if (isNaN(a) || !(d > 0)) { info('พิมพ์มุมและระยะ', ''); return; }
  const an = nang(a) % 180; if (isStd(an)) warn('tool', 'มุมนี้ใช้ฉากได้ ไม่ต้องใช้โปรแทรกเตอร์', `มุม ${fmt(a)}° ทำได้ด้วย${Math.abs(an - 45) < .3 || Math.abs(an - 135) < .3 ? 'ฉาก 45°' : an === 0 ? 'ไม้ที' : Math.abs(an - 90) < .3 ? 'ฉากวางบนไม้ที' : 'ฉาก 30°/60°'} ซึ่งแม่นยำและเร็วกว่า โปรแทรกเตอร์ใช้กับมุมอื่น ๆ เท่านั้น`, { once: 'prot' + Math.round(an) });
  addMark(add(U.protRef, [d * Math.cos(a * D2R), d * Math.sin(a * D2R)]), 'prot');
}
function doConn(p) {
  if (!U.connA) { U.connA = p; renderAll(); return; }
  if (!needPen()) return; const A = U.connA, B = p; U.connA = null; if (dist(A, B) < 0.3) { renderAll(); return; }
  const an = angOf(sub(B, A)); const tool = toolForAngle(an);
  if (tool !== 'conn') warn('tool', 'เลือกเครื่องมือไม่เหมาะ', `เส้นนี้เป็นมุม ${Math.round(an)}° ควรใช้${tool === 'tsq' ? 'ไม้ที' : tool === 'sqV' ? 'ฉากวางบนไม้ที (ขอบตั้ง)' : tool === 'sq45' ? 'ฉาก 45° วางบนไม้ที' : 'ฉาก 30°/60° วางบนไม้ที'} จะได้มุมที่เที่ยงตรงโดยไม่ต้องวัดจุดปลาย`);
  if (B[1] < A[1] - 0.05) warn('tech', 'ทิศทางการลากเส้นไม่ถูกวิธี', 'เส้นเอียงลากจากจุดล่างขึ้นไปจุดบน (แตะจุดล่างก่อน)', { once: 'connDir' + S.n });
  addLine(A, B, 'conn'); U.lastEnd = B;
}
function doDim() {
  if (easy() && S.pencil !== '2H') { S.pencil = '2H'; info('เปลี่ยนเป็นดินสอ 2H ให้', 'เส้นบอกขนาดเป็นเส้นบาง ใช้ดินสอ 2H'); renderToolbar(); }
  if (S.pencil !== '2H') { warn('line', 'เส้นบอกขนาดใช้ดินสอ 2H', `ตอนนี้เลือกดินสอ ${S.pencil || '-'} เส้นบอกขนาด เส้นช่วย และหัวลูกศรเป็นเส้นบาง ใช้ 2H`, { once: 'dimpen' + S.n }); if (!S.pencil) return; }
  const val = num(U.dimVal); if (!(val > 0)) { info('พิมพ์ตัวเลขขนาด', 'ตัวเลขคือขนาดจริงของชิ้นงาน (mm) ไม่ใช่ระยะบนกระดาษ'); return; }
  let d;
  if (U.dimKind === 'A' && !U.dimAx && S.kind !== 'iso' && U.dimPts.length === 2) { const [p1, p2] = U.dimPts; const dx = Math.abs(p2[0] - p1[0]), dy = Math.abs(p2[1] - p1[1]); if (dx > .2 && dy > .2) { const want = Math.abs(dx - val) < .05 ? 'H' : Math.abs(dy - val) < .05 ? 'V' : Math.abs(dist(p1, p2) - val) < .05 ? 'AL' : null; if (want && U.dimAuto && want !== U.dimAuto.kind) { U.dimAx = want; U.dimFlip = null; planAuto(); } } }
  if (U.dimKind === 'G') { const g = angGeom(); if (!g) { info('แตะเส้นสองเส้นก่อน', ''); return; } d = { id: 'd' + Date.now().toString(36), kind: 'G', c: g.c, a0: g.a0, a1: g.a1, r: num(U.dimGR) || 12, val: fmt(val), err: null }; if (Math.abs(val - g.val) > 0.1) d.err = { cat: 'dim', title: 'ค่ามุมไม่ตรงกับมุมจริง', msg: `มุมระหว่างสองเส้นที่แตะคือ ${fmt(Math.round(g.val * 10) / 10)}° ตรวจว่าแตะเส้นถูกฝั่งของมุม หรือดูค่าในแบบอีกครั้ง` }; U.dimG = { l: [] }; }
  else if (U.dimKind === 'LA') { const a = U.dimArc; const L = a.r * (a.a1 - a.a0) * D2R; d = { id: 'd' + Date.now().toString(36), kind: 'LA', c: a.c, r: a.r, a0: a.a0, a1: a.a1, off: num(U.dimOff) || 8, val: fmt(val), err: null }; if (Math.abs(val - L) > 0.1) d.err = { cat: 'dim', title: 'ความยาวโค้งไม่ตรง', msg: `ความยาวส่วนโค้งจริงคือ R × มุม(เรเดียน) = ${fmt(Math.round(L * 100) / 100)} mm` }; }
  else if (U.dimKind === 'D') { const a = U.dimArc; const full0 = a.a1 - a.a0 >= 359.5; const full = (U.dimRD || 'auto') === 'auto' ? full0 : U.dimRD === 'D'; d = { id: 'd' + Date.now().toString(36), kind: full ? 'D' : 'R', c: a.c, r: a.r, la: U.dimLA || 45, val: fmt(val), err: null }; const want = full ? 2 * a.r : a.r; if (Math.abs(val - want) > 0.05) d.err = { cat: 'dim', title: 'ตัวเลขขนาดไม่ตรงกับขนาดจริง', msg: `วงนี้${full ? 'ต้องบอกเป็นเส้นผ่านศูนย์กลาง Ø' : 'ต้องบอกเป็นรัศมี R'} ตรวจตัวเลขกับแบบอีกครั้ง` }; }
  else if (U.dimKind === 'A' && U.dimAuto && (U.dimAuto.kind === 'AL' || U.dimAuto.kind === 'IS')) {
    const off = num(U.dimOff) || 10; const [p1, p2] = U.dimPts; const A = U.dimAuto;
    d = { id: 'd' + Date.now().toString(36), kind: A.kind, p1, p2, e: A.e, off, val: fmt(val), err: null };
    const meas = dist(p1, p2);
    if (Math.abs(val - meas / scaleFactor0()) > 0.05) d.err = { cat: 'dim', title: 'ตัวเลขขนาดไม่ตรงกับระยะจริง', msg: `ระยะจริงระหว่างสองจุดที่แตะไม่ใช่ ${fmt(val)} mm ตรวจว่าแตะจุดถูกมุม หรือดูตัวเลขในแบบอีกครั้ง`, pic: 'val' };
    if (!d.err && live(S.dims).some(o => !o.err && o.p1 && ((dist(o.p1, p1) < .05 && dist(o.p2, p2) < .05) || (dist(o.p1, p2) < .05 && dist(o.p2, p1) < .05)))) d.err = { cat: 'dim', title: 'บอกขนาดซ้ำ (Duplicate dimension)', msg: 'ขอบนี้บอกขนาดไปแล้ว ขนาดหนึ่งค่าบอกเพียงครั้งเดียว ลบขนาดที่ซ้ำออก' };
    if (!d.err && off < 7.5) warn('tech', 'เส้นบอกขนาดชิดภาพเกินไป', 'เส้นบอกขนาดเส้นแรกควรห่างขอบรูปประมาณ 10 mm เพื่อให้อ่านง่ายและไม่ปนกับเส้นของชิ้นงาน', { once: 'dimoff' });
  }
  else {
    const off = num(U.dimOff) || 10; const [p1, p2] = U.dimPts; const kd = U.dimKind === 'A' ? U.dimAuto.kind : U.dimKind, sd = U.dimKind === 'A' ? U.dimAuto.side : U.dimSide;
    d = { id: 'd' + Date.now().toString(36), kind: kd, p1, p2, side: sd, off, val: fmt(val), err: null };
    const meas = kd === 'H' ? Math.abs(p2[0] - p1[0]) : Math.abs(p2[1] - p1[1]);
    if (meas < 0.2) { info('สองจุดนี้ไม่มีระยะในแนวที่เลือก', kd === 'H' ? 'เลือกแนวตั้งแทน' : 'เลือกแนวนอนแทน'); return; }
    if (Math.abs(val - meas / scaleFactor0()) > 0.05) d.err = { cat: 'dim', title: 'ตัวเลขขนาดไม่ตรงกับระยะจริง', msg: `ระยะ${kd === 'H' ? 'แนวนอน' : 'แนวตั้ง'}ระหว่างสองจุดที่แตะไม่ใช่ ${fmt(val)} mm (มาตราส่วน 1:1) ตรวจว่าแตะจุดถูกมุม หรือดูตัวเลขในแบบอีกครั้ง`, pic: 'val' };
    if (viewOfPt(p1) !== viewOfPt(p2)) d.err = { cat: 'dim', title: 'บอกขนาดข้ามภาพ', msg: 'จุดทั้งสองต้องอยู่ในภาพเดียวกัน' };
    if (!d.err) { const w = dimWorld(d); if (live(S.dims).some(o => !o.err && (o.kind === 'H' || o.kind === 'V') && (() => { const x = dimWorld(o); return x && x.ax === w.ax && Math.abs(x.a - w.a) < .3 && Math.abs(x.b - w.b) < .3; })())) d.err = { cat: 'dim', title: 'บอกขนาดซ้ำ (Duplicate dimension)', msg: 'ขนาดหนึ่งค่าบอกเพียงครั้งเดียวในภาพที่เห็นรูปร่างชัดที่สุด ลบขนาดที่ซ้ำออก' }; }
    if (!d.err) { if (off < 7.5) warn('tech', 'เส้นบอกขนาดชิดภาพเกินไป', 'เส้นบอกขนาดเส้นแรกควรห่างขอบรูปประมาณ 10 mm เพื่อให้อ่านง่ายและไม่ปนกับเส้นของชิ้นงาน', { once: 'dimoff' }); const k = viewOfPt(p1); if (live(S.dims).some(o => o.kind === d.kind && o.side === d.side && viewOfPt(o.p1) === k && Math.abs(o.off - off) < 6 && (() => { const ax = d.kind === 'H' ? 0 : 1, a0 = Math.min(o.p1[ax], o.p2[ax]), a1 = Math.max(o.p1[ax], o.p2[ax]), b0 = Math.min(p1[ax], p2[ax]), b1 = Math.max(p1[ax], p2[ax]); return Math.min(a1, b1) - Math.max(a0, b0) > 0.3; })())) warn('tech', 'เส้นบอกขนาดอยู่ใกล้กันเกินไป', 'เส้นบอกขนาดที่ขนานกันควรห่างกันอย่างน้อย 6–8 mm และขนาดสั้นอยู่ด้านใน ขนาดยาวอยู่ด้านนอก', { once: 'dimsp' + S.n }); }
  }
  if (!d.err && (d.kind === 'H' || d.kind === 'V')) { const os = outSideOf(viewOfPt(d.p1), d.kind); if (os && d.side === -os) warn('dim', 'ขนาดแทรกอยู่ระหว่างภาพ', 'วางเส้นบอกขนาดไว้ด้านนอกของกลุ่มภาพ (ด้านที่ไม่มีภาพอื่น) เส้นช่วยบอกขนาดจะได้ไม่พาดข้ามไปชนอีกภาพ กด "สลับด้าน" ก่อนวาง หรือลบแล้วใส่ใหม่', { once: 'dimbetween' + S.dims.length }); }
  if (d.err) warn(d.err.cat, d.err.title, d.err.msg, { pic: d.err.pic }); else if (S.mode === 'tut') good('ใส่ขนาดแล้ว ✓', '');
  S.dims.push(d);
  if (!d.err && (d.kind === 'H' || d.kind === 'V')) { const cc = closedChain(); if (cc && (cc.tot === d || cc.parts.includes(d))) { d.err = { cat: 'dim', title: 'บอกขนาดซ้ำซ้อน (Over-dimensioning)', msg: `บอกขนาดย่อยครบทุกช่วงและบอกขนาดรวม ${cc.tot.val} ด้วย ตามมาตรฐานห้ามบอกครบทุกช่วงพร้อมขนาดรวม ให้ลบขนาดย่อยออก 1 ช่วง (ช่วงที่สำคัญน้อยที่สุด)` }; warn(d.err.cat, d.err.title, d.err.msg); } }
  if (d.p1 && (U.dimMode || 'par') === 'chain' && !d.err) { U.dimBase = d.p2; U.chainOff = d.off; }
  U.dimPts = []; U.dimArc = null; U.dimVal = ''; U.dimAuto = null; U.dimFlip = null; U.dimAx = null; bump();
}
const scaleFactor0 = () => 1;

/* ---------------- pointer interaction ---------------- */
const PT = new Map(); let drag = null;
function snapR(e) { return (e.pointerType === 'touch' ? 18 : 11) * (U.k || .3); }
function hitTsq(p) { const g = tsqGeom(); if (!g) return false; const B = CFG.board; const inBlade = p[0] >= g.x0 && p[0] <= g.x1 && p[1] <= g.y + 0.6 && p[1] >= g.y - CFG.tsqW; const hx = S.tsq.att === 'L' ? B.x0 - 14 + (S.tsq.dx || 0) : B.x1 - (S.tsq.dx || 0); const inHead = p[0] >= hx && p[0] <= hx + 14 && p[1] <= g.y + 30 && p[1] >= g.y - CFG.tsqW - 22; return inBlade || inHead; }
function hitSq(p) { const q = sqGeom(); if (!q) return false; const [a, b, c] = q.poly; const s1 = crs(sub(b, a), sub(p, a)), s2 = crs(sub(c, b), sub(p, b)), s3 = crs(sub(a, c), sub(p, c)); return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0); }
function setupPointer() {
  svg.addEventListener('pointerdown', e => {
    if (!S || e.button === 2) return; svg.setPointerCapture(e.pointerId); PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (PT.size === 2) { const [a, b] = [...PT.values()]; drag = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y), v0: { ...U.view }, m: [(a.x + b.x) / 2, (a.y + b.y) / 2] }; return; }
    const p = toPaper(e); const warnEl = e.target.closest && e.target.closest('.warn');
    let target = 'pan';
    let tx = null; if (!S.finished && (S.tool === 'text' || S.tool === 'sel' || !S.tool) && (tx = hitText(p))) target = 'txt';
    else if (!S.finished && U.toolVis !== 'hide' && (S.tool === 'sq45' || S.tool === 'sq30') && hitSq(p)) target = 'sq';
    else if (!S.finished && U.toolVis !== 'hide' && hitTsq(p) && (['tsq', 'sq45', 'sq30'].includes(S.tool) || (S.tsq.free && (!S.tool || ['line', 'proj', 'scale'].includes(S.tool))))) target = 'tsq';
    if (e.button === 1) { target = 'pan'; e.preventDefault(); }
    else if (target === 'pan' && !S.finished && S.tool === 'erase' && U.eraseMode === 'trim') target = 'fence';
    else if (target === 'pan' && !S.finished && ((S.tool === 'sel' && !U.selOp && e.pointerType === 'mouse') || (S.tool === 'cc' && U.cc && U.cc.st === 'sel'))) target = 'win';
    drag = { target, x0: e.clientX, y0: e.clientY, p0: p, moved: false, ty0: S.tsq.y, tdx0: S.tsq.dx || 0, sx0: S.sq.x, v0: { ...U.view }, warnEl, pt: e.pointerType, tx: tx && tx.id, tp0: tx && tx.p.slice() };
  });
  svg.addEventListener('pointermove', e => {
    if (!S) return;
    if (PT.has(e.pointerId)) PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag && drag.pinch && PT.size === 2) { const [a, b] = [...PT.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const f = d / drag.d0; U.view = { ...drag.v0 }; const r = svg.getBoundingClientRect(); const cx = drag.v0.x + (drag.m[0] - r.left) / r.width * drag.v0.w, cy = drag.v0.y + (drag.m[1] - r.top) / r.height * drag.v0.h; zoomAt(f, cx, cy); renderOver(); return; }
    if (!drag && S.tool === 'line' && U.ln && U.ln.p && e.pointerType === 'mouse') { const pp = toPaper(e); const q = aim(pp, snapR(e), U.ln.p); trkAdd(q); U.lnExact = !!(q.k && (q.k !== 'grid' || !angList())); U.mouse = U.lnExact ? q.p : pp; U.lnMouse = true; U.hover = q.k ? q.p : null; U.hoverK = q.k; U.hoverL = q.L || null; renderOver(); return; }
    if (!drag && S.tool === 'cc' && U.cc && e.pointerType === 'mouse') { const pp = toPaper(e); if (U.cc.st === 'sel' || U.cc.st === 'obj') { U.ccM = pp; return; } const q = ccPt(pp, snapR(e)); trkAdd(q); U.ccM = q.p; U.hover = q.k ? q.p : null; U.hoverK = q.k; U.hoverL = q.L || null; renderOver(); return; }
    if (!drag) { // hover snap
      if (e.pointerType === 'mouse' && S.tool === 'erase') trimHover(toPaper(e), snapR(e) * 1.1);
      if (e.pointerType === 'mouse' && S.tool && !['erase'].includes(S.tool)) { const pp = toPaper(e); const q = S.tool === 'bal' && U.balP ? { p: pp } : FREE_T.includes(S.tool) ? aim(pp, snapR(e), S.tool === 'ldr' && U.ldr && U.ldr.p && !U.ldr.q ? U.ldr.p : undefined) : nearestSnap(pp, snapR(e)); if (q) trkAdd(q); const h = q && (q.k || S.tool === 'bal') ? q.p : null; const kk = q ? q.k : null; if ((h && (!U.hover || dist(h, U.hover) > 1e-6)) || (!h && U.hover) || kk !== U.hoverK || q && q.L || U.hoverL) { U.hover = h; U.hoverK = kk; U.hoverL = q && q.L || null; renderOver(); } }
      return;
    }
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    const p = toPaper(e); const r = snapR(e);
    if (drag.target === 'fence') { const F = U.fence || (U.fence = [drag.p0]); if (dist(F.at(-1), p) > (U.k || .3) * 4) F.push(p); else if (F.length > 1) F[F.length - 1] = p; else F.push(p); U.trimPv = null; renderOver(); }
    else if (drag.target === 'win') { U.win = { a: drag.p0, b: p }; renderOver(); }
    else if (drag.target === 'txt') { const x = (S.texts || []).find(t => t.id === drag.tx); if (x) { const st = U.grid ? 1 : 2; let nx = Math.round((drag.tp0[0] + p[0] - drag.p0[0]) * st) / st, ny = Math.round((drag.tp0[1] + p[1] - drag.p0[1]) * st) / st; let gd = '';
        const w = Math.max(1, x.txt.length) * x.h * .62, cxo = x.al === 'c' ? 0 : w / 2; // snap text centre to view centres, baseline to other texts
        for (const k in TK.views) { const v = TK.views[k].box, c = (v[0] + v[2]) / 2; if (Math.abs(nx + cxo - c) < 2) { nx = c - cxo; gd += `M${f2(c)} -10V${-FRAME.y1}`; break; } }
        for (const o of live(S.texts || [])) { if (o === x) continue; if (Math.abs(o.p[1] - ny) < 1.5) { ny = o.p[1]; gd += `M10 ${f2(-ny)}H${FRAME.x1}`; break; } }
        x.p = [nx, ny]; U.guide = gd || null; U.txtSel = x.id; renderDraw(); renderOver(); } }
    else if (drag.target === 'tsq') {
      let y = drag.ty0 + (p[1] - drag.p0[1]); y = Math.max(CFG.board.y0 + 16, Math.min(CFG.board.y1 - 4, y));
      let best = null, bd = S.tsq.free ? r * .35 : r; for (const q of snapPoints()) { const d = Math.abs(q.p[1] - y); if (d < bd) { bd = d; best = q.p[1]; } }
      S.tsq.y = best != null ? best : S.tsq.free ? Math.round(y * 10) / 10 : Math.round(y * 2) / 2;
      if (S.tsq.free) { const sg = S.tsq.att === 'L' ? 1 : -1; let dx = drag.tdx0 + sg * (p[0] - drag.p0[0]); if (Math.abs(p[0] - drag.p0[0]) < 3 && !drag.tdx0) dx = 0; S.tsq.dx = Math.max(0, Math.min(80, Math.round(dx * 2) / 2)); if (S.tsq.dx && !U.tsqDxSaid) { U.tsqDxSaid = 1; info('หัวไม้ทีไม่ได้แนบขอบโต๊ะ', 'เส้นนอนจะไม่ขนานกันถ้าหัวไม้ทีหลุดจากขอบ ก่อนลากเส้นให้กด "⇤ แนบหัวไม้ทีกับขอบโต๊ะ" หรือลากกลับ'); } }
      U.start = null; renderTools(); renderOver();
    } else if (drag.target === 'sq') {
      let x = drag.sx0 + (p[0] - drag.p0[0]); const q = sqGeom(); const y0 = S.tsq.y; let best = null, bd = r;
      for (const s of snapPoints()) { if (s.p[1] < y0 - 0.01 || s.p[1] > y0 + q.b + 0.01) continue; const cands = [s.p[0], s.p[0] - q.s * q.a * (1 - (s.p[1] - y0) / q.b)]; for (const c of cands) { const d = Math.abs(c - x); if (d < bd) { bd = d; best = c; } } }
      S.sq.x = best != null ? best : Math.round(x * 2) / 2; U.start = null; renderTools(); renderOver();
    } else { const k = U.k || .3; U.view = { ...drag.v0, x: drag.v0.x - dx * k, y: drag.v0.y - dy * k }; applyView(); }
  });
  const up = e => {
    PT.delete(e.pointerId); if (!drag) return;
    if (drag.pinch) { if (PT.size < 2) { drag = null; renderAll(); } return; }
    const d = drag; drag = null;
    U.guide = null;
    if (d.moved && d.target === 'fence') { const F = U.fence || []; U.fence = null; if (F.length > 1) powerTrim(F); renderAll(); return; }
    if (d.target === 'fence') U.fence = null;
    if (d.moved) { if (d.target === 'win') { const W = U.win; U.win = null; if (W) { const n = winSel(W.a, W.b, e.shiftKey); if (S.tool === 'sel') { const L = ssObjs(); U.sel = L.length === 1 && L[0].txt == null ? L[0].id : null; } cmdEcho('', `${W.b[0] < W.a[0] ? 'Crossing (ตัดผ่าน)' : 'Window (หน้าต่าง)'}: พบ ${n} ชิ้น · เลือกอยู่ ${ssObjs().length} ชิ้น`); } renderAll(); return; } if (d.target === 'txt') { if (S.tool !== 'text') S.tool = 'text'; const x = txtObj(); if (x) { U.txtVal = x.txt; U.txtH = String(x.h); U.txtAl = x.al; U.txtPos = null; } bump(); return; } if (d.target !== 'pan') { save(); renderAll(); } else renderAll(); return; }
    if (d.warnEl && S.tool !== 'erase') { const id = d.warnEl.dataset.id; const o = [...S.lines, ...S.arcs, ...S.dims, ...(S.hatch || []), ...(S.bal || [])].find(x => x.id === id); if (o && o.err) toast(o.err.soft ? 'info' : 'warn', o.err.title, o.err.msg); return; }
    tap(d.p0, e);
  };
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !(drag && drag.moved)) xhDraw(toPaper(e)); else if (drag && drag.moved) xhDraw(null); }); svg.addEventListener('pointerleave', () => { xhDraw(null); if (U.trimPv) { U.trimPv = null; renderOver(); } });
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', e => { PT.delete(e.pointerId); drag = null; });
  svg.addEventListener('wheel', e => { e.preventDefault(); const q = toSvg(e); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, q[0], q[1]); renderOver(); }, { passive: false });
}
function tap(p, e) {
  if (S.finished) return; const r = snapR(e); const t = S.tool;
  if (U.moveS) { const S0 = TK.starts[0].p; moveOrigin([Math.round(p[0]) - S0[0], Math.round(p[1]) - S0[1]]); return; }
  if (t === 'cc') { ccTap(p, e); return; }
  if ((t === 'text' || t === 'sel' || !t || t === 'bal' || t === 'hatch') && inPL(p) && !hitText(p)) { openPL(); return; }
  if ((t === 'text' || t === 'sel' || !t) && p[0] >= TBLK.x0 && p[0] <= TBLK.x1 && p[1] >= TBLK.y0 && p[1] <= TBLK.y1 && !hitText(p)) { openTB(); return; }
  if (t === 'hatch') { doHatch(p); return; }
  if (t === 'bal') { if (!TK.asm) return; const q = [r05(p[0]), r05(p[1])]; if (!U.balP) { U.balP = [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; renderAll(); } else doBal(q); return; }
  if ((t === 'text' || t === 'sel' || !t) && hitText(p)) { const x = hitText(p); S.tool = 'text'; U.txtSel = x.id; U.txtVal = x.txt; U.txtH = String(x.h); U.txtAl = x.al; U.txtPos = null; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtTX'); if (i) i.focus(); }, 30); return; }
  if ((t === 'sel' || !t) && U.selOp === 'rot' && U.rotW === 'pick' && !U.rotC && selObj()) { const q = nearestSnap(p, r); U.rotC = q ? q.p : [r05(p[0]), r05(p[1])]; renderAll(); return; }
  if (t === 'sel' && U.selOp === 'extTo' && selObj()) { const src = selObj(); let bnd = null, bd = r * 1.1; for (const l of live(S.lines)) { if (l === src) continue; const d = segPt(p, l.a, l.b); if (d < bd) { bd = d; bnd = l; } } if (!bnd) { info('แตะเส้นขอบเขต', 'เส้นที่ต้องการให้ปลายเส้นวิ่งไปชน'); return; } extendTo(src, bnd); return; }
  if (!t || t === 'sel') { const o = pickObj(p, r * 1.1); if (o) { if (U.sel !== o.id) { U.extD = ''; U.extE = 'b'; U.selL = U.selR = U.selD = U.selA0 = U.selA1 = U.selRx = U.selRy = U.selRot = U.selPl = null; if (U.selOp === 'size' || o.rx && U.selOp) U.selOp = U.selOp === 'size' ? 'size' : null; } U.sel = o.id; if (!U.selOp) { if (e && e.shiftKey) ssAdd(o, true); else if (t === 'sel' || (e && (e.ctrlKey || e.metaKey))) ssAdd(o); else U.ss = [o.id]; } renderAll(); return; } if ((U.ss || []).length) { U.ss = []; U.sel = null; renderAll(); if (t !== 'sel') return; } if (t === 'sel') { U.sel = null; info('แตะบนเส้นที่ต้องการเลือก', 'เลือกแล้วกดชนิดเส้นที่ต้องการ'); renderAll(); return; } info('เลือกเครื่องมือก่อน', 'เริ่มจากเลือกดินสอ ชนิดเส้น แล้วเลือกไม้ทีจากแถบซ้าย · หรือแตะบนเส้นที่เขียนแล้วเพื่อเลือกและเปลี่ยนชนิดเส้น'); return; }
  const sn = nearestSnap(p, r);
  if (t === 'tsq' || t === 'sq45' || t === 'sq30') {
    if (t === 'tsq' && !S.tsq.att) { info('วางหัวไม้ทีก่อน', 'เลือกขอบโต๊ะที่จะให้หัวไม้ทีแนบ ในแถบด้านล่าง'); return; }
    if (U.pickStart === 'ref') { if (!sn) { info('แตะจุดอ้างอิงที่มีอยู่', 'เช่น จุด S ปลายเส้น มุมของภาพ หรือเครื่องหมาย'); return; } U.pickRefP = sn.p; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtOX'); if (i) i.focus(); }, 30); return; }
    if (U.pickStart) { pickAt(sn ? sn.p : aim(p, r).p); return; }
    if (sn) { const oe = onEdge(sn.p); if (oe) { if (!needPen()) return; setStart(sn.p, oe.e); return; }
      if (easy()) { if (!needPen()) return; const P = sn.p; autoPlace(P, U.edgePref || (t === 'tsq' ? 'tsq' : 'sqV')).then(() => startAt(P, U.edgePref)); return; }
      const en = edgeNear(p, r * 0.7); if (!en) { warn('tech', 'จุดนี้ไม่อยู่บนขอบเครื่องมือ', t === 'tsq' ? 'เลื่อนไม้ทีขึ้น-ลงให้ขอบบนผ่านจุดก่อน แล้วจึงแตะจุดบนขอบเพื่อลากเส้น (ห้ามลากเส้นนอนโดยไม่มีไม้ทีรองรับ)' : 'เลื่อนฉากบนไม้ทีให้ขอบสีส้มผ่านจุดก่อน ถ้าจุดอยู่ต่ำกว่าไม้ที ให้เลื่อนไม้ทีลงมาก่อน', { once: 'offedge' + S.n }); return; } }
    const en = edgeNear(p, r * 0.7); if (en) { if (!needPen()) return; setStart(en.q, en.e); return; }
    info('แตะจุดบนขอบเครื่องมือ', 'ขอบสีส้มคือขอบที่ใช้ลากเส้น ลากตัวเครื่องมือเพื่อเลื่อนตำแหน่ง');
    return;
  }
  if (t === 'lib') { U.libP = aim(p, r).p; renderAll(); return; }
  if (t === 'text') { U.txtSel = null; U.txtPos = aim(p, r).p; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtTX'); if (i) i.focus(); }, 30); return; }
  if (t === 'erase') { if (U.eraseMode === 'trim') trimAt(p, r * 1.1); else erase(p, r * 1.1); return; }
  if (t === 'match') { const o = pickObj(p, r * 1.1); if (!o) { info('แตะบนเส้น', ''); return; } if (!U.mSrc) { U.mSrc = o.id; renderAll(); return; } const src = [...S.lines, ...S.arcs, ...(S.ells || [])].find(x => x.id === U.mSrc && !x.del); if (!src) { U.mSrc = o.id; renderAll(); return; } if (o.id === src.id) return; matchProps(src, o); return; }
  if (t === 'ldr') { const L = U.ldr || (U.ldr = {}); if (!L.p || L.q) { if (L.q) { L.p = null; L.q = null; } let q = sn ? sn.p : null; if (!q) { let best = null, bd = r * 1.2; for (const l of liveV(S.lines)) { const d = segPt(p, l.a, l.b); if (d < bd) { bd = d; const u = nrm(sub(l.b, l.a)); best = add(l.a, mul(u, Math.max(0, Math.min(dist(l.a, l.b), dot(sub(p, l.a), u))))); } } for (const a of liveV(S.arcs)) { const d = Math.abs(dist(p, a.c) - a.r); if (d < bd) { bd = d; best = add(a.c, mul(nrm(sub(p, a.c)), a.r)); } } q = best; } if (!q && !U.ldrDot) { info('แตะบนเส้นของชิ้นงาน', 'หัวลูกศรต้องชี้ที่ขอบ เส้น หรือส่วนโค้งของชิ้นงาน (ถ้าชี้ในพื้นผิว ให้ติ๊ก "ปลายเป็นจุด")'); return; } L.p = (q || p).map(v => Math.round(v * 100) / 100); renderAll(); return; }
    L.q = aim(p, r, L.p).p; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtLT'); if (i) i.focus(); }, 30); return; }
  if (t === 'proj') { const q = aim(p, r).p; (S.guides ||= []).push(q); save(); renderAll(); return; }
  if (t === 'line') { const L = U.ln; if (!L.p) { if (!needPen()) return; L.p = aim(p, r).p; L.first = L.p; L.segs = []; U.hoverL = null; renderAll(); focusLn(); return; }
    const q = aim(p, r, L.p); U.hoverL = null; if (q.k && q.k !== 'grid' && dist(q.p, L.p) > .05) { lnTo(q.p); return; } if (q.k === 'grid' && !angList()) { if (dist(q.p, L.p) > .05) lnTo(q.p); return; } let a = nang(Math.atan2(p[1] - L.p[1], p[0] - L.p[0]) / D2R); if (angList()) { U.lnExact = false; U.mouse = p; a = lnHoverAng(); } const d = rStep(dot(sub(p, L.p), [Math.cos(a * D2R), Math.sin(a * D2R)])); if (d > 0) { L.ang = a; lnTo(lnPolar(d, a)); } return; }
  if (t === 'ell') { if (!sn) { info('จุดศูนย์กลางต้องเป็นจุดที่กำหนดไว้', 'แตะจุดตัดของเส้นศูนย์กลาง หรือทำเครื่องหมายด้วยบรรทัดสเกลก่อน'); return; } U.ell.c = sn.p; renderAll(); setTimeout(() => { const i = ROOT.querySelector(U.ell.mode === 'iso' ? '#dtER' : '#dtERx'); if (i) i.focus(); }, 30); return; }
  if (t === 'fil') { let best = null, bd = r * 1.2; for (const l of live(S.lines)) { const d = segPt(p, l.a, l.b); if (d < bd) { bd = d; best = l; } } if (!best) { info('แตะบนเส้นตรง', 'Fillet/Chamfer ใช้กับเส้นตรงสองเส้น'); return; } const F = U.fil; if (!F.l1) { F.l1 = { id: best.id, p }; renderAll(); return; } const l1 = S.lines.find(x => x.id === F.l1.id); if (!l1 || l1.del || l1 === best) { F.l1 = { id: best.id, p }; renderAll(); return; } doFil(l1, F.l1.p, best, p); return; }
  if (t === 'comp' && CNEED[U.comp.mode]) { if (!sn) { info('แตะจุดที่มีอยู่', 'ปลายเส้น จุดตัด จุดศูนย์กลาง หรือเครื่องหมายจากบรรทัดสเกล'); return; } const P = U.comp.pts || (U.comp.pts = []); if (P.length >= CNEED[U.comp.mode]) P.length = 0; P.push(sn.p); renderAll(); return; }
  if (t === 'comp') { if (!sn) { info('จุดศูนย์กลางต้องเป็นจุดที่กำหนดไว้', 'แตะจุดตัดของเส้นศูนย์กลาง หรือทำเครื่องหมายด้วยบรรทัดสเกลก่อน'); return; } U.comp.c = sn.p; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtR'); if (i) i.focus(); }, 30); return; }
  if (t === 'scale') { if (!sn) { info('แตะจุดอ้างอิง', 'เริ่มวัดจากจุดที่มีอยู่ เช่น จุด S มุมของเส้น หรือเครื่องหมาย'); return; } U.scaleRef = sn.p; renderAll(); setTimeout(() => { const i = ROOT.querySelector('#dtSD'); if (i) i.focus(); }, 30); return; }
  if (t === 'prot') { if (!sn) { info('แตะจุดยอดมุม', ''); return; } U.protRef = sn.p; renderAll(); return; }
  if (t === 'conn') { if (!sn) { info('แตะจุดที่มีอยู่', 'ขอบตรงต่อจุดใช้ลากผ่านจุดสองจุดที่วัดไว้แล้ว'); return; } doConn(sn.p); return; }
  if (t === 'dim') {
    if (S.kind === 'iso' && U.dimKind !== 'A') { U.dimKind = 'A'; U.dimPts = []; }
    if (U.dimKind === 'G') { let best = null, bd = r * 1.2; for (const l of live(S.lines)) { if (l.t === 'cons') continue; const d = segPt(p, l.a, l.b); if (d < bd) { bd = d; best = l; } } if (!best) { info('แตะบนเส้นที่เป็นด้านของมุม', ''); return; } const G = U.dimG || (U.dimG = { l: [] }); if (G.l.length >= 2) G.l = []; G.l.push({ id: best.id, p }); if (G.l.length === 2 && !angGeom()) { G.l = [G.l[1]]; info('สองเส้นนี้ขนานกัน', 'มุมต้องเกิดจากเส้นสองเส้นที่ตัดกัน'); } renderAll(); if (G.l.length === 2) setTimeout(() => { const i = ROOT.querySelector('#dtDV'); if (i) i.focus(); }, 30); return; }
    if (U.dimKind === 'LA') { let best = null, bd = r; for (const a of live(S.arcs)) { if (a.t === 'cons' || a.a1 - a.a0 >= 359.5) continue; const d = Math.abs(dist(p, a.c) - a.r); if (d < bd) { bd = d; best = a; } } if (!best) { info('แตะที่ส่วนโค้ง (ไม่ใช่วงกลมเต็มวง)', ''); return; } U.dimArc = best; renderAll(); return; }
    if (U.dimKind === 'D') { let best = null, bd = r; for (const a of live(S.arcs)) { if (a.t === 'cons') continue; const d = Math.abs(dist(p, a.c) - a.r); if (d < bd) { bd = d; best = a; } } if (!best) { info('แตะที่เส้นรอบวง', ''); return; } U.dimArc = best; renderAll(); return; }
    if (!sn) { info('แตะมุมหรือจุดตัดของเส้น', 'เส้นช่วย (Extension line) ต้องเริ่มจากจุดบนชิ้นงาน'); return; }
    const dm = U.dimMode || 'par';
    if (U.dimKind === 'A') { if (U.dimPts.length >= 2) U.dimPts = []; if (U.dimPts.length === 1 && dist(sn.p, U.dimPts[0]) < 0.05) return; U.dimPts.push(sn.p); U.dimFlip = null; U.dimAx = null;
      if (U.dimPts.length === 2 && !planAuto()) { U.dimPts = []; info('ภาพไอโซเมตริกบอกขนาดตามแนวแกนเท่านั้น', 'สองจุดนี้ไม่อยู่ในแนว 30° หรือแนวตั้ง ระยะเอียงแบบนี้ไม่ใช่ความยาวจริงของชิ้นงาน ให้แตะปลายสองข้างของขอบที่ขนานแกน', 'iso'); renderAll(); return; }
      renderAll(); if (U.dimPts.length === 2) setTimeout(() => { const i = ROOT.querySelector('#dtDV'); if (i) i.focus(); }, 30); return; }
    if (dm === 'one') { if (U.dimPts.length >= 2) U.dimPts = []; U.dimPts.push(sn.p); }
    else if (!U.dimBase) { U.dimBase = sn.p; U.dimPts = []; }
    else { if (dist(sn.p, U.dimBase) < 0.05) return; U.dimPts = [U.dimBase, sn.p]; }
    if (U.dimPts.length === 2) U.dimOff = String(autoOff());
    renderAll(); if (U.dimPts.length === 2) setTimeout(() => { const i = ROOT.querySelector('#dtDV'); if (i) i.focus(); }, 30); return;
  }
}

/* ---------------- assembly drawings: hatching, standard parts, balloons, parts list ---------------- */
const PATN = { gen: 'ทั่วไป/เหล็ก (General)', nm: 'อโลหะ/พลาสติก (Non-metal)', cu: 'ทองแดง/ทองเหลือง (Non-ferrous)' };
const PATI = { gen: '<svg viewBox="0 0 20 14" width="20" height="14"><path d="M0 14L14 0M6 14L20 0M-6 14L8 0" stroke="#222" stroke-width="1"/></svg>', nm: '<svg viewBox="0 0 20 14" width="20" height="14"><path d="M0 14L14 0M6 14L20 0M0 0l14 14M6 0l14 14" stroke="#222" stroke-width="1"/></svg>', cu: '<svg viewBox="0 0 20 14" width="20" height="14"><path d="M0 14L14 0M2 14L16 0M8 14L22 0M10 14L24 0" stroke="#222" stroke-width=".9"/></svg>' };
function matCat(m) { m = String(m || '').toUpperCase(); if (/CU|SN\d|BS|BC\d|BRONZE|BRASS|^AL|ZN/.test(m)) return 'cu'; if (/^(PA|PE|PP|PVC|POM|PTFE|ABS|NBR|PU|NYLON|RUBBER|WOOD)/.test(m)) return 'nm'; return 'fe'; }
function pip(p, polys) { let c = false; for (const pl of polys) for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { const a = pl[i], b = pl[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const plTop = n => TBLK.y1 + 7 * (n + 1);
function asmBuild(A, o) {
  const tr = q => [Math.round((q[0] + o[0]) * 100) / 100, Math.round((q[1] + o[1]) * 100) / 100]; const regs = [];
  const mean = pl => [pl.reduce((s, q) => s + q[0], 0) / pl.length, pl.reduce((s, q) => s + q[1], 0) / pl.length];
  for (const s of A.sec) { const P = s.polys.map(pl => pl.map(tr)); const outer = [], holes = [];
    P.forEach((pl, i) => { const m = mean(pl); const k = P.filter((q, j) => j !== i && pip(m, [q])).length; (k % 2 ? holes : outer).push(pl); });
    for (const ol of outer) regs.push({ id: 'r' + regs.length, comp: s.i, polys: [ol, ...holes.filter(h => pip(mean(h), [ol]))] }); }
  const edges = R => R.polys.flatMap(pl => pl.map((q, i) => [q, pl[(i + 1) % pl.length]]));
  const touch = (R1, R2) => { for (const [a, b] of edges(R1)) { const L = dist(a, b); if (L < .3) continue; const u = nrm(sub(b, a)); for (const [c, d] of edges(R2)) { if (Math.abs(crs(u, sub(c, a))) > .05 || Math.abs(crs(u, sub(d, a))) > .05) continue; const t0 = dot(sub(c, a), u), t1 = dot(sub(d, a), u); if (Math.min(L, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > .3) return true; } } return false; };
  const adj = []; for (let i = 0; i < regs.length; i++) for (let j = i + 1; j < regs.length; j++) if (regs[i].comp !== regs[j].comp && touch(regs[i], regs[j])) adj.push([regs[i].id, regs[j].id]);
  for (const R of regs) R.tp = regCentre(R);
  return { regs, adj, comps: A.comps.map(c => ({ ...c, bb: [c.bb[0] + o[0], c.bb[1] + o[1], c.bb[2] + o[0], c.bb[3] + o[1]] })), bal: A.bal.map(b => ({ ...b, p: tr(b.p) })) };
}
function shiftAsm(A, d) { for (const R of A.regs) { R.polys = R.polys.map(pl => pl.map(q => [q[0] + d[0], q[1] + d[1]])); R.tp = [R.tp[0] + d[0], R.tp[1] + d[1]]; } for (const c of A.comps) c.bb = [c.bb[0] + d[0], c.bb[1] + d[1], c.bb[2] + d[0], c.bb[3] + d[1]]; for (const b of A.bal) b.p = [b.p[0] + d[0], b.p[1] + d[1]]; }
function regCentre(R) { let y0 = 1e9, y1 = -1e9; for (const q of R.polys[0]) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (const f of [.5, .3, .7, .15, .85]) { const v = y0 + (y1 - y0) * f; const xs = []; for (const pl of R.polys) for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length]; if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b); if (xs.length >= 2) { let bi = 0; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > xs[bi + 1] - xs[bi]) bi = i; return [(xs[bi] + xs[bi + 1]) / 2, v]; } }
  return R.polys[0][0].slice(); }
const regOf = id => TK.asm && TK.asm.regs.find(R => R.id === id);
const regAt = p => TK.asm ? TK.asm.regs.find(R => pip(p, R.polys)) : null;
function compAt(p) { if (!TK.asm) return -1; const c0 = compAt0(p); if (c0 >= 0) return c0; for (const d of [.6, 1.2]) for (let k = 0; k < 8; k++) { const c = compAt0([p[0] + d * Math.cos(k * Math.PI / 4), p[1] + d * Math.sin(k * Math.PI / 4)]); if (c >= 0) return c; } return -1; }
function compAt0(p) { const R = regAt(p); if (R) return R.comp; let best = -1, ba = 1e9;
  TK.asm.comps.forEach((c, i) => { if (!c.nocut) return; const b = c.bb; if (p[0] >= b[0] - .2 && p[0] <= b[2] + .2 && p[1] >= b[1] - .2 && p[1] <= b[3] + .2) { const a = (b[2] - b[0]) * (b[3] - b[1]); if (a < ba) { ba = a; best = i; } } }); return best; }
function hatchSegs(polys, ang, sp, pat) {
  const out = []; const dirs = pat === 'nm' ? [ang, ang + 90] : [ang];
  for (const a of dirs) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); const P = polys.map(pl => pl.map(q => [q[0] * c + q[1] * s, -q[0] * s + q[1] * c]));
    let v0 = 1e9, v1 = -1e9; for (const pl of P) for (const q of pl) { v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
    const offs = pat === 'cu' ? [0, Math.min(.7, sp * .3)] : [0];
    for (let k = Math.ceil(v0 / sp) - 1; k * sp <= v1; k++) for (const d of offs) { const v = k * sp + d; if (v <= v0 + 1e-6 || v >= v1 - 1e-6) continue; const xs = [];
      for (const pl of P) for (let i = 0; i < pl.length; i++) { const A = pl[i], B = pl[(i + 1) % pl.length]; if ((A[1] > v) !== (B[1] > v)) xs.push(A[0] + (v - A[1]) / (B[1] - A[1]) * (B[0] - A[0])); }
      xs.sort((x, y) => x - y); for (let i = 0; i + 1 < xs.length; i += 2) { const t0 = xs[i], t1 = xs[i + 1]; if (t1 - t0 < .05) continue; out.push([[t0 * c - v * s, t0 * s + v * c], [t1 * c - v * s, t1 * s + v * c]]); } }
  }
  return out;
}
function regEdgeCov(R) { const cv = coverage(); let tot = 0, ok = 0;
  for (const pl of R.polys) for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length]; if (dist(a, b) < .3) continue; const u = nrm(sub(b, a));
    for (const e of TK.lines) { if (e.type === 'cen' || e.type === 'thin') continue; if (Math.abs(crs(e.u, u)) > .01 || Math.abs(crs(e.u, sub(a, e.a))) > .1) continue; const t0 = dot(sub(a, e.a), e.u), t1 = dot(sub(b, e.a), e.u); const lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(e.L, Math.max(t0, t1)); if (hi - lo < .3) continue; tot += hi - lo; ok += (hi - lo) * cv.map.get(e.id).fr; } }
  return tot ? ok / tot : 1; }
function adjOf(id) { return TK.asm.adj.filter(([i, j]) => i === id || j === id).map(([i, j]) => i === id ? j : i); }
function hatDefault(R) { const H = live(S.hatch).filter(h => !h.err); const same = H.find(h => h.comp === R.comp); if (same) return { pat: same.pat, ang: same.ang, sp: same.sp };
  const nb = adjOf(R.id).map(id => H.find(h => h.reg === id)).filter(Boolean); const cat = matCat(TK.asm.comps[R.comp].mat); const pat = cat === 'nm' ? 'nm' : 'gen';
  let w = 1e9, h0 = 1e9; for (const q of R.polys[0]) { } { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of R.polys[0]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } w = Math.min(x1 - x0, y1 - y0); }
  const sps = w < 8 ? [2, 1.5, 3] : [3, 2, 4];
  for (const sp of sps) for (const ang of [45, 135]) if (!nb.some(h => h.pat === pat && h.ang === ang && h.sp === sp)) return { pat, ang, sp };
  return { pat, ang: 45, sp: 2.5 }; }
function hatchErr(h) {
  if (h.pen !== '2H') return { cat: 'line', title: 'ลายตัดต้องเป็นเส้นบาง', msg: `ใช้ดินสอ ${h.pen} แต่ลายตัด (Hatching) เป็นเส้นเต็มบาง ต้องใช้ดินสอแข็ง 2H ให้บางกว่าเส้นขอบรูปชัดเจน` };
  const c = TK.asm.comps[h.comp]; const cat = matCat(c.mat);
  if (h.pat !== 'gen' && h.pat !== cat) return { cat: 'asm', title: 'ลายตัดไม่ตรงกับวัสดุ', msg: `${c.name} ทำจาก ${c.mat} (${cat === 'nm' ? 'อโลหะ/พลาสติก' : cat === 'cu' ? 'โลหะนอกกลุ่มเหล็ก' : 'เหล็ก/เหล็กกล้า'}) แต่เลือกลาย${PATN[h.pat]} · ใช้ลายทั่วไป (ISO 128-3) หรือลายของวัสดุนั้น` };
  const H = live(S.hatch).filter(x => x !== h && !x.err);
  const same = H.find(x => x.comp === h.comp && (x.pat !== h.pat || x.ang !== h.ang || x.sp !== h.sp));
  if (same) return { cat: 'asm', title: 'ชิ้นส่วนเดียวกันต้องใช้ลายตัดเหมือนกัน', msg: `${c.name} มีหลายพื้นที่ในภาพตัด ทุกพื้นที่ของชิ้นเดียวกันต้องใช้ลาย มุม และระยะห่างเดียวกัน (${same.ang}° ระยะ ${same.sp} mm) ผู้อ่านแบบจะรู้ว่าเป็นชิ้นเดียวกัน` };
  const nb = adjOf(h.reg).map(id => H.find(x => x.reg === id)).find(x => x && x.pat === h.pat && x.ang === h.ang && x.sp === h.sp);
  if (nb) return { cat: 'asm', title: 'ชิ้นส่วนที่ติดกันต้องใช้ลายตัดต่างกัน', msg: `พื้นที่นี้ติดกับ ${TK.asm.comps[nb.comp].name} ซึ่งใช้ลายเดียวกัน (${nb.ang}° ระยะ ${nb.sp} mm) ให้กลับทิศลาย (45° ↔ 135°) หรือเปลี่ยนระยะห่าง เพื่อแยกขอบเขตของแต่ละชิ้นให้เห็นชัด` };
  return null; }
function doHatch(p) {
  if (!TK.asm) { info('ลายตัดใช้กับงานภาพตัด/ภาพประกอบ', 'เลือกงานระดับภาพประกอบ (A) ในหน้าเลือกงาน'); return; }
  const R = regAt(p);
  if (!R) { const ci = compAt(p); if (ci >= 0) { const c = TK.asm.comps[ci]; warn('asm', 'ไม่ใส่ลายตัดที่ชิ้นส่วนนี้', `${c.name} เป็นชิ้นส่วนตันหรือชิ้นส่วนมาตรฐาน (เพลา สลัก โบลต์ นัต แหวน ลิ่ม) ตาม ISO 128-3 จะไม่แสดงเป็นภาพตัดตามแนวยาว จึงเขียนเป็นภาพปกติ ไม่ใส่ลายตัด`, { once: 'nocut' + ci + '_' + S.n }); return; } info('แตะภายในพื้นที่ผิวตัด', 'ลายตัดใส่เฉพาะเนื้อวัสดุที่ระนาบตัดผ่าน (พื้นที่ปิดที่มีเส้นขอบครบ)'); return; }
  const fr = regEdgeCov(R); if (fr < 0.9) { info('เขียนเส้นขอบพื้นที่นี้ให้ครบก่อน', `เส้นขอบรอบพื้นที่นี้มีแล้ว ${Math.round(fr * 100)}% ลายตัดต้องอยู่ในพื้นที่ปิดที่มีเส้นเต็มหนาล้อมรอบ`); return; }
  if (live(S.hatch).some(h => h.reg === R.id)) { info('พื้นที่นี้มีลายตัดแล้ว', 'ถ้าต้องการเปลี่ยน ใช้ยางลบแตะในพื้นที่เพื่อลบลายเดิมก่อน'); return; }
  if (easy()) S.pencil = '2H'; if (!S.pencil) { info('เลือกดินสอก่อน', 'ลายตัดใช้ดินสอ 2H'); return; }
  const H = easy() && U.hatAuto !== false ? hatDefault(R) : (U.hat || { pat: 'gen', ang: 45, sp: 3 });
  const h = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), reg: R.id, comp: R.comp, pat: H.pat, ang: H.ang, sp: H.sp, pen: S.pencil, tp: R.tp.slice(), at: S.n, err: null };
  const e = hatchErr(h); if (e) { h.err = e; warn(e.cat, e.title, e.msg); } else if (S.mode === 'tut') good('ใส่ลายตัดแล้ว ✓', `${TK.asm.comps[R.comp].name} · ${PATN[h.pat].split(' (')[0]} ${h.ang}° ระยะห่าง ${h.sp} mm`);
  S.hatch.push(h); S.order.push(h.id); bump(); }
/* standard parts library */
const LIBN = { pin: 'สลักหัว (Head pin)', bolt: 'โบลต์หกเหลี่ยม (Hex bolt)', nut: 'นัตหกเหลี่ยม (Hex nut)', wsh: 'แหวนอีแปะ (Washer)', brg: 'ตลับลูกปืน (Ball bearing)' };
const LIBF = { pin: [['d', 'Ø ก้าน d'], ['L', 'ยาวก้าน L'], ['dk', 'Ø หัว'], ['k', 'หนาหัว k']], bolt: [['d', 'ขนาด M (d)'], ['L', 'ยาว L'], ['s', 'ปากประแจ s'], ['k', 'หนาหัว k'], ['b', 'ยาวเกลียว b']], nut: [['d', 'ขนาด M (d)'], ['s', 'ปากประแจ s'], ['m', 'หนา m']], wsh: [['d2', 'Ø นอก d2'], ['d1', 'Ø ใน d1'], ['h', 'หนา h']], brg: [['d', 'Ø ใน d'], ['D', 'Ø นอก D'], ['B', 'กว้าง B']] };
const LIBANCH = { pin: 'ใต้หัวสลัก (บนแนวแกน)', bolt: 'ใต้หัวโบลต์ (บนแนวแกน)', nut: 'ผิวนัตด้านที่แนบชิ้นงาน (บนแนวแกน)', wsh: 'ผิวแหวนด้านที่แนบชิ้นงาน (บนแนวแกน)', brg: 'ผิวด้านข้างของตลับลูกปืน (บนแนวแกน)' };
const r05 = v => Math.round(v * 2) / 2;
function libDefaults(type, d, keep) { const o = { type, ang: keep ? keep.ang : 0, cen: keep ? keep.cen : true };
  if (type === 'pin') Object.assign(o, { d, L: 5 * d, dk: r05(1.6 * d), k: r05(.4 * d) }); else if (type === 'bolt') Object.assign(o, { d, L: 4 * d, s: r05(1.5 * d), k: r05(.7 * d), b: 2 * d + 6 }); else if (type === 'nut') Object.assign(o, { d, s: r05(1.5 * d), m: r05(.8 * d) }); else if (type === 'wsh') Object.assign(o, { d2: 2 * d, d1: d + 1, h: r05(.2 * d) || .5 }); else Object.assign(o, { d: 20, D: 47, B: 14 });
  for (const k in o) if (typeof o[k] === 'number' && k !== 'ang') o[k] = String(o[k]); return o; }
function libGeom(L, P) { const u = [Math.cos(L.ang * D2R), Math.sin(L.ang * D2R)], n = [-u[1], u[0]]; const q = (s, t) => [Math.round((P[0] + u[0] * s + n[0] * t) * 1000) / 1000, Math.round((P[1] + u[1] * s + n[1] * t) * 1000) / 1000];
  const v = k => num(L[k]) || 0; const out = [], arcs = []; const ln = (s0, t0, s1, t1, t = 'vis') => out.push({ a: q(s0, t0), b: q(s1, t1), t }); let s0 = 0, s1 = 0;
  const hex = (a, b, s) => { const e = s * 2 / Math.sqrt(3); for (const t of [-e / 2, -e / 4, e / 4, e / 2]) ln(a, t, b, t); ln(a, -e / 2, a, e / 2); ln(b, -e / 2, b, e / 2); };
  if (L.type === 'pin') { const d = v('d'), l = v('L'), dk = v('dk'), k = v('k'); ln(-k, -dk / 2, -k, dk / 2); ln(-k, dk / 2, 0, dk / 2); ln(-k, -dk / 2, 0, -dk / 2); ln(0, -dk / 2, 0, dk / 2); ln(0, d / 2, l, d / 2); ln(0, -d / 2, l, -d / 2); ln(l, -d / 2, l, d / 2); s0 = -k; s1 = l; }
  else if (L.type === 'bolt') { const d = v('d'), l = v('L'), s = v('s'), k = v('k'), b = Math.min(v('b'), l); hex(-k, 0, s); ln(0, d / 2, l, d / 2); ln(0, -d / 2, l, -d / 2); ln(l, -d / 2, l, d / 2); if (b > 0 && b < l) ln(l - b, -d / 2, l - b, d / 2); if (b > 0) { ln(l - b, .425 * d, l, .425 * d, 'thin'); ln(l - b, -.425 * d, l, -.425 * d, 'thin'); } s0 = -k; s1 = l; }
  else if (L.type === 'nut') { const m = v('m'); hex(0, m, v('s')); s0 = 0; s1 = m; }
  else if (L.type === 'wsh') { const h = v('h'), d2 = v('d2'); ln(0, -d2 / 2, 0, d2 / 2); ln(h, -d2 / 2, h, d2 / 2); ln(0, d2 / 2, h, d2 / 2); ln(0, -d2 / 2, h, -d2 / 2); s0 = 0; s1 = h; }
  else { const d = v('d'), D = v('D'), B = v('B'); for (const sg of [-1, 1]) { ln(0, sg * d / 2, B, sg * d / 2); ln(0, sg * D / 2, B, sg * D / 2); ln(0, sg * d / 2, 0, sg * D / 2); ln(B, sg * d / 2, B, sg * D / 2); arcs.push({ c: q(B / 2, sg * (d + D) / 4), r: Math.round((D - d) / 4 * .6 * 100) / 100, t: 'vis' }); } s0 = 0; s1 = B; }
  if (L.cen !== false) out.push({ a: q(s0 - 3, 0), b: q(s1 + 3, 0), t: 'cen' });
  return { lines: out, arcs }; }
function placeLib() { const L = U.lib, P = U.libP; if (!L || !P) return; const G = libGeom(L, P); if (!G.lines.length) return;
  const bad = Object.entries(L).some(([k, v]) => !['type', 'ang', 'cen'].includes(k) && !(num(v) > 0)); if (bad) { info('ใส่ขนาดให้ครบ', 'ทุกช่องต้องเป็นตัวเลขมากกว่า 0 (mm)'); return; }
  const id = 'g' + Date.now().toString(36); const keep = { lt: S.lt, pen: S.pencil }; S.once.firstReal = 1; S.once.arcFirst = 1; const e0 = { ...S.err };
  for (const g of G.lines) { S.lt = g.t; S.pencil = CFG.pencil[g.t]; const l = addLine(g.a, g.b, 'lib'); l.lib = id; }
  for (const a of G.arcs) { const o = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), c: a.c, r: a.r, a0: 0, a1: 360, t: 'vis', pen: 'HB', at: S.n, err: null, lib: id }; const r2 = checkArc(o.c, o.r, 0, 360, 'vis'); if (r2) { o.err = geomMsg(r2, 'vis'); warn(o.err.cat, o.err.title, o.err.msg); } S.arcs.push(o); S.order.push(o.id); }
  S.lt = keep.lt; S.pencil = keep.pen; (S.libs ||= []).push({ id, type: L.type, p: P.slice() }); U.libP = null;
  const all = [...S.lines, ...S.arcs].filter(x => x.lib === id); const soft = all.filter(x => x.err && x.err.soft).length, hard = all.filter(x => x.err && !x.err.soft).length;
  if (hard) info('วางชิ้นส่วนแล้ว แต่บางเส้นไม่ตรงแบบ', 'ตรวจขนาด ทิศ และจุดวางกับแบบ ถ้าวางผิดตำแหน่ง กด "↶ เอาชิ้นล่าสุดออก" แล้ววางใหม่');
  else if (soft) toast('info', 'วาง' + LIBN[L.type].split(' (')[0] + 'แล้ว · เหลือตัดส่วนที่ถูกบัง', `มี ${soft} เส้นที่ยาวเกินแบบ (สีส้ม) เพราะถูกชิ้นส่วนอื่นบัง ใช้ ✂ ตัดเส้นเกิน (Trim) ตัดออก`);
  else good('วาง' + LIBN[L.type].split(' (')[0] + 'แล้ว ✓', 'ทุกเส้นตรงตามแบบ'); bump(); }
function undoLib() { const g = (S.libs || []).pop(); if (!g) return; for (const x of [...S.lines, ...S.arcs]) if (x.lib === g.id) x.del = true; info('เอาชิ้นส่วนล่าสุดออกแล้ว', ''); bump(); }
/* balloons */
const nrmName = s => String(s || '').toLowerCase().replace(/[\s()\[\]·.,:;\-_/×x]/g, '');
function nameOk(row, c) { const r = nrmName(row); if (r.length < 2) return false; const th = nrmName(c.name.split(' (')[0]), en = nrmName((/\(([^)]+)\)/.exec(c.name) || [])[1] || ''), full = nrmName(c.name); return r === full || r.includes(th) || (en.length > 2 && r.includes(en)) || (r.length >= 3 && full.includes(r)); }
function rowOf(ci) { const c = TK.asm.comps[ci]; const i = (S.plist || []).findIndex(r => nameOk(r.name, c)); return i >= 0 ? String(i + 1) : null; }
function nextBalN() { const used = new Set(live(S.bal || []).map(b => b.n)); for (let i = 1; i < 99; i++) if (!used.has(String(i))) return String(i); return '1'; }
function balEdge(b) { const u = nrm(sub(b.p, b.bc)); return add(b.bc, mul(u, b.r)); }
function balErr(b) { const ci = compAt(b.p); const O = live(S.bal).filter(x => x !== b && !x.err);
  if (ci < 0) return { cat: 'asm', title: 'เส้นชี้ไม่ได้ชี้ที่ชิ้นส่วน', msg: 'ปลายเส้นชี้ (จุดดำ) ต้องอยู่ภายในเนื้อของชิ้นส่วนที่ต้องการบอกหมายเลข ไม่ใช่บนเส้นขอบหรือพื้นที่ว่าง' };
  if (O.some(x => x.n === b.n)) return { cat: 'asm', title: 'หมายเลขบอลลูนซ้ำ', msg: `หมายเลข ${b.n} ใช้ไปแล้ว ชิ้นส่วนแต่ละรายการมีหมายเลขเดียว` };
  if (O.some(x => compAt(x.p) === ci)) return { cat: 'asm', title: 'ชิ้นส่วนนี้มีบอลลูนแล้ว', msg: `${TK.asm.comps[ci].name} มีบอลลูนแล้ว ชิ้นส่วนที่เหมือนกันหลายชิ้นใช้บอลลูนเดียว แล้วใส่จำนวนในตารางรายการชิ้นส่วน` };
  const exp = rowOf(ci); if (exp && exp !== b.n) return { cat: 'asm', title: 'หมายเลขไม่ตรงกับตารางรายการชิ้นส่วน', msg: `ในตารางรายการ ${TK.asm.comps[ci].name} อยู่ลำดับที่ ${exp} หมายเลขบอลลูนต้องตรงกับลำดับในตาราง` };
  return null; }
function doBal(c) { const r = (num(U.balD || '10') || 10) / 2; const n = String(U.balN || nextBalN()).trim(); if (!n) { info('ใส่หมายเลขบอลลูน', ''); return; }
  if (dist(U.balP, c) < r + 4) { info('วางวงกลมให้ห่างจากจุดชี้มากขึ้น', 'เส้นชี้ (Leader) ควรยาวพอและไม่ทับรายละเอียดของภาพ'); return; }
  if (!S.pencil || easy()) S.pencil = '2H';
  const b = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), p: U.balP.slice(), bc: [r05(c[0]), r05(c[1])], n, r, pen: S.pencil, tp: [r05(c[0]), r05(c[1])], at: S.n, err: null };
  const e = balErr(b); if (e) { b.err = e; warn(e.cat, e.title, e.msg); } else if (S.mode === 'tut') good(`วางบอลลูนหมายเลข ${n} แล้ว ✓`, TK.asm.comps[compAt(b.p)].name);
  const u = sub(b.p, b.bc); const ang = nang(Math.atan2(u[1], u[0]) / D2R) % 180; if (!e && (ang < 3 || ang > 177 || Math.abs(ang - 90) < 3)) toast('info', 'แนะนำ: เส้นชี้ควรเอียง', 'เส้นชี้ของบอลลูนไม่ควรเป็นแนวนอนหรือแนวตั้งพอดี และไม่ควรขนานกับลายตัด จะได้แยกออกจากเส้นของภาพได้ง่าย');
  S.bal.push(b); S.order.push(b.id); U.balP = null; U.balN = nextBalN(); bump(); }
function balSVG(b) { const e = balEdge(b); const c = b.err ? ' bad' : ''; const h = Math.min(5, b.r * 1.0);
  return `<circle class="bdot${c}" cx="${f2(b.p[0])}" cy="${f2(-b.p[1])}" r=".6"/><path class="ln t-thin p-2H${c}" d="M${P(b.p)}L${P(e)}"/><circle class="ln t-thin p-2H${c}" cx="${f2(b.bc[0])}" cy="${f2(-b.bc[1])}" r="${f2(b.r)}"/><text class="ltr${c}" x="${f2(b.bc[0])}" y="${f2(-b.bc[1] + h / 2)}" style="font-size:${f2(h * 1.42)}px" text-anchor="middle">${esc(b.n)}</text>`; }
/* parts list (above the title block, ISO 7573: header at the bottom, items numbered upward) */
function plRows() { return Math.max(TK.asm ? TK.asm.comps.length : 0, (S.plist || []).length); }
function plSVG() { if (!TK.asm) return ''; const n = plRows(), x0 = TBLK.x0, x1 = TBLK.x1, y0 = TBLK.y1, rh = 7, top = y0 + rh * (n + 1); const C = [x0 + 10, x0 + 70, x0 + 82];
  let s = `<g class="plist"><rect class="tbl" x="${x0}" y="${-top}" width="${x1 - x0}" height="${rh * (n + 1)}" fill="#fff" fill-opacity=".01"/><path class="tbl" d="${Array.from({ length: n }, (_, i) => `M${x0} ${-(y0 + rh * (i + 1))}H${x1}`).join('')}${C.map(x => `M${x} ${-y0}V${-top}`).join('')}"/>`;
  const T = (x, y, t, k, a) => `<text class="tbt${k ? ' ' + k : ''}" x="${f2(x)}" y="${f2(-y)}"${a ? ' text-anchor="middle"' : ''}>${esc(t)}</text>`;
  s += T(x0 + 5, y0 + 2.6, 'ลำดับ', '', 1) + T(C[0] + 1.5, y0 + 2.6, 'ชื่อชิ้นส่วน (Part name)') + T((C[1] + C[2]) / 2, y0 + 2.6, 'จำนวน', '', 1) + T(C[2] + 1.5, y0 + 2.6, 'วัสดุ (Material)');
  for (let i = 0; i < n; i++) { const r = (S.plist || [])[i] || {}; const y = y0 + rh * (i + 1) + 2.3; s += T(x0 + 5, y, String(i + 1), 'b tsm', 1); if (r.name) s += T(C[0] + 1.5, y, r.name, 'b tsm'); if (r.qty) s += T((C[1] + C[2]) / 2, y, r.qty, 'b tsm', 1); if (r.mat) s += T(C[2] + 1.5, y, r.mat, 'b tsm'); }
  s += `<text class="tbhint" x="${x1}" y="${f2(-top - 1.2)}" text-anchor="end">แตะตารางรายการชิ้นส่วนเพื่อแก้ไข ✎</text></g>`; return s; }
const inPL = p => TK.asm && p[0] >= TBLK.x0 && p[0] <= TBLK.x1 && p[1] > TBLK.y1 && p[1] <= plTop(plRows());
function openPL() { if (!TK.asm) return; const m = ROOT.querySelector('#dtPL'); let rows = Array.from({ length: plRows() }, (_, i) => ({ name: '', qty: '', mat: '', ...((S.plist || [])[i] || {}) }));
  const draw = () => { m.querySelector('.box').innerHTML = `<h2>ตารางรายการชิ้นส่วน (Parts list)</h2><p class="en" style="margin:0 0 8px">ISO 7573: ตารางอยู่เหนือตารางรายการ หัวตารางอยู่ล่างสุด ลำดับที่ 1 อยู่แถวล่างแล้วเรียงขึ้นด้านบน · หมายเลขบอลลูนต้องตรงกับลำดับในตาราง · ชิ้นที่เหมือนกันหลายชิ้นเขียนแถวเดียวแล้วใส่จำนวน</p><table class="pltab"><thead><tr><th>ลำดับ</th><th>ชื่อชิ้นส่วน (Part name)</th><th>จำนวน</th><th>วัสดุ (Material)</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="n">${i + 1}</td><td><input data-pl="name" data-i="${i}" maxlength="40" value="${esc(r.name)}"></td><td><input data-pl="qty" data-i="${i}" inputmode="numeric" maxlength="4" value="${esc(r.qty)}" style="width:4em"></td><td><input data-pl="mat" data-i="${i}" maxlength="16" value="${esc(r.mat)}" style="width:7em"></td><td><button class="ghostb" data-pldel="${i}" aria-label="ลบแถว ${i + 1}">✕</button></td></tr>`).join('')}</tbody></table><div class="row" style="margin-top:10px"><button class="ghostb" data-pladd>+ เพิ่มแถว</button>${easy() ? '<button class="ghostb" data-plfill>📝 กรอกตามใบงานให้ (โหมดฝึก)</button>' : ''}<button class="big" data-plsave>บันทึก ✓</button><button class="ghostb" data-close>ยกเลิก</button></div>`; };
  const grab = () => m.querySelectorAll('[data-pl]').forEach(i => { rows[+i.dataset.i][i.dataset.pl] = i.value.trim(); });
  draw(); m.hidden = false;
  m.onclick = e => { const b = e.target.closest('button'); if (e.target === m || (b && b.dataset.close != null)) { m.hidden = true; return; } if (!b) return; grab();
    if (b.dataset.pladd != null) { rows.push({ name: '', qty: '', mat: '' }); draw(); return; }
    if (b.dataset.pldel != null) { rows.splice(+b.dataset.pldel, 1); draw(); return; }
    if (b.dataset.plfill != null) { rows = TK.asm.comps.map(c => ({ name: c.name, qty: String(c.qty), mat: c.mat })); draw(); return; }
    if (b.dataset.plsave != null) { while (rows.length && !rows.at(-1).name && !rows.at(-1).qty && !rows.at(-1).mat) rows.pop(); S.plist = rows.map(r => ({ name: r.name.slice(0, 40), qty: r.qty.slice(0, 4), mat: r.mat.slice(0, 16) }));
      for (const x of live(S.bal)) { if (x.err && !/หมายเลขไม่ตรง/.test(x.err.title)) continue; x.err = null; x.err = balErr(x); }
      m.hidden = true; bump(); const st = plStatus(); if (st.missing.length) info('บันทึกตารางแล้ว', 'ยังไม่ครบ: ' + st.missing.join(', ')); else good('บันทึกตารางรายการชิ้นส่วนแล้ว ✓', 'ชื่อ จำนวน และวัสดุครบตามใบงาน'); } };
  setTimeout(() => { const i = m.querySelector('[data-pl=name]'); if (i) i.focus(); }, 30); }
/* assembly status & rubric (20 pts: hatching 10, balloons 5, parts list 5, −1 per mistake) */
function hatchStatus() { const R = TK.asm.regs; const H = live(S.hatch).filter(h => !h.err); const ok = R.filter(r => H.some(h => h.reg === r.id)).length; return { ok, n: R.length, pts: R.length ? 10 * ok / R.length : 10 }; }
function plStatus() { const C = TK.asm.comps, rows = S.plist || []; let sc = 0; const missing = [], probs = []; const used = new Set();
  C.forEach((c, i) => { const j = rows.findIndex((r, k) => !used.has(k) && nameOk(r.name, c)); if (j < 0) { missing.push('ชื่อ ' + c.name.split(' (')[0]); return; } used.add(j); const r = rows[j]; let v = .5; if (parseInt(r.qty, 10) === c.qty) v += .25; else probs.push(`จำนวน${c.name.split(' (')[0]}ควรเป็น ${c.qty}`); if (nrmName(r.mat) === nrmName(c.mat)) v += .25; else probs.push(`วัสดุ${c.name.split(' (')[0]}ควรเป็น ${c.mat}`); sc += v; });
  const extra = rows.filter((r, k) => !used.has(k) && (r.name || r.qty || r.mat)).length; if (extra) probs.push(`มีแถวที่ไม่ตรงกับชิ้นส่วนใด ${extra} แถว`);
  const pts = Math.max(0, 5 * sc / C.length - extra * .5); if (probs.length) missing.push(...probs.slice(0, 2)); return { pts, missing, probs }; }
function balStatus() { const C = TK.asm.comps; const B = live(S.bal).filter(b => !b.err); let ok = 0; const missing = [], probs = [];
  C.forEach((c, i) => { const b = B.find(x => compAt(x.p) === i); if (!b) { missing.push('บอลลูน ' + c.name.split(' (')[0]); return; } const exp = rowOf(i); if (exp && exp !== b.n) { probs.push(`บอลลูน ${b.n} ไม่ตรงลำดับ ${exp} ในตาราง`); ok += .5; } else if (!exp) { ok += .5; probs.push(`${c.name.split(' (')[0]} ยังไม่มีในตารางรายการ`); } else ok++; });
  let q = 0; if (B.length >= 2) { const al = B.every(b => B.some(o => o !== b && (Math.abs(o.bc[0] - b.bc[0]) < 1.2 || Math.abs(o.bc[1] - b.bc[1]) < 1.2))); if (al) q++; else probs.push('บอลลูนควรเรียงเป็นแนวเดียวกัน (แนวนอนหรือแนวตั้ง)'); }
  const over = B.filter(b => Object.values(TK.views).some(v => b.bc[0] + b.r > v.box[0] && b.bc[0] - b.r < v.box[2] && b.bc[1] + b.r > v.box[1] && b.bc[1] - b.r < v.box[3])); if (B.length && !over.length) q++; else if (over.length) probs.push(`บอลลูน ${over.map(b => b.n).join(', ')} ทับภาพ ควรวางนอกภาพ`);
  return { pts: 3 * ok / C.length + q, missing, probs }; }
function asmStatus() { if (!TK.asm) return null; const H = hatchStatus(), B = balStatus(), L = plStatus(); const missing = [];
  if (H.ok < H.n) missing.push(`ลายตัดอีก ${H.n - H.ok} พื้นที่`); if (L.missing.length) missing.push('ตารางรายการชิ้นส่วน'); if (B.missing.length) missing.push(...B.missing);
  const pts = Math.max(0, Math.round((H.pts + B.pts + L.pts - (S.err.asm || 0)) * 10) / 10); return { H, B, L, missing, pts }; }
function ensureS() { if (!S) return; ensureLayers(); S.guides ||= []; if (S.tsq.free == null) S.tsq.free = true; S.tsq.dx ||= 0; S.ells ||= []; S.paper ||= 'A4L'; S.hatch ||= []; S.bal ||= []; S.plist ||= []; S.libs ||= []; if (S.err.asm == null) S.err.asm = 0; }
function badObjs() { return [...live(S.lines), ...live(S.arcs), ...live(S.ells || []), ...live(S.dims), ...live(S.hatch || []), ...live(S.bal || [])].filter(o => o.err); }

/* ---------------- paper size, fullscreen, floating worksheet, toolbar position ---------------- */
function setPaper(k) { if (!S || !PAPERS[k]) return; LS.set('dt-paper', k); ST.paper = k; if (k === S.paper) return;
  const oS = TK.starts[0].p.slice(), oTB = { ...TBLK }, oTop = TK.asm ? plTop(plRows()) : TBLK.y1;
  const inTB = b => b[0] >= oTB.x0 - .5 && b[1] >= oTB.y0 - .5 && b[3] <= oTop + 1;
  const tbT = new Set(live(S.texts || []).filter(x => inTB(textBox(x))).map(x => x.id));
  S.paper = k; const T2 = buildTask(S.code, S.kind, S.off); const d = sub(T2.starts[0].p, oS);
  const mv = q => q && [q[0] + d[0], q[1] + d[1]];
  for (const x of S.texts || []) x.p = tbT.has(x.id) ? [x.p[0] + TBLK.x0 - oTB.x0, x.p[1]] : mv(x.p);
  for (const l of S.lines) { l.a = mv(l.a); l.b = mv(l.b); } for (const a of S.arcs) a.c = mv(a.c); for (const e of S.ells || []) e.c = mv(e.c); for (const m of S.marks) m.p = mv(m.p); for (const x of S.dims) { if (x.p1) { x.p1 = mv(x.p1); x.p2 = mv(x.p2); } if (x.c) x.c = mv(x.c); if (x.q) { x.p = mv(x.p); x.q = mv(x.q); } if (x.tp) x.tp = mv(x.tp); }
  for (const b of S.bal || []) { b.p = mv(b.p); b.bc = mv(b.bc); b.tp = mv(b.tp); } for (const h of S.hatch || []) h.tp = mv(h.tp); for (const g of S.libs || []) g.p = mv(g.p);
  TK = T2; S.tsq.y = Math.min(S.tsq.y + d[1], CFG.board.y1 - 4); S.sq.x = Math.min(Math.max(S.sq.x + d[0], 20), CFG.paper.w - 20); if (U.lastEnd) U.lastEnd = mv(U.lastEnd);
  Object.assign(U, { start: null, connA: null, dimPts: [], dimArc: null, dimBase: null, scaleRef: null, protRef: null, moved: null, balP: null, libP: null });
  SNAPV = -1; fitPaper(); renderStatic(); bump(); syncZoomBar();
  const why = fitsFrame(layoutBox(TK)); if (why.length) info('รูปล้นพื้นที่กระดาษ ' + PAPERS[k].n, why.join(' · ') + ' · ลองกระดาษใหญ่ขึ้น หรือกด 📍S ย้ายจุดเริ่ม');
  else good('เปลี่ยนเป็นกระดาษ ' + PAPERS[k].n + ' ✓', 'จัดรูปไว้กลางพื้นที่เขียนแบบ เส้นที่เขียนแล้วย้ายตามไปด้วย · กรอบห่างขอบ 10 mm ตารางรายการอยู่มุมขวาล่าง (ISO 5457)'); }
function syncZoomBar() { const z = ROOT.querySelector('.dt-zoom'); if (!z) return; const sel = z.querySelector('[data-paper]'); if (sel && S) sel.value = S.paper || 'A4L';
  const set = (k, v) => { const b = z.querySelector(`[data-z=${k}]`); if (b) b.setAttribute('aria-pressed', !!v); }; set('fs', ROOT.classList.contains('fs')); set('sheet', !!U.sheet); set('tbpos', ROOT.classList.contains('tbtop')); set('grid', U.grid); }
function relayout() { setTimeout(() => { applyView(); renderAll(); }, 60); setTimeout(applyView, 300); }
// phones: fullscreen locks landscape (Android); where locking is impossible (iPhone) a hint asks to rotate
function isPhone() { return !!(window.matchMedia && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600); }
function lockLand() { try { if (isPhone() && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').then(() => setTimeout(refit, 250), () => { }); } catch (e) { } }
function unlockLand() { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { } }
function refit() { if (!svg) return; try { fitView(); } catch (e) { } applyView(); renderAll(); }
function rotHint() { let d = ROOT.querySelector('.dt-rot'); if (!d) { d = document.createElement('div'); d.className = 'dt-rot'; d.innerHTML = '<div class="ic">📱↻</div><b>หมุนโทรศัพท์เป็นแนวนอน</b><span>กระดาษจะเต็มจอ เขียนได้ง่ายขึ้น<br>ถ้าหน้าจอไม่หมุน ให้ปิด "ล็อกการหมุนหน้าจอ" ก่อน</span><button type="button">ใช้แนวตั้งต่อ</button>'; d.querySelector('button').onclick = () => ROOT.classList.add('rotok'); ROOT.appendChild(d); } ROOT.classList.remove('rotok'); }
function toggleFS(on) { if (on == null) on = !ROOT.classList.contains('fs'); if (on && !ROOT.classList.contains('fs')) { U.tbWas = ROOT.classList.contains('tbtop'); ROOT.classList.add('tbtop'); } if (!on && ROOT.classList.contains('fs') && !U.tbWas) ROOT.classList.remove('tbtop'); ROOT.classList.toggle('fs', on);
  try { if (on && !document.fullscreenElement) { const f = ROOT.requestFullscreen || ROOT.webkitRequestFullscreen; if (f) { const r = f.call(ROOT); if (r && r.then) r.then(lockLand, () => { }); else lockLand(); } } else if (!on) { unlockLand(); if (document.fullscreenElement) document.exitFullscreen(); } } catch (e) { }
  document.documentElement.classList.toggle('dtfs', on); if (on && isPhone()) rotHint();
  if (on) { ROOT.querySelector('.dt-side').classList.remove('open'); info('โหมดเต็มจอ ⛶', 'เครื่องมือทั้งหมดย้ายไว้แถบด้านบน · กด 📄 ใบงาน เพื่อเปิด/ซ่อนใบงานแบบหน้าต่างลอย · กด ⛶ อีกครั้ง (หรือ Esc) เพื่อออก'); }
  syncZoomBar(); setTimeout(() => { fitPaper(); renderAll(); }, 150); }
const TOOLV = ['show', 'faint', 'hide'];
function applyToolVis() { ROOT.classList.toggle('tfaint', U.toolVis === 'faint'); ROOT.classList.toggle('thide', U.toolVis === 'hide'); const b = ROOT.querySelector('[data-z=tools]'); if (b) { b.setAttribute('aria-pressed', U.toolVis !== 'show'); b.querySelector('small').textContent = U.toolVis === 'show' ? 'เครื่องมือ' : U.toolVis === 'faint' ? 'โปร่งใส' : 'ซ่อนอยู่'; } }
function cycleTools() { U.toolVis = TOOLV[(TOOLV.indexOf(U.toolVis || 'show') + 1) % 3]; applyToolVis(); info(U.toolVis === 'show' ? 'แสดงเครื่องมือตามปกติ' : U.toolVis === 'faint' ? 'เครื่องมือโปร่งใส' : 'ซ่อนไม้ที ฉาก และเครื่องมืออื่นแล้ว', U.toolVis === 'show' ? '' : U.toolVis === 'faint' ? 'มองเห็นงานใต้ไม้ทีได้ และยังลากเครื่องมือได้ · กด 👁 อีกครั้งเพื่อซ่อน' : 'ยังเขียนต่อได้ เครื่องมือยังวางอยู่ที่เดิมแต่มองไม่เห็น · กด 👁 อีกครั้งเพื่อแสดง'); }
function toggleLayers(force) { const m = ROOT.querySelector('#dtLay'); m.hidden = force != null ? !force : !m.hidden; if (!m.hidden) renderLayers(); }
function renderLayers() { const m = ROOT.querySelector('#dtLay'); if (!m || m.hidden || !S) return; ensureLayers(); const cnt = id => [S.lines, S.arcs, S.ells || [], S.dims, S.texts || []].reduce((n, a) => n + live(a).filter(o => (o.layer || autoLayer(o)) === id).length, 0);
  m.innerHTML = `<div class="lh"><b>▤ เลเยอร์ (Layers)</b><span class="sp"></span><button data-l="close" aria-label="ปิด">✕</button></div>
  <label class="lr"><input type="checkbox" data-l="colors" ${U.colors ? 'checked' : ''}> 🎨 แสดงสีตามเลเยอร์ (ช่วยตรวจงาน · พิมพ์ PDF เป็นสีดำ)</label>
  <label class="lr"><input type="radio" name="dtcl" data-l="cur" value="auto" ${S.curLayer === 'auto' ? 'checked' : ''}> เลเยอร์อัตโนมัติตามชนิดเส้น</label>
  <table><thead><tr><th title="เลเยอร์ปัจจุบัน">ใช้</th><th>ชื่อ</th><th>สี</th><th title="เปิด/ปิด">👁</th><th title="ล็อก">🔒</th><th>#</th></tr></thead><tbody>${S.layers.map(L => `<tr${L.on === false ? ' class="off"' : ''}><td><input type="radio" name="dtcl" data-l="cur" value="${esc(L.id)}" ${S.curLayer === L.id ? 'checked' : ''}></td><td>${L.custom ? `<input data-l="name" data-id="${esc(L.id)}" value="${esc(L.name)}" maxlength="24">` : esc(L.name)}</td><td><input type="color" data-l="color" data-id="${esc(L.id)}" value="${L.color}"></td><td><button data-l="on" data-id="${esc(L.id)}" aria-pressed="${L.on !== false}">${L.on !== false ? '👁' : '—'}</button></td><td><button data-l="lock" data-id="${esc(L.id)}" aria-pressed="${!!L.lock}">${L.lock ? '🔒' : '🔓'}</button></td><td>${cnt(L.id)}</td></tr>`).join('')}</tbody></table>
  <div class="lr"><button data-l="add">+ เพิ่มเลเยอร์</button><button data-l="allon">เปิดทั้งหมด</button></div><p class="lt">เลเยอร์ที่ปิดจะซ่อนเส้นไว้ (ยังนับคะแนน) · เลเยอร์ที่ล็อกจะลบ ตัด หรือเลือกไม่ได้ · เลือกเลเยอร์ปัจจุบันเพื่อให้เส้นใหม่อยู่ในเลเยอร์นั้น · ใช้ 🖌 แปรงสีย้ายเส้นไปเลเยอร์ของต้นแบบได้</p>`; }
function setupLayers() { const m = ROOT.querySelector('#dtLay');
  m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.l, L = S.layers.find(x => x.id === b.dataset.id);
    if (k === 'close') toggleLayers(false); else if (k === 'on' && L) { L.on = L.on === false; if (S.curLayer === L.id && !L.on) S.curLayer = 'auto'; } else if (k === 'lock' && L) L.lock = !L.lock; else if (k === 'allon') S.layers.forEach(x => x.on = true);
    else if (k === 'add') { const n = S.layers.filter(x => x.custom).length + 1; const id = 'u' + Date.now().toString(36); S.layers.push({ id, name: 'เลเยอร์ ' + n, color: ['#00838f', '#ad1457', '#5d4037', '#455a64'][n % 4], on: true, lock: false, custom: true }); S.curLayer = id; }
    save(); renderLayers(); renderDraw(); });
  m.addEventListener('change', e => { const t = e.target, k = t.dataset.l, L = S.layers.find(x => x.id === t.dataset.id);
    if (k === 'colors') { U.colors = t.checked; LS.set('dt-colors', U.colors ? 1 : 0); } else if (k === 'cur') S.curLayer = t.value; else if (k === 'color' && L) L.color = t.value; else if (k === 'name' && L) L.name = t.value.slice(0, 24) || L.name;
    save(); renderLayers(); renderDraw(); renderCtx(); }); }
function toggleTbPos() { const on = !ROOT.classList.contains('tbtop'); U.tbWas = on; ROOT.classList.toggle('tbtop', on); LS.set('dt-tbtop', on ? 1 : 0); syncZoomBar(); relayout(); info(on ? 'ย้ายแถบเครื่องมือไว้ด้านบนแล้ว' : 'ย้ายแถบเครื่องมือกลับไว้ด้านซ้าย', on ? 'เลื่อนแถบซ้าย-ขวาเพื่อดูปุ่มทั้งหมด · กด ⇅ อีกครั้งเพื่อสลับ' : ''); }
/* floating worksheet window: draggable, resizable, its drawing can be zoomed and panned */
const SW = { vb0: null, vb: null };
function sheetBody() { const p = TK.p; if (TK.free) { const R = S.ref; return { fig: R && R.src ? `<svg viewBox="0 0 ${R.w} ${R.h}"><image href="${R.src}" width="${R.w}" height="${R.h}"/></svg>` : '<svg viewBox="0 0 100 40"><text x="50" y="22" text-anchor="middle" font-size="5" fill="#678">ยังไม่ได้นำเข้าแบบงาน</text></svg>', t: `<p class="wt"><b>${esc(R && R.name || 'แบบงาน')}</b></p>` }; } let fig = S.kind === 'iso' ? p.refViews : p.refIso;
  let t = `<p class="wt"><b>${esc(p.code)} ${esc(p.th)}</b> <span class="en">${esc(p.en)}</span></p>`;
  if (TK.asm) t += `<table class="rub"><thead><tr><th>ลำดับ</th><th>ชื่อชิ้นส่วน</th><th>จำนวน</th><th>วัสดุ</th></tr></thead><tbody>${TK.asm.comps.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.name)}</td><td>${c.qty}</td><td>${esc(c.mat)}</td></tr>`).join('')}</tbody></table>`;
  t += `<ul>${p.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>`; return { fig, t }; }
function swApply() { const s = ROOT.querySelector('#dtWin .wv svg'); if (s && SW.vb) s.setAttribute('viewBox', SW.vb.map(v => Math.round(v * 100) / 100).join(' ')); }
function swZoom(f, cx, cy) { const v = SW.vb; if (!v) return; const nw = Math.min(SW.vb0[2] * 1.5, Math.max(SW.vb0[2] / 12, v[2] / f)); const k = nw / v[2]; if (cx == null) { cx = v[0] + v[2] / 2; cy = v[1] + v[3] / 2; } SW.vb = [cx - (cx - v[0]) * k, cy - (cy - v[1]) * k, nw, v[3] * k]; swApply(); }
function openSheet(show) { const w = ROOT.querySelector('#dtWin'); if (!w || !TK) return; if (show == null) show = w.hidden; w.hidden = !show; U.sheet = show; syncZoomBar(); if (!show) return;
  if (w.dataset.code !== TK.p.code + S.kind + (S.ref ? S.ref.v : '')) { const B = sheetBody(); w.dataset.code = TK.p.code + S.kind + (S.ref ? S.ref.v : ''); const wv = w.querySelector('.wv'); wv.innerHTML = B.fig.replace(/^<svg /, '<svg preserveAspectRatio="xMidYMid meet" '); w.querySelector('.wb').innerHTML = B.t; const s = wv.querySelector('svg'); const m = s && /viewBox="([^"]+)"/.exec(B.fig); SW.vb0 = m ? m[1].split(/[\s,]+/).map(Number) : [0, 0, 100, 100]; SW.vb = SW.vb0.slice(); if (s) { s.removeAttribute('width'); s.removeAttribute('height'); } swApply(); }
  if (!w.style.left) { const st = ROOT.querySelector('.dt-stage').getBoundingClientRect(); const ww = Math.min(420, st.width - 24), wh = Math.min(460, st.height - 90); Object.assign(w.style, { width: ww + 'px', height: wh + 'px', left: Math.max(8, st.width - ww - 12) + 'px', top: '58px' }); } }
function setupSheet() { const w = ROOT.querySelector('#dtWin'); const wv = w.querySelector('.wv'); const PTS = new Map(); let dr = null;
  w.querySelector('.wh').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.w; if (k === 'close') openSheet(false); else if (k === 'in') swZoom(1.4); else if (k === 'out') swZoom(1 / 1.4); else if (k === 'fit') { SW.vb = SW.vb0.slice(); swApply(); } else if (k === 'txt') { w.classList.toggle('notxt'); } });
  const svgPt = (e) => { const s = wv.querySelector('svg'); const r = s.getBoundingClientRect(); const v = SW.vb; const k = Math.max(v[2] / r.width, v[3] / r.height); const ox = r.left + (r.width - v[2] / k) / 2, oy = r.top + (r.height - v[3] / k) / 2; return [v[0] + (e.clientX - ox) * k, v[1] + (e.clientY - oy) * k, k]; };
  wv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = svgPt(e); swZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, x, y); }, { passive: false });
  wv.addEventListener('dblclick', e => { const [x, y] = svgPt(e); swZoom(2, x, y); });
  wv.addEventListener('pointerdown', e => { wv.setPointerCapture(e.pointerId); PTS.set(e.pointerId, [e.clientX, e.clientY]); if (PTS.size === 2) { const [a, b] = [...PTS.values()]; dr = { pinch: true, d0: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: SW.vb.slice() }; } else dr = { x: e.clientX, y: e.clientY, vb: SW.vb.slice(), k: svgPt(e)[2] }; });
  wv.addEventListener('pointermove', e => { if (!PTS.has(e.pointerId) || !dr) return; PTS.set(e.pointerId, [e.clientX, e.clientY]);
    if (dr.pinch && PTS.size === 2) { const [a, b] = [...PTS.values()]; const f = Math.hypot(a[0] - b[0], a[1] - b[1]) / dr.d0; SW.vb = dr.vb.slice(); swZoom(f); return; }
    if (!dr.pinch) { SW.vb = [dr.vb[0] - (e.clientX - dr.x) * dr.k, dr.vb[1] - (e.clientY - dr.y) * dr.k, dr.vb[2], dr.vb[3]]; swApply(); } });
  const up = e => { PTS.delete(e.pointerId); if (!PTS.size) dr = null; }; wv.addEventListener('pointerup', up); wv.addEventListener('pointercancel', up);
  // move the window by its title bar, resize by the corner handle
  const drag = (el, fn) => el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const r0 = { x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight }; const mvf = ev => fn(ev, r0); const upf = () => { el.removeEventListener('pointermove', mvf); el.removeEventListener('pointerup', upf); }; el.addEventListener('pointermove', mvf); el.addEventListener('pointerup', upf); });
  drag(w.querySelector('.wh'), (e, r) => { const st = w.parentElement; w.style.left = Math.max(-r.w + 80, Math.min(st.clientWidth - 60, r.l + e.clientX - r.x)) + 'px'; w.style.top = Math.max(0, Math.min(st.clientHeight - 40, r.t + e.clientY - r.y)) + 'px'; });
  drag(w.querySelector('.wr'), (e, r) => { w.style.width = Math.max(220, r.w + e.clientX - r.x) + 'px'; w.style.height = Math.max(180, r.h + e.clientY - r.y) + 'px'; }); }

/* rotate (CAD-style): selected line/arc, or every object of the same view, about a chosen point */
const rotP = (p, c, th) => { const s = Math.sin(th * D2R), k = Math.cos(th * D2R), x = p[0] - c[0], y = p[1] - c[1]; return [Math.round((c[0] + x * k - y * s) * 1000) / 1000, Math.round((c[1] + x * s + y * k) * 1000) / 1000]; };
function rotCentre(o) { const w = U.rotW || 'a'; if (w === 'pick' && U.rotC) return U.rotC; if (o.a) return w === 'b' ? o.b : w === 'm' ? mul(add(o.a, o.b), .5) : o.a; return o.c; }
function rotTargets(o) { if (U.rotScope !== 'view') return [o]; const k = viewOfPt(o.a ? mul(add(o.a, o.b), .5) : o.c); return [...live(S.lines), ...live(S.arcs)].filter(x => viewOfPt(x.a ? mul(add(x.a, x.b), .5) : x.c) === k); }
function doRotate(o) { const th = num(U.rotA); if (!th || isNaN(th)) { info('พิมพ์มุมที่จะหมุน', 'องศา: ค่าบวก = ทวนเข็มนาฬิกา ↺ · ค่าลบ = ตามเข็มนาฬิกา ↻'); return; } const c = rotCentre(o); if (!c) { info('เลือกจุดหมุนก่อน', ''); return; }
  const T = rotTargets(o); const copy = !!U.rotCopy; let last = null; const made = [];
  for (const x of T) { if (x.a) { last = remakeLine(x, rotP(x.a, c, th), rotP(x.b, c, th), copy); made.push(last); continue; }
    const a = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c: rotP(x.c, c, th), r: x.r, a0: x.a1 - x.a0 >= 359.5 ? 0 : nang(x.a0 + th), a1: 0, t: x.t, pen: x.pen, at: S.n, err: null }; a.a1 = x.a1 - x.a0 >= 359.5 ? 360 : a.a0 + (x.a1 - x.a0);
    if (x.t !== 'cons') { const r2 = checkArc(a.c, a.r, a.a0, a.a1, x.t); if (r2) { a.err = geomMsg(r2, x.t); warn(a.err.cat, a.err.title, a.err.msg); } } if (!copy) x.del = true; S.arcs.push(a); S.order.push(a.id); made.push(a); last = a; }
  if (last) U.sel = last.id; const bad = made.filter(x => x.err && !x.err.soft).length;
  if (!bad) good(`หมุน ${fmt(th)}° ✓ (Rotate)`, `${copy ? 'คัดลอกและหมุน' : 'หมุน'} ${made.length} รายการ รอบจุด ${ptxt(c)}`); else info(`หมุน ${fmt(th)}° แล้ว`, `${bad} รายการไม่ตรงแบบ (สีแดง) ตรวจจุดหมุนและมุม`); bump(); renderAll(); }
function rotPreview(o) { const th = num(U.rotA); const c = rotCentre(o); if (!c) return ''; let s = `<circle cx="${f2(c[0])}" cy="${f2(-c[1])}" r="1.4" fill="none" stroke="#7b3fe4" stroke-width=".45"/><path d="M${f2(c[0] - 2.5)} ${f2(-c[1])}h5M${f2(c[0])} ${f2(-c[1] - 2.5)}v5" stroke="#7b3fe4" stroke-width=".3"/>`; if (!th || isNaN(th)) return s;
  for (const x of rotTargets(o)) s += x.a ? `<path class="prev" d="M${P(rotP(x.a, c, th))}L${P(rotP(x.b, c, th))}"/>` : `<path class="prev" d="${arcPath(rotP(x.c, c, th), x.r, x.a1 - x.a0 >= 359.5 ? 0 : x.a0 + th, x.a1 - x.a0 >= 359.5 ? 360 : x.a1 + th)}"/>`; return s; }

/* ---------------- timer / submit / scoring ---------------- */
function elapsed() { return S.used + (S.finished ? 0 : (Date.now() - S.t0)); }
let tick = null;
function startTimer() { clearInterval(tick); tick = setInterval(() => { if (!S || S.finished) return; const el = ROOT.querySelector('.timer'); const ms = elapsed(); let s = Math.floor(ms / 1000); if (S.limit) { const left = S.limit * 60 - s; if (left <= 0) { finish(true); return; } s = left; } el.textContent = (S.limit ? '⏳ ' : '⏱ ') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 1000); }
function trySubmit() {
  const cv = coverage(); const bad = badObjs().length;
  if (bad) { warn(null, 'ยังมีเส้นที่ผิดค้างอยู่ ' + bad + ' รายการ', 'ลบเส้นสีแดงที่มี ⚠ แล้วเขียนใหม่ให้ถูกต้องก่อนส่งงาน', { free: true }); return; }
  if (cv.frac < 0.999) { warn(null, `งานยังไม่ครบ (${Math.round(cv.frac * 100)}%)`, S.mode === 'tut' ? 'ดูแท็บ "ผู้ช่วย" ว่ายังขาดเส้นใด เส้นสีฟ้ากะพริบคือเส้นที่ยังขาด' : 'ต้องเขียนให้ครบทุกเส้นตามแบบ (เส้นเต็ม เส้นประ เส้นศูนย์กลาง) จึงจะส่งงานได้', { free: true }); return; }
  if (S.kind === 'ortho') { const ds = dimStatus(); const miss = ds.filter(x => !x.ok).length; if (miss && !(U.subOk && Date.now() - U.subOk < 15000)) { U.subOk = Date.now(); warn(null, `ยังบอกขนาดไม่ครบ (ขาด ${miss} ค่า)`, 'ถ้าต้องการส่งงานเลย ให้กด "ส่งงาน/ประเมิน" อีกครั้งภายใน 15 วินาที (คะแนนด้านการบอกขนาดจะลดลง)', { free: true }); return; } }
  if (TK.asm) { const A = asmStatus(); if (A.missing.length && !(U.subOk3 && Date.now() - U.subOk3 < 15000)) { U.subOk3 = Date.now(); warn(null, 'งานภาพประกอบยังไม่ครบ', 'ขาด: ' + A.missing.join(', ') + ' · ถ้าต้องการส่งงานเลย ให้กด "ส่งงาน/ประเมิน" อีกครั้งภายใน 15 วินาที', { free: true }); return; } }
  { const L = letterStatus(); if (L.missing.length && !(U.subOk2 && Date.now() - U.subOk2 < 15000)) { U.subOk2 = Date.now(); warn(null, 'ยังเขียนตัวอักษรไม่ครบ', 'ขาด: ' + L.missing.join(', ') + ' · ถ้าต้องการส่งงานเลย ให้กด "ส่งงาน/ประเมิน" อีกครั้งภายใน 15 วินาที (คะแนนด้านตัวอักษรจะลดลง)', { free: true }); return; } }
  finish(false);
}
function computeScore() {
  const cv = coverage(); const E = S.err; const iso = S.kind === 'iso';
  const rows = [
    { k: 'tool', th: 'การเลือกใช้เครื่องมือ', en: 'Tool choice', max: 15, v: Math.max(0, 15 - 3 * E.tool), note: `${E.tool} ครั้ง (−3/ครั้ง)` },
    { k: 'tech', th: 'เทคนิคและลำดับการเขียน', en: 'Technique & order', max: 15, v: Math.max(0, 15 - 2 * E.tech), note: `${E.tech} ครั้ง (−2/ครั้ง)` },
    { k: 'line', th: 'ชนิดเส้นและน้ำหนักดินสอ', en: 'Line types & pencils', max: 20, v: Math.max(0, 20 - 2 * E.line), note: `${E.line} ครั้ง (−2/ครั้ง)` },
    { k: 'acc', th: 'ความถูกต้องของขนาด', en: 'Dimensional accuracy', max: 20, v: Math.max(0, 20 - 2 * E.acc), note: `${E.acc} เส้นที่ผิดขนาด/ตำแหน่ง (−2/เส้น)` },
    { k: 'comp', th: 'ความครบถ้วนของงาน', en: 'Completeness', max: 20, v: Math.round(20 * cv.frac * 10) / 10, note: `เขียนครบ ${Math.round(cv.frac * 100)}%` },
  ];
  if (TK.asm) { const A = asmStatus(); rows.push({ k: 'asm', th: 'ภาพประกอบ: ลายตัด บอลลูน ตารางรายการชิ้นส่วน', en: 'Assembly: hatching, balloons, parts list', max: 20, v: Math.min(20, A.pts), note: `ลายตัด ${A.H.ok}/${A.H.n} พื้นที่ · บอลลูน ${fmt(A.B.pts)}/5 · ตารางชิ้นส่วน ${fmt(A.L.pts)}/5 · ผิด ${S.err.asm || 0} ครั้ง (−1/ครั้ง)` + ([...A.B.probs, ...A.L.probs].length ? ' · ' + [...A.B.probs, ...A.L.probs].slice(0, 2).join(' · ') : '') }); }
  if (!iso && !TK.asm) { const ds = dimStatus(); const ok = ds.filter(x => x.ok).length; rows.push({ k: 'dim', th: 'การบอกขนาด', en: 'Dimensioning', max: 10, v: Math.max(0, Math.round((10 * (ds.length ? ok / ds.length : 1) - E.dim) * 10) / 10), note: `ครบ ${ok}/${ds.length} ค่า · ผิด ${E.dim} ครั้ง` }); }
  { const L = letterStatus(); rows.push({ k: 'ltr', th: 'ตัวอักษรและตารางรายการ', en: 'Lettering & title block', max: 10, v: L.pts, note: (L.missing.length ? 'ขาด: ' + L.missing.join(', ') : 'ครบ') + (L.probs.length ? ' · ' + L.probs.slice(0, 3).join(' · ') : '') }); }
  let tot = rows.reduce((s, r) => s + r.v, 0), max = rows.reduce((s, r) => s + r.max, 0);
  const score = Math.round(tot / max * 1000) / 10;
  const grade = score >= 80 ? 'ดีมาก' : score >= 70 ? 'ดี' : score >= 60 ? 'พอใช้' : score >= 50 ? 'ผ่าน' : 'ควรฝึกเพิ่ม';
  return { rows, score, grade, max };
}
function finish(timeUp) {
  S.used = elapsed(); S.finished = Date.now(); const R = computeScore(); S.result = R; save();
  const key = 'dt-best-v1'; const best = LS.get(key, {}); const bk = S.code + '|' + S.kind + '|' + S.mode; if (!best[bk] || best[bk] < R.score) best[bk] = R.score; LS.set(key, best);
  const hist = LS.get('dt-hist-v1', []); hist.unshift({ code: S.code, kind: S.kind, mode: S.mode, score: R.score, t: S.finished, ms: S.used }); LS.set('dt-hist-v1', hist.slice(0, 100));
  showResult(timeUp); renderStatic(); renderAll();
}
function showResult(timeUp) {
  const R = S.result || computeScore(); const m = ROOT.querySelector('#dtRes'); const mins = Math.round(S.used / 60000);
  const top = {}; for (const x of S.log) if (x.k === 'warn' && x.cat) { top[x.title] = (top[x.title] || 0) + 1; }
  const tl = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 6);
  m.querySelector('.box').innerHTML = `<h2>ผลการประเมิน ${esc(TK.p.code)} ${esc(TK.p.th)}</h2><p class="en" style="margin:0">${TK.asm ? 'ภาพประกอบ (Assembly)' : S.kind === 'ortho' ? 'ภาพฉายมุมที่ ' + angN() : 'ภาพไอโซเมตริก'} · ${S.mode === 'test' ? 'โหมดทดสอบ' : 'โหมดฝึก (มีผู้ช่วย ไม่ใช่คะแนนสอบ)'} · ใช้เวลา ${mins} นาที${timeUp ? ' · หมดเวลา' : ''}</p>
  <div class="row" style="justify-content:space-between"><div><span class="grade">${R.score}</span> / 100 <b style="font-size:18px;margin-left:8px">${R.grade}</b></div><label>ชื่อผู้เรียน (เก็บในเครื่องนี้เท่านั้น) <input id="dtName" type="text" style="font:inherit;padding:6px 8px;border:1.5px solid #9fb3d6;border-radius:8px" value="${esc(ASG ? (tbVals().name || ASG.nm || '') : LS.get('dt-name', ''))}"></label>${ASG ? `<b class="stu">${esc(stuTxt())}</b>` : ''}</div>
  <table class="rub"><thead><tr><th>เกณฑ์ (Rubric)</th><th>รายละเอียด</th><th></th><th class="n">คะแนน</th></tr></thead><tbody>${R.rows.map(r => `<tr><td><b>${r.th}</b><br><span class="en">${r.en}</span></td><td>${esc(r.note)}</td><td><div class="bar"><i style="width:${r.v / r.max * 100}%"></i></div></td><td class="n">${r.v} / ${r.max}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">รวม${S.kind === 'iso' ? ' (ปรับเป็นร้อยละ เพราะงานไอโซเมตริกไม่บอกขนาด)' : ''}</td><td class="n">${R.score}</td></tr></tfoot></table>
  ${tl.length ? `<h3 class="kan" style="color:var(--bp);font-size:16px;margin:6px 0">ข้อผิดพลาดที่พบบ่อย</h3><ul style="margin:0 0 8px;padding-left:20px">${tl.map(([t, n]) => `<li>${esc(t)} × ${n}</li>`).join('')}</ul>` : '<p>ไม่มีข้อผิดพลาด เยี่ยมมาก!</p>'}
  <p class="en">เกณฑ์: ดีมาก ≥ 80 · ดี ≥ 70 · พอใช้ ≥ 60 · ผ่าน ≥ 50 · ผลนี้ใช้เพื่อฝึกทักษะ ครูผู้สอนควรตรวจงานจริงประกอบด้วย</p>
  <div class="row"><button class="big" data-r="submit">📤 PDF ส่งครู (แบบงาน + คะแนน)</button><button class="ghostb" data-r="print">พิมพ์เฉพาะผลประเมิน</button><button class="ghostb" data-r="again">ทำงานนี้อีกครั้ง</button><button class="ghostb" data-r="next">เลือกงานอื่น</button><button class="ghostb" data-r="pdf">🖨 แบบงานเป็น PDF</button><button class="ghostb" data-r="view">ดูงานที่เขียน</button>${S.mode === 'tut' && !timeUp ? '<button class="ghostb" data-r="more">✏️ เขียนต่อ (เพิ่มขนาด/ตัวหนังสือ)</button>' : ''}</div>`;
  m.hidden = false;
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = m.querySelector('#dtName'); if (n) LS.set('dt-name', n.value.slice(0, 80));
    if (b.dataset.r === 'submit') { if (!ASG && !(n && n.value.trim()) && !tbVals().name) { n && n.focus(); info('ใส่ชื่อผู้เรียนก่อน', 'ชื่อจะพิมพ์ลงใน PDF ที่ส่งครู (เก็บในเครื่องนี้เท่านั้น)'); return; } if (n && n.value.trim() && !(S.tb && S.tb.name)) { S.tb = S.tb || {}; S.tb.name = n.value.trim().slice(0, 40); save(); renderStatic(); } printSubmit(); } else if (b.dataset.r === 'print') printReport(); else if (b.dataset.r === 'pdf') printDrawing(); else if (b.dataset.r === 'again') { m.hidden = true; newSession({ code: S.code, kind: S.kind, mode: S.mode, hand: S.hand, limit: S.limit }); startTimer(); } else if (b.dataset.r === 'next') { m.hidden = true; openStart(); } else if (b.dataset.r === 'view') m.hidden = true; else if (b.dataset.r === 'more') { m.hidden = true; S.finished = null; S.t0 = Date.now(); U.noAuto = true; save(); renderStatic(); renderAll(); startTimer(); info('เขียนต่อได้', 'เพิ่มขนาดหรือตัวหนังสือ แล้วกด "ส่งงาน/ประเมิน" เพื่อประเมินใหม่'); } };
}
function printDrawing() {
  if (!S) return; const c = svg.cloneNode(true); const PW = CFG.paper.w, PH = CFG.paper.h; c.setAttribute('viewBox', `0 ${-PH} ${PW} ${PH}`); c.setAttribute('width', PW + 'mm'); c.setAttribute('height', PH + 'mm'); c.removeAttribute('style'); c.setAttribute('class', 'board pdf');
  c.querySelectorAll('.gtool,.gover,.gwarn,.gxh,.grid,.refimg,.tape,.tbhint,.sm,.smt,.woodg').forEach(x => x.remove()); c.querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
  const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
  const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${esc(TK.p.code)} ${esc(tbVals().title)}</title><style>${css}\n@page{size:${PAPERK.slice(0, 2)} ${PW > PH ? 'landscape' : 'portrait'};margin:0}html,body{margin:0;padding:0;background:#fff}svg.board.pdf{display:block;width:${PW}mm;height:${PH}mm;background:#fff}.board .paper{fill:#fff}@media print{.dt{display:block}}</style></head><body>${c.outerHTML}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
  let w = null; try { w = window.open('', '_blank'); } catch (e) { }
  if (w) { w.document.write(html); w.document.close(); info('เปิดหน้าพิมพ์แล้ว', 'เลือกเครื่องพิมพ์ หรือเลือก "บันทึกเป็น PDF" (Save as PDF) · กระดาษ ' + PAPERS[PAPERK].n); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = `${TK.p.code}-drawing.html`; document.body.appendChild(a); a.click(); a.remove(); info('ดาวน์โหลดไฟล์แบบงานแล้ว', 'เปิดไฟล์ที่ดาวน์โหลด แล้วสั่งพิมพ์เป็น PDF'); } catch (e) { info('พิมพ์ไม่ได้ในหน้านี้', 'เปิดเว็บไซต์จริงเพื่อพิมพ์หรือบันทึก PDF'); }
}
function pdfSvg() { const c = svg.cloneNode(true); const PW = CFG.paper.w, PH = CFG.paper.h; c.setAttribute('viewBox', `0 ${-PH} ${PW} ${PH}`); c.setAttribute('width', PW + 'mm'); c.setAttribute('height', PH + 'mm'); c.removeAttribute('style'); c.setAttribute('class', 'board pdf');
  c.querySelectorAll('.gtool,.gover,.gwarn,.gxh,.grid,.refimg,.tape,.tbhint,.sm,.smt,.woodg').forEach(x => x.remove()); c.querySelectorAll('.bad').forEach(x => x.classList.remove('bad')); c.querySelectorAll('.gdraw [style]').forEach(x => { x.style.stroke = ''; x.style.fill = ''; }); c.querySelectorAll('.gdraw [data-col]').forEach(x => { const v = x.dataset.col; if (!v || x.classList.contains('fillr')) return; if (x.tagName === 'text') x.style.fill = v; else x.style.stroke = v; }); return c; }
function reportHTML() { const R = S.result || computeScore(); const V = tbVals(); const name = V.name || (ASG ? '' : LS.get('dt-name', ''));
  const top = {}; for (const x of S.log) if (x.k === 'warn' && x.cat) top[x.title] = (top[x.title] || 0) + 1; const tl = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<section class="rep"><h1>แบบส่งงานเขียนแบบ · โต๊ะเขียนแบบเสมือน <small>(Virtual drafting table)</small></h1>
  <table class="info"><tr><th>ผู้เรียน</th><td>${S.stu ? `<b>${esc(stuTxt().replace(ASG && ASG.nm ? ' ' + ASG.nm : '', ''))}</b> ` : ''}${esc(name || (S.stu && S.stu.nm) || (S.stu ? '' : '..........................................'))}</td><th>สถานศึกษา/แผนก</th><td>${esc(V.school || '')}</td></tr>
  <tr><th>รหัสงาน</th><td><b>${esc(TK.p.code)}</b> ${esc(TK.p.th)}</td><th>ประเภทงาน</th><td>${kindTxt()}</td></tr>
  <tr><th>โหมด</th><td>${modeTxt()}${S.mode === 'test' ? '' : ' · มีผู้ช่วย ไม่ใช่คะแนนสอบ'}</td><th>กระดาษ/มาตราส่วน</th><td>${PAPERS[PAPERK].n} · ${esc(V.scale || '1:1')}</td></tr>
  <tr><th>ส่งเมื่อ</th><td>${esc(subTime(S.finished || Date.now()))}</td><th>เวลาที่ใช้</th><td>${Math.max(1, Math.round(S.used / 60000))} นาที${S.limit ? ' (กำหนด ' + S.limit + ' นาที)' : ''}</td></tr></table>
  <div class="tot"><span>คะแนนรวม</span><b>${R.score}</b><span>/ 100</span><em>${esc(R.grade)}</em></div>
  <table class="rub"><thead><tr><th>เกณฑ์ (Rubric)</th><th>รายละเอียดการประเมิน</th><th class="n">คะแนน</th></tr></thead><tbody>${R.rows.map(r => `<tr><td><b>${r.th}</b><br><small>${r.en}</small></td><td>${esc(r.note)}</td><td class="n">${r.v} / ${r.max}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="2">รวม (ร้อยละ)${S.kind === 'iso' && !TK.asm ? ' · งานไอโซเมตริกไม่คิดคะแนนบอกขนาด จึงปรับเป็นร้อยละ' : ''}</th><th class="n">${R.score}</th></tr></tfoot></table>
  <h2>ข้อผิดพลาดระหว่างเขียน</h2>${tl.length ? `<ul>${tl.map(([t, n]) => `<li>${esc(t)} × ${n}</li>`).join('')}</ul>` : '<p>ไม่พบข้อผิดพลาด</p>'}
  <p class="crit">เกณฑ์: ดีมาก ≥ 80 · ดี ≥ 70 · พอใช้ ≥ 60 · ผ่าน ≥ 50 · คะแนนนี้ระบบตรวจอัตโนมัติ ครูผู้สอนควรตรวจงานจริงประกอบ</p>
  <table class="sign"><tr><td>คะแนนจากครู ........................ / ........</td><td>ความเห็นครู ...............................................................</td></tr><tr><td>ลงชื่อผู้เรียน ...............................................</td><td>ลงชื่อครูผู้ตรวจ ............................................... วันที่ ................</td></tr></table>
  <p class="ft">พิมพ์จาก โต๊ะเขียนแบบเสมือน (drafting-table) · หน้า 1 แบบงาน · หน้า 2 ผลประเมิน</p></section>`; }
const REP_CSS = `.rep{font-family:Sarabun,'Noto Sans Thai',sans-serif;color:#000;font-size:12.5px;padding:12mm 14mm;box-sizing:border-box}.rep h1{font-size:18px;margin:0 0 8px;color:#0d3b8e}.rep h1 small{font-size:12px;color:#456}.rep h2{font-size:14px;margin:10px 0 4px;color:#0d3b8e}.rep table{width:100%;border-collapse:collapse;margin:4px 0}.rep td,.rep th{border:1px solid #889;padding:4px 6px;text-align:left;vertical-align:top}.rep .info th{background:#eef3fb;width:17%;white-space:nowrap}.rep .rub thead th,.rep .rub tfoot th{background:#eef3fb}.rep .n{text-align:right;white-space:nowrap}.rep .tot{display:flex;align-items:baseline;gap:8px;margin:8px 0;border:2px solid #c62828;border-radius:8px;padding:6px 12px;width:max-content;color:#c62828}.rep .tot b{font-size:30px}.rep .tot em{font-style:normal;font-weight:700;font-size:16px}.rep ul{margin:0;padding-left:18px}.rep .crit,.rep .ft{font-size:11px;color:#444}.rep .sign td{height:30px;vertical-align:bottom;border:0;border-bottom:1px dotted #999}`;
function printSubmit() {
  if (!S) return; const R = S.result || computeScore(); if (!S.result) S.result = R; const PW = CFG.paper.w, PH = CFG.paper.h; const c = pdfSvg();
  const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
  const html = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>ส่งงาน ${S.stu ? 'เลขที่ ' + S.stu.n + ' ' : ''}${esc(TK.p.code)} ${esc(tbVals().name || '')} ${R.score}</title><style>${css}\n${REP_CSS}\n@page dwg{size:${PAPERK.slice(0, 2)} ${PW > PH ? 'landscape' : 'portrait'};margin:0}@page rep{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff}.pg1{page:dwg;break-after:page}.pg2{page:rep}svg.board.pdf{display:block;width:${PW}mm;height:${PH}mm;background:#fff}.board .paper{fill:#fff}@media print{.dt{display:block}}@media screen{body{background:#888}.pg1,.pg2{background:#fff;margin:10px auto;width:max-content}.pg2{width:210mm}}</style></head><body><div class="pg1">${c.outerHTML}</div><div class="pg2">${reportHTML()}</div><script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script></body></html>`;
  let w = null; try { w = window.open('', '_blank'); } catch (e) { }
  if (w) { w.document.write(html); w.document.close(); info('เปิดหน้าพิมพ์แล้ว', 'เลือก "บันทึกเป็น PDF" (Save as PDF) แล้วส่งไฟล์ให้ครู · หน้า 1 แบบงาน หน้า 2 คะแนนและรายละเอียดการประเมิน'); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = `${S.stu ? 'no' + String(S.stu.n).padStart(2, '0') + '-' : ''}${TK.p.code}-ส่งงาน.html`; document.body.appendChild(a); a.click(); a.remove(); info('ดาวน์โหลดไฟล์ส่งงานแล้ว', 'เปิดไฟล์ที่ดาวน์โหลด แล้วสั่งพิมพ์เป็น PDF'); } catch (e) { info('พิมพ์ไม่ได้ในหน้านี้', 'เปิดเว็บไซต์จริงเพื่อพิมพ์หรือบันทึก PDF'); }
}
function printReport() {
  let w = null; try { w = window.open('', '_blank'); } catch (e) { } if (!w) { info('เปิดหน้าพิมพ์ไม่ได้', 'เบราว์เซอร์หรือหน้าตัวอย่างนี้ไม่อนุญาตหน้าต่างใหม่ ลองเปิดจากเว็บไซต์โดยตรง หรือถ่ายภาพหน้าจอผลประเมินแทน'); return; }
  w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>ผลประเมิน ${esc(TK.p.code)}</title><style>${REP_CSS}\n@page{size:A4;margin:0}body{margin:0}</style></head><body>${reportHTML()}<script>setTimeout(()=>print(),400)<\/script></body></html>`); w.document.close();
}

/* ---------------- start screen & guide ---------------- */
function projSymSVG(pj) { // ISO 5456-2: same cone (small end left); first angle: cone left of the circles, third angle: cone right
  const cy = 6, fx = pj === 'first' ? 2 : 15, ox = pj === 'first' ? 18.5 : 7.5;
  return `<svg viewBox="0 0 26 12" width="78" height="36" aria-label="สัญลักษณ์มุมที่ ${pj === 'first' ? 1 : 3}"><g fill="none" stroke="#123" stroke-width=".5"><path d="M${fx} ${cy - 1.75}L${fx + 7} ${cy - 3.5}V${cy + 3.5}L${fx} ${cy + 1.75}Z"/><circle cx="${ox}" cy="${cy}" r="3.5"/><circle cx="${ox}" cy="${cy}" r="1.75"/><path stroke-width=".25" stroke-dasharray="3 .8 .6 .8" d="M.5 ${cy}H25.5M${ox} ${cy - 4.8}V${cy + 4.8}"/></g></svg>`; }
function thumb(p) { const m = /viewBox="([^"]+)"/.exec(p.refIso); const inner = p.refIso.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); return `<svg viewBox="${m ? m[1] : '0 0 100 100'}" class="ws"><g>${inner}</g></svg>`; }
const ST = { kind: 'ortho', mode: 'tut', lvl: 1, hand: 'R', limit: 0, paper: LS.get('dt-paper', 'A4L'), proj: LS.get('dt-proj', 'first') };
function S_ISO2() { return ST.kind === 'iso' ? `<button class="opt" data-k="lvl" data-v="2" aria-pressed="${ST.lvl === 2}">ปานกลาง I<small>รูกลม ทรงกระบอก ใช้วงรีไอโซเมตริก</small></button><button class="opt" data-k="lvl" data-v="3" aria-pressed="${ST.lvl === 3}">ขั้นสูง A<small>ผิวเอียง ผิวเฉียง</small></button>` : ''; }
function openStart() {
  const m = ROOT.querySelector('#dtStart'); const best = LS.get('dt-best-v1', {}); const cur = LS.get('dt-cur-v1', null);
  const list = PARTS.filter(p => p.lvl === ST.lvl && (ST.kind === 'ortho' || p.iso));
  const opt = (k, v, l, sub) => `<button class="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(ST[k]) === String(v)}">${l}${sub ? `<small>${sub}</small>` : ''}</button>`;
  m.querySelector('.box').innerHTML = `<h2>โต๊ะเขียนแบบเสมือน <span class="en">(Virtual drafting table)</span></h2><p style="margin:0 0 6px">ฝึกเลือกและใช้เครื่องมือเขียนแบบให้ถูกวิธีก่อนใช้โปรแกรม CAD: ไม้ที ฉาก วงเวียน บรรทัดสเกล ดินสอ ยางลบ ทุกขนาดพิมพ์เป็นตัวเลข ระบบตรวจกับเฉลยของแบบฝึก 180 ชิ้นงาน (ชุดที่ 1 และ 2) ทันที</p>
  ${cur && !cur.finished && !cur.demo && (cur.lines.length || cur.arcs.length || cur.marks.length) && PARTS.some(p => p.code === cur.code) ? `<div class="row" style="background:#fffbe8;border:1px solid #f3e2a0;border-radius:10px;padding:8px 10px"><span>มีงานค้างอยู่: <b>${esc(cur.code)}</b> ${/^A/.test(cur.code) ? 'ภาพประกอบ' : cur.kind === 'ortho' ? 'ภาพฉาย' : 'ไอโซเมตริก'} (${cur.mode === 'test' ? 'ทดสอบ' : 'ฝึก'})</span><button class="big" data-resume="1">ทำต่อ</button></div>` : ''}
  <div class="row"><b style="min-width:92px">ประเภทงาน</b>${opt('kind', 'ortho', 'ภาพฉาย (Orthographic)', 'ด้านหน้า บน ข้าง + บอกขนาด')}${opt('kind', 'iso', 'ภาพไอโซเมตริก', 'Isometric: ฉาก 30° วางบนไม้ที')}</div>
  ${ST.kind === 'ortho' ? `<div class="row"><b style="min-width:92px">ระบบการฉาย</b>${opt('proj', 'first', 'มุมที่ 1 (First angle)', 'ภาพบนอยู่ใต้ภาพหน้า · ภาพด้านซ้ายอยู่ทางขวา')}${opt('proj', 'third', 'มุมที่ 3 (Third angle)', 'ภาพบนอยู่เหนือภาพหน้า · ภาพด้านขวาอยู่ทางขวา')}<span class="projsym">${projSymSVG(ST.proj)}</span></div>` : ''}
  <div class="row"><b style="min-width:92px">โหมด</b>${opt('mode', 'tut', 'โหมดฝึก (Tutorial)', 'มีผู้ช่วยบอกขั้นตอนทีละขั้น')}${opt('mode', 'test', 'โหมดทดสอบ (Test)', 'ไม่มีผู้ช่วย ให้คะแนนตามเกณฑ์')}${ST.mode === 'test' ? `<label style="margin-left:6px">เวลา <select data-limit="1" style="font:inherit;padding:6px">${[0, 20, 30, 45, 60, 90].map(x => `<option value="${x}" ${ST.limit === x ? 'selected' : ''}>${x ? x + ' นาที' : 'ไม่จำกัด'}</option>`).join('')}</select></label>` : ''}</div>
  <div class="row"><b style="min-width:92px">กระดาษ</b>${['A4L', 'A4P', 'A3L', 'A3P', 'A2L'].map(k => opt('paper', k, PAPERS[k].n, k === 'A4L' ? 'ค่าเริ่มต้น งานทั่วไป' : k === 'A3L' ? 'งานใหญ่/ภาพประกอบ' : '')).join('')}</div>
  <div class="row"><b style="min-width:92px">มือที่ถนัด</b>${opt('hand', 'R', 'ถนัดขวา', 'หัวไม้ทีชิดขอบซ้าย')}${opt('hand', 'L', 'ถนัดซ้าย', 'หัวไม้ทีชิดขอบขวา')}</div>
  <div class="row"><b style="min-width:92px">ระดับ</b>${opt('lvl', 1, 'พื้นฐาน B', 'ผิวเรียบ เส้นตรง')}${S_ISO2()}${ST.kind === 'ortho' ? opt('lvl', 2, 'ปานกลาง I', 'รู วงกลม ส่วนโค้ง ใช้วงเวียน') + opt('lvl', 3, 'ขั้นสูง A', 'ผิวเอียง ผิวเฉียง · ภาพประกอบ ลายตัด บอลลูน') : ''}<button class="ghostb" data-guide="1" style="margin-left:auto">📘 คู่มือเครื่องมือ</button><button class="ghostb" data-free="1" title="กระดาษเปล่า นำแบบงานของตัวเอง (รูปภาพ/PDF) มาเขียน ไม่ตรวจคะแนน">✏️ เขียนอิสระ / นำแบบงานมาเขียน</button><a class="ghostb" href="teacher.html" style="text-decoration:none;display:inline-flex;align-items:center" title="สำหรับครู: เลือก/สุ่มแบบฝึกให้นักศึกษาตามเลขที่ แล้วส่งลิงก์">👩‍🏫 ครูแจกงานตามเลขที่</a></div>
  <div class="grid">${list.map((p, i) => { const st2 = +p.code.slice(1) > 30; const hd = (i === 0 || (+list[i - 1].code.slice(1) > 30) !== st2) ? `<h4 class="setH">${st2 ? 'แบบฝึกชุดที่ 2 · ลบมุม ผิวเอียง วงกลม' : 'แบบฝึกชุดที่ 1'}</h4>` : ''; const b = best[p.code + '|' + ST.kind + '|' + ST.mode]; return hd + `<button class="card" data-code="${p.code}">${thumb(p)}<b>${p.code}</b><span>${esc(p.th)}</span>${b != null ? `<em>คะแนนดีสุด ${b}</em>` : ''}</button>`; }).join('')}</div>
  <p class="en">งานแต่ละชิ้นใช้โมเดลและเฉลยเดียวกับ <a href="/exercises/">แบบฝึก 180 ชิ้นงาน</a> (งานภาพตัด ภาพช่วย และเกลียว ยังไม่มีบนโต๊ะเขียนแบบ) · งานที่ทำค้างและคะแนนเก็บไว้ในเบราว์เซอร์ของเครื่องนี้เท่านั้น</p>`;
  m.querySelectorAll('.card svg .t, .card svg text, .card svg .ah, .card svg .fa').forEach(x => x.remove());
  m.hidden = false;
  m.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { ST[b.dataset.k] = b.dataset.k === 'lvl' ? +b.dataset.v : b.dataset.v; if (b.dataset.k === 'paper') LS.set('dt-paper', b.dataset.v); if (b.dataset.k === 'proj') LS.set('dt-proj', b.dataset.v);  openStart(); return; }
    if (b.dataset.guide) { openGuide(); return; }
    if (b.dataset.free) { m.hidden = true; startFree(); return; }
    if (b.dataset.resume) { S = LS.get('dt-cur-v1'); S.t0 = Date.now(); ensureS(); TK = buildTask(S.code, S.kind, S.off); SNAPV = -1; m.hidden = true; fitView(); renderStatic(); renderAll(); startTimer(); return; }
    if (b.dataset.code) { m.hidden = true; startTask(b.dataset.code); }
  };
  m.onchange = e => { if (e.target.dataset.limit) ST.limit = +e.target.value; };
}
function startTask(code) { ROOT.classList.remove('free'); const old = S; newSession({ paper: ST.paper, proj: ST.proj, code, kind: ST.kind, mode: ST.mode, hand: ST.hand, limit: ST.mode === 'test' ? ST.limit : 0 }); SNAPV = -1; { const B = layoutBox(TK); if (S.paper === 'A4L' && B[3] - FRAME.y1 > 8) { const pv = LS.get('dt-paper', 'A4L'), sp = ST.paper; setPaper('A3L'); LS.set('dt-paper', pv); ST.paper = sp; info('ใช้กระดาษ A3 ให้', 'ชิ้นงานนี้สูงเกินกระดาษ A4 เมื่อเผื่อที่บอกขนาด จึงเปลี่ยนเป็น A3 แนวนอน (เปลี่ยนกลับได้ที่ช่องขนาดกระดาษ)'); } } renderStatic(); renderAll(); startTimer(); try { history.replaceState(null, '', location.pathname + '?t=' + code + '&k=' + ST.kind + '&m=' + ST.mode + asgQS()); } catch (e) { } if (!LS.get('dt-guided', 0)) { LS.set('dt-guided', 1); openGuide(); } }
function openGuide() {
  const m = ROOT.querySelector('#dtGuide');
  const C = [
    ['tsq', 'ไม้ที (T-square)', 'ลากเส้นนอน (Horizontal line) และเป็นฐานให้ฉาก', ['หัวไม้ทีแนบขอบซ้ายของโต๊ะเสมอ (ผู้ถนัดขวา) มือซ้ายกดหัวไม้ทีให้แนบสนิท', 'ลากเส้นนอนจากซ้ายไปขวา ดินสอเอียงไปทางที่ลาก 60° และหมุนดินสอเล็กน้อย', 'ใช้ขอบบนของไม้ทีเท่านั้น'], ['หัวไม้ทีชิดขอบบนหรือขอบขวา (สำหรับผู้ถนัดขวา)', 'ใช้ไม้ทีลากเส้นตั้ง']],
    ['sq45', 'ฉาก 45° (45° set square)', 'เส้นตั้ง 90° และเส้นเอียง 45°/135°', ['วางฉากนั่งบนขอบบนของไม้ทีเสมอ', 'เส้นตั้ง: ให้ขอบตั้งฉากอยู่ทางซ้ายของฉาก ลากจากล่างขึ้นบน', 'เส้นเอียง: ลากจากล่างขึ้นบน ออกจากไม้ที'], ['วางฉากลอย ๆ บนกระดาษโดยไม่มีไม้ทีรองรับ']],
    ['sq30', 'ฉาก 30°/60° (30°/60° set square)', 'เส้นเอียง 30°, 60°, 120°, 150° และแกนของภาพไอโซเมตริก', ['ภาพไอโซเมตริก: แกนกว้างและลึกเอียง 30° จากแนวนอน ใช้ขอบ 30° ของฉาก', 'หมุน/พลิกฉากเพื่อเปลี่ยนมุม (ปุ่มในแถบล่าง)'], ['ใช้โปรแทรกเตอร์วัดมุม 30° หรือ 60° ทั้งที่ฉากทำได้']],
    ['comp', 'วงเวียน (Compass)', 'เขียนวงกลมและส่วนโค้ง', ['ปักเหล็กแหลมที่จุดตัดของเส้นศูนย์กลาง กางรัศมีตามแบบ (Ø ÷ 2)', 'เขียนส่วนโค้งก่อน แล้วจึงต่อเส้นตรงให้สัมผัส', 'ไส้วงเวียนเบอร์เดียวกับดินสอของเส้นชนิดนั้น'], ['ใส่ค่า Ø เป็นรัศมี']],
    ['scale', 'บรรทัดสเกล (Scale ruler)', 'วัดระยะและทำเครื่องหมายจุด', ['เลือกสเกลให้ตรงกับมาตราส่วนที่กำหนด (งานนี้ 1:1)', 'วัดจากจุดอ้างอิงจุดเดียวต่อเนื่องกัน เพื่อลดความคลาดเคลื่อนสะสม', 'ทำเครื่องหมายเบา ๆ ด้วยดินสอแข็ง'], ['ใช้บรรทัดสเกลเป็นไม้บรรทัดลากเส้น']],
    ['prot', 'โปรแทรกเตอร์ (Protractor)', 'วัดมุมที่ฉากทำไม่ได้ เช่น 20°, 37°', ['วางจุดศูนย์กลางของโปรแทรกเตอร์ที่จุดยอดมุม', 'ทำเครื่องหมายแล้วใช้ขอบตรงลากเส้น'], ['ใช้กับมุม 30°, 45°, 60°, 90°']],
    ['conn', 'ขอบตรงต่อจุด (Straightedge)', 'เส้นเอียงที่ไม่ใช่มุมมาตรฐาน', ['หาตำแหน่งปลายเส้นทั้งสองด้วยการวัด แล้วทาบขอบตรงผ่านจุดทั้งสอง', 'ลากจากจุดล่างขึ้นจุดบน'], ['ใช้ลากเส้นนอน/เส้นตั้งแทนไม้ทีและฉาก']],
    ['erase', 'ยางลบและแผ่นกันลบ (Eraser & shield)', 'ลบเส้นที่ผิด', ['ทาบแผ่นกันลบให้ช่องตรงกับเส้นที่จะลบ เพื่อไม่ให้เส้นข้างเคียงเสีย', 'เส้นที่ผิด (สีแดง ⚠) ต้องลบก่อนส่งงาน'], ['ลบโดยไม่ใช้แผ่นกันลบเมื่อมีเส้นอื่นอยู่ใกล้']],
  ];
  const dimc = `<div class="tcard" id="dtDimHelp"><h3>📏 การบอกขนาด (Dimensioning) แบบแตะ 2 จุด</h3><ol><li>กดปุ่ม <b>บอกขนาด</b> (ระบบเปลี่ยนเป็นดินสอ 2H ให้)</li><li>แตะ <b>จุดที่ 1</b> และ <b>จุดที่ 2</b> ที่ปลายสองข้างของขอบที่ต้องการบอกขนาด (มุมหรือจุดตัด)</li><li>ระบบวางเส้นบอกขนาดให้เอง ห่างรูป 10 mm ถ้ามีเส้นอยู่แล้วจะวางถัดออกไปอีก 7 mm ด้านไม่สวยกด <b>สลับด้าน ⇄</b></li><li>พิมพ์ <b>ตัวเลขขนาดจริง</b> ตามแบบ แล้วกด "ใส่ขนาด ✓"</li></ol><p><b>ภาพฉาย (Orthographic):</b> ระบบเลือกแนวนอน ↔ หรือแนวตั้ง ↕ ให้ เปลี่ยนได้ด้วยปุ่ม ↔ ↕ ↗ · ต้องการวัดหลายค่าจากจุดเดียวกัน ใช้แบบขนาน (Parallel) หรือแบบต่อเนื่อง (Chain)</p><div class="pic">${PIC.ortho}</div><p><b>ภาพไอโซเมตริก (Isometric):</b> บอกขนาดได้เฉพาะขอบที่ขนานแกน (เอียง 30° หรือแนวตั้ง) เส้นบอกขนาดขนานกับขอบนั้น เส้นช่วยขนานกับแกนอีกแกนหนึ่ง ห้ามใช้เส้นนอน-ตั้งแบบภาพฉาย เพราะระยะแนวนอนบนภาพ 3 มิติไม่ใช่ความยาวจริง (ขอบยาว 60 วัดแนวนอนได้แค่ 52)</p><div class="pic">${PIC.iso}</div></div>`;
  const cadc = `<div class="tcard" id="dtCadHelp"><h3>⌨ คำสั่งแบบโปรแกรมเขียนแบบ (CAD commands)</h3><ul><li><b>REC</b> สี่เหลี่ยม: แตะมุมแรก แล้วแตะมุมตรงข้าม หรือพิมพ์ <code>@กว้าง,สูง</code> เช่น <code>@60,40</code></li><li><b>POL</b> รูปหลายเหลี่ยม: พิมพ์จำนวนด้าน → แตะจุดศูนย์กลาง → เลือก <b>I</b> แนบในวงกลม (รัศมีถึงมุม) หรือ <b>C</b> แนบนอกวงกลม (รัศมี = ครึ่งระยะข้ามแบน เช่น หัวน็อต 6 เหลี่ยม) → พิมพ์รัศมี · หรือพิมพ์ <b>E</b> เพื่อกำหนดจากความยาวด้าน</li><li><b>เลือกหลายชิ้น:</b> ลากกรอบจากซ้ายไปขวา = <b>Window</b> (ต้องคลุมทั้งชิ้น) · ลากจากขวาไปซ้าย = <b>Crossing</b> (แตะโดนก็เลือก) · Shift+แตะ = เอาออก</li><li><b>M</b> ย้าย · <b>CO</b> คัดลอก · <b>MI</b> สะท้อน · <b>RO</b> หมุน · <b>SC</b> ย่อ/ขยาย · <b>AR</b> ทำซ้ำเป็นแถว/รอบจุด: เลือกวัตถุ → Enter → แตะจุดฐาน → แตะจุดปลายทาง หรือพิมพ์ <code>@dx,dy</code> หรือระยะ</li><li><b>BR</b> ตัดแยกเส้น (แตะจุดที่ 2 หรือ Enter = แยกที่จุดเดียว) · <b>J</b> รวมเส้นที่อยู่แนวเดียวกัน · <b>DIV</b>/<b>ME</b> แบ่งเส้นเป็นส่วนเท่า ๆ กัน/ตามระยะ (ได้จุดไว้ดูด)</li><li><b>DI</b> วัดระยะ · <b>LI</b> ดูข้อมูลวัตถุ · <b>ID</b> พิกัดจุด (นับจากจุด S)</li><li><b>Ctrl+Z</b> ย้อนกลับ · <b>Ctrl+Y</b> ทำซ้ำ · <b>Esc</b> ยกเลิก · <b>Enter/Space</b> จบคำสั่งหรือเรียกคำสั่งล่าสุดซ้ำ · <b>Del</b> ลบที่เลือก · <b>คลิกขวา</b> = Enter ระหว่างคำสั่ง หรือเปิดเมนูลัด</li><li><b>3D</b> (ปุ่มในแถบสถานะด้านล่าง หรือแท็บ 3 มิติ) เปิด/ปิดการเขียนภาพ 3 มิติแบบไอโซเมตริก: กริดไอโซ เส้นล็อกตามแกน 30°/90°/150° คำสั่ง C เขียนวงกลมไอโซ (วงรี) <b>BOX</b> เขียนกล่องจาก ยาว,ลึก,สูง · <b>F5</b> สลับระนาบ บน/ซ้าย/ขวา</li><li>ริบบอนแบ่งเป็นแท็บ: หน้าหลัก (เขียน/แก้ไข/เลเยอร์) · บอกขนาด/ข้อความ · เครื่องมือเขียนแบบ · 3 มิติ · วัด/อื่น ๆ · ปุ่มย้อนกลับ/ทำซ้ำอยู่มุมซ้ายบน</li><li>เส้นที่ได้จากทุกคำสั่งถูกตรวจเหมือนเขียนด้วยมือ ถ้าตำแหน่งไม่ตรงแบบจะเป็นสีแดง · การย้อนกลับไม่คืนคะแนนที่ถูกหักแล้ว</li></ul></div>`;
  const pens = `<div class="tcard"><h3>✏️ ดินสอและชนิดเส้น (Pencils & line types)</h3><ul><li><b>2H</b> (แข็ง-บาง): เส้นร่าง (Construction) เส้นศูนย์กลาง (Centre) เส้นบอกขนาดและเส้นช่วย</li><li><b>H</b> (ปานกลาง): เส้นประ (Hidden line) ขอบที่ถูกบัง</li><li><b>HB</b> (เข้ม-หนา): เส้นเต็มหนา (Visible line) ขอบที่มองเห็น</li></ul><p>ลำดับการเขียน: ร่างเส้นบางให้ครบก่อน → เน้นส่วนโค้ง/วงกลม → เน้นเส้นนอนจากบนลงล่าง → เน้นเส้นตั้งจากซ้ายไปขวา → เส้นเอียง → บอกขนาด</p><p>ความหนาเส้นตาม ISO 128: เส้นหนา 0.5 mm เส้นบาง 0.25 mm (อัตราส่วน 2:1)</p></div>`;
  const asmc = `<div class="tcard"><h3>${ICON.hatch}ภาพประกอบ (Assembly) ระดับ A</h3><ul><li><b>ลายตัด (Hatching):</b> แตะในพื้นที่ผิวตัด เลือกลายตามวัสดุ (ทั่วไป/เหล็ก · อโลหะ/พลาสติก · ทองแดง/ทองเหลือง) มุม 45°/135° และระยะห่าง ชิ้นที่ติดกันใช้ลายต่างทิศหรือระยะต่างกัน ชิ้นเดียวกันใช้ลายเดียวกัน (ISO 128-3)</li><li class="no">✗ ใส่ลายตัดที่เพลา สลัก โบลต์ นัต แหวน ลิ่ม ที่ถูกตัดตามแนวยาว</li><li><b>ชิ้นส่วนสำเร็จรูป:</b> สลักหัว โบลต์ นัต แหวน ตลับลูกปืน ใส่ขนาดตามแบบ แตะจุดวาง แล้วตัดส่วนที่ถูกบัง (สีส้ม) ด้วย ✂ Trim</li><li><b>ตารางรายการชิ้นส่วน:</b> แตะตารางเหนือตารางรายการ กรอกชื่อ จำนวน วัสดุ (ISO 7573 ลำดับ 1 อยู่แถวล่าง)</li><li><b>บอลลูน:</b> แตะในเนื้อชิ้นส่วน แล้วแตะตำแหน่งวงกลม หมายเลขตรงกับลำดับในตาราง เรียงเป็นแนวเดียวกัน (ISO 6433)</li></ul></div>`;
  const stdc = `<div class="tcard" id="dtStdHelp"><h3>📐 มาตรฐานงานเขียนแบบ (ISO 128 / ISO 129 / ISO 5456 · มอก.)</h3><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:4px 0 6px"><span>${projSymSVG('first')}<br><b>มุมที่ 1</b>: วัตถุอยู่ระหว่างผู้มองกับฉาก ภาพบนวางใต้ภาพหน้า ภาพด้านซ้ายวางทางขวา</span><span>${projSymSVG('third')}<br><b>มุมที่ 3</b>: ฉากอยู่ระหว่างผู้มองกับวัตถุ ภาพบนวางเหนือภาพหน้า ภาพด้านขวาวางทางขวา</span></div><ol>
<li><b>ชนิดเส้น:</b> ขอบที่มองเห็นจากทิศที่มองเป็นเส้นเต็มหนา ขอบที่ถูกบังเป็นเส้นประ (ภาพด้านซ้ายของมุมที่ 1 กับภาพด้านขวาของมุมที่ 3 มองจากคนละด้าน เส้นเดียวกันจึงอาจเป็นเส้นประในภาพหนึ่งและเส้นเต็มในอีกภาพ)</li>
<li><b>ทิศตัวเลข:</b> ขนาดแนวนอนเขียนตัวเลขแนวนอนเหนือเส้น ขนาดแนวตั้งหมุนตัวเลขอ่านจากล่างขึ้นบน วางทางซ้ายของเส้น</li>
<li><b>ไม่บอกขนาดซ้ำซ้อน:</b> ห้ามบอกขนาดย่อยครบทุกช่วงพร้อมขนาดรวม ตัดขนาดย่อยออก 1 ช่วง หรือใส่ขนาดรวมในวงเล็บ (60) เป็นขนาดอ้างอิง</li>
<li><b>เส้นช่วยบอกขนาด:</b> เว้นห่างขอบชิ้นงาน 1–2 mm ลากเลยหัวลูกศร 2–3 mm และไม่ลากข้ามภาพ</li>
<li><b>ตำแหน่งขนาด:</b> วางไว้ด้านนอกกลุ่มภาพ ไม่แทรกระหว่างภาพหน้า-ภาพบน หรือภาพหน้า-ภาพข้าง</li>
<li><b>หัวลูกศร:</b> ทรงเรียวแหลม ทึบ กว้าง:ยาว ≈ 1:3 (ยาว 3 mm) ขนาดเท่ากันทั้งแผ่น</li>
<li><b>เส้นร่าง/เส้นฉาย/เส้น 45°:</b> บางและจางกว่าเส้นบอกขนาดมาก หรือลบออกเมื่อลงเส้นจริงเสร็จ</li>
<li><b>ไม่เขียนชื่อภาพ</b> (FRONT VIEW, TOP VIEW, SIDE VIEW) เพราะตำแหน่งภาพและสัญลักษณ์ระบบการฉายบอกอยู่แล้ว</li>
<li><b>ตารางรายการ:</b> มีชื่องาน มาตราส่วน หน่วย (mm) และสัญลักษณ์ระบบการฉาย ตัวอักษรเขียนระหว่างเส้นบรรทัดร่างให้สูงเท่ากัน</li></ol></div>`;
  m.querySelector('.box').innerHTML = `<h2>คู่มือเครื่องมือเขียนแบบ <span class="en">(Drafting instruments guide)</span></h2><p>ในโต๊ะเขียนแบบเสมือน ทุกเส้นต้องมีเครื่องมือรองรับเหมือนเขียนจริง: เลือกดินสอ → เลือกชนิดเส้น → เลือกและวางเครื่องมือ → แตะจุดเริ่มบนขอบเครื่องมือ → พิมพ์ความยาว → กดลากเส้น ถ้าเลือกหรือวางผิด ระบบจะขึ้นสัญลักษณ์ ${warnIcon(16)} พร้อมคำอธิบายทันที</p><div class="tools">${stdc}${pens}${cadc}${dimc}${asmc}${C.map(([ic, t, use, dos, donts]) => `<div class="tcard"><h3>${ICON[ic]}${esc(t)}</h3><p><b>ใช้สำหรับ:</b> ${esc(use)}</p><ul>${dos.map(x => `<li>${esc(x)}</li>`).join('')}${donts.map(x => `<li class="no">✗ ${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div><div class="row"><button class="big" data-close="1">เข้าใจแล้ว เริ่มเขียน</button></div>`;
  m.hidden = false; m.onclick = e => { if (e.target.closest('[data-close]') || e.target === m) m.hidden = true; };
}

/* ---------------- boot ---------------- */
function boot() {
  ROOT.classList.add('dt');
  ROOT.innerHTML = `<div class="dt-top"><div class="ttl">โต๊ะเขียนแบบเสมือน</div><span class="pill md"></span><span class="pill"><span class="prog" style="display:inline-block;vertical-align:middle"><i></i></span> <span class="pct">0%</span></span><span class="pill timer">⏱ 00:00</span><button class="tb" data-top="new">งานใหม่</button><button class="tb" data-top="guide">คู่มือ</button><button class="tb mside" data-top="side">แบบงาน/ผู้ช่วย</button><button class="tb go submit" data-top="submit">ส่งงาน/ประเมิน</button></div>
  <div class="dt-ribbon" role="toolbar" aria-label="ริบบอนคำสั่ง (Ribbon)"></div><div class="dt-main"><nav class="dt-tools" aria-label="เครื่องมือเขียนแบบ"></nav><div class="dt-stage"><svg class="board" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="โต๊ะเขียนแบบและกระดาษ A4"><g class="gstat"></g><g class="gdraw"></g><g class="gtool"></g><g class="gover"></g><g class="gwarn"></g><g class="gxh"></g></svg><div class="dt-prop" id="dtProp" hidden></div><div class="dt-zoom" role="toolbar" aria-label="มุมมอง"><button data-z="in" aria-label="ขยาย" title="ขยาย (Zoom in)">+</button><button data-z="out" aria-label="ย่อ" title="ย่อ (Zoom out)">−</button><button data-z="paper" aria-label="พอดีกระดาษ" title="พอดีกระดาษ" style="font-size:15px">▭</button><button data-z="fit" aria-label="พอดีโต๊ะ" title="พอดีโต๊ะ" style="font-size:16px">⤢</button><select data-paper aria-label="ขนาดกระดาษ" title="ขนาดกระดาษตามมาตรฐาน ISO 216">${Object.entries(PAPERS).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select><button data-z="grid" aria-label="เส้นกริด" title="เปิด/ปิดเส้นกริดและเส้นเล็งแนว" style="font-size:16px">▦</button><button data-z="moveS" aria-label="ย้ายจุดเริ่ม S" title="ย้ายจุดเริ่ม S (จัดตำแหน่งรูปบนกระดาษ)" style="font-size:14px">📍S</button><button data-z="sheet" aria-label="ใบงาน" title="เปิด/ซ่อนใบงานแบบหน้าต่างลอย (ซูมดูรายละเอียดได้)" class="w">📄<small>ใบงาน</small></button><button data-z="layers" aria-label="เลเยอร์และสีเส้น" title="เลเยอร์ (Layer) และสีเส้น" class="w">▤<small>เลเยอร์</small></button><button data-z="tools" aria-label="ซ่อน/แสดงเครื่องมือ" title="ซ่อน/แสดงไม้ที ฉาก และเครื่องมือที่บังงาน" class="w">👁<small>เครื่องมือ</small></button><button data-z="pdf" aria-label="พิมพ์/บันทึก PDF" title="พิมพ์หรือบันทึกแบบงานเป็น PDF" style="font-size:11px;font-weight:700">PDF</button><button data-z="tbpos" aria-label="ย้ายแถบเครื่องมือ" title="ย้ายแถบเครื่องมือไว้ด้านบน/ด้านซ้าย" style="font-size:18px">⇅</button><button data-z="fs" aria-label="เต็มจอ" title="เต็มจอ (Fullscreen)" class="w">⛶<small>เต็มจอ</small></button></div><div class="dt-win" id="dtWin" hidden><div class="wh"><b>📄 ใบงาน</b><span class="sp"></span><button data-w="out" aria-label="ย่อภาพ">−</button><button data-w="in" aria-label="ขยายภาพ">+</button><button data-w="fit" aria-label="พอดี">⟲</button><button data-w="txt" aria-label="ซ่อน/แสดงข้อความ">≡</button><button data-w="close" aria-label="ปิด">✕</button></div><div class="wv" title="ลากเพื่อเลื่อน · ล้อเมาส์/บีบนิ้วเพื่อซูม · ดับเบิลคลิกเพื่อขยาย"></div><div class="wb"></div><div class="wr" aria-hidden="true"></div></div><div class="dt-lay" id="dtLay" hidden></div><div class="dt-toast" aria-live="polite"></div><div class="dt-ctx"></div></div><aside class="dt-side"><div class="tabs" role="tablist"></div><div class="pane"></div></aside></div>
  <div class="dt-cmd"><div class="cl"><div class="hist" aria-live="polite"></div><label class="cin"><span title="บรรทัดคำสั่ง (Command line)">⌨ Command:</span><input id="dtCmd" type="text" placeholder="พิมพ์คำสั่ง เช่น L (เส้น) C (วงกลม) TR (ตัด) O (ขนาน) F (มุมมน) DIM (บอกขนาด) แล้วกด Enter" autocomplete="off" spellcheck="false" autocapitalize="characters"></label></div><div class="dt-aid" role="toolbar" aria-label="ตัวช่วยเล็ง (Drafting aids)"></div></div>
  <div class="dt-modal" id="dtStart" hidden><div class="box"></div></div><div class="dt-modal" id="dtGuide" hidden><div class="box"></div></div><div class="dt-modal" id="dtRes" hidden><div class="box"></div></div><div class="dt-modal" id="dtTB" hidden><div class="box" style="max-width:640px"></div></div><div class="dt-modal" id="dtPL" hidden><div class="box" style="max-width:720px"></div></div>`;
  if (LS.get('dt-tbtop', 0)) ROOT.classList.add('tbtop'); setupSheet(); setupLayers(); U.colors = !!LS.get('dt-colors', 0); ROOT.querySelector('.dt-zoom').onchange = e => { if (e.target.dataset.paper != null) { if (S && !S.finished) setPaper(e.target.value); else { LS.set('dt-paper', e.target.value); ST.paper = e.target.value; } } }; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && ROOT.classList.contains('fs')) { ROOT.classList.remove('fs'); document.documentElement.classList.remove('dtfs'); unlockLand(); if (!U.tbWas) ROOT.classList.remove('tbtop'); syncZoomBar(); setTimeout(() => { applyView(); renderAll(); }, 120); } });
  setupAid(); setupFree(); U.ghostOff = !!LS.get('dt-ghost-off', 0); U.ui = LS.get('dt-ui', 'cad'); ROOT.classList.toggle('cad', U.ui === 'cad'); buildRibbon(); setupCmd(); setupCC(); setupProp();
  U.grid = !!LS.get('dt-grid', 0); { const gb = ROOT.querySelector('[data-z=grid]'); if (gb) gb.setAttribute('aria-pressed', U.grid); } renderAidBar();
  svg = ROOT.querySelector('svg.board'); gStat = svg.querySelector('.gstat'); gDraw = svg.querySelector('.gdraw'); gOver = svg.querySelector('.gover'); gTool = svg.querySelector('.gtool'); gWarn = svg.querySelector('.gwarn');
  buildToolbar(); ctxEvents(); setupPointer();
  ROOT.addEventListener('input', e => { if (e.target.matches && (e.target.matches('input[data-calc]') || e.target.id === 'dtLN')) calcBadge(e.target); }); ROOT.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('input')) setTimeout(() => calcBadge(null), 150); });
  ROOT.querySelector('.dt-zoom').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = U.view; const z = b.dataset.z; if (z === 'grid') { U.grid = !U.grid; LS.set('dt-grid', U.grid ? 1 : 0); b.setAttribute('aria-pressed', U.grid); renderStatic(); renderOver(); renderAidBar(); info(U.grid ? `เปิดเส้นกริด ${fmt(aid().gsp)} mm` : 'ปิดเส้นกริด', U.grid ? 'เส้นเล็งแนวจะแสดงตามจุดที่ชี้ ข้อความที่ลากจะดูดเข้าแนวกึ่งกลางภาพ' : ''); return; } if (z === 'pdf') { if (S && S.finished && S.result) printSubmit(); else printDrawing(); return; } if (z === 'tools') { cycleTools(); return; } if (z === 'layers') { toggleLayers(); return; } if (z === 'fs') { toggleFS(); return; } if (z === 'sheet') { openSheet(); return; } if (z === 'tbpos') { toggleTbPos(); return; } if (z === 'moveS') { if (!S || S.finished) return; U.moveS = !U.moveS; if (U.moveS) { fitPaper(); info('ย้ายจุดเริ่ม S', 'แตะตำแหน่งใหม่บนกระดาษ หรือกด "จัดกลางกระดาษอัตโนมัติ" เส้นที่เขียนไว้จะย้ายตามไปด้วย'); } renderAll(); return; } if (z === 'in') zoomAt(1.3, v.x + v.w / 2, v.y + v.h / 2); else if (z === 'out') zoomAt(1 / 1.3, v.x + v.w / 2, v.y + v.h / 2); else if (z === 'paper') fitPaper(); else fitBoard(); renderOver(); renderDraw(); };
  ROOT.querySelector('.dt-top').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.top; if (k === 'new') openStart(); else if (k === 'guide') openGuide(); else if (k === 'side') ROOT.querySelector('.dt-side').classList.toggle('open'); else if (k === 'submit') { if (S && S.finished) showResult(); else if (S) trySubmit(); } };
  ROOT.querySelector('.dt-side .pane').onclick = e => { if (e.target.closest('.ref')) { openSheet(true); return; } if (e.target.closest('[data-auto]')) { ROOT.querySelector('.dt-side').classList.remove('open'); autoSetup(); } };
  ROOT.querySelector('.dt-side .tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; U.side = b.dataset.tab; renderSide(); };
  new ResizeObserver(() => { applyView(); }).observe(svg);
  // initial task from URL or saved
  const q = new URLSearchParams(location.search); const code = (q.get('t') || '').toUpperCase(); const cur = LS.get('dt-cur-v1', null);
  if (q.get('free') === '1' || code === 'FREE') { const fs = LS.get('dt-free-v1', null); ST.kind = q.get('k') === 'iso' ? 'iso' : (fs ? fs.kind : 'ortho'); startFree(fs && !fs.finished ? fs : null); }
  if (q.get('pj')) ST.proj = q.get('pj') === '3' ? 'third' : 'first';
  else if (code && PARTS.some(p => p.code === code)) { ST.kind = q.get('k') === 'iso' && PARTS.find(p => p.code === code).iso ? 'iso' : 'ortho'; ST.mode = q.get('m') === 'test' || ASG ? 'test' : 'tut'; if (ASG) { ST.limit = ASG.tl; ROOT.classList.add('asg'); } ST.lvl = PARTS.find(p => p.code === code).lvl; if (cur && !cur.finished && cur.code === code && cur.kind === ST.kind && cur.mode === ST.mode && (cur.kind !== 'ortho' || (cur.proj || 'first') === ST.proj) && (!ASG || (cur.stu && cur.stu.n === ASG.n))) { S = cur; S.t0 = Date.now(); ensureS(); TK = buildTask(S.code, S.kind, S.off); fitView(); renderStatic(); renderAll(); startTimer(); } else startTask(code); }
  else { S = null; ST.kind = 'ortho'; newSession({ code: 'B01', kind: 'ortho', mode: 'tut', hand: 'R', demo: true }); renderStatic(); renderAll(); openStart(); }
  window.addEventListener('beforeunload', () => { if (S && !S.finished) { S.used = elapsed(); S.t0 = Date.now(); save(); } });
  if (isPhone()) { ROOT.classList.add('phone'); const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'dt-fsfab'; fab.innerHTML = '⛶<small>เต็มจอ</small>'; fab.title = 'เต็มจอ + หมุนแนวนอน'; fab.onclick = () => toggleFS(true); ROOT.appendChild(fab);
    const ori = () => { if (ROOT.classList.contains('fs')) setTimeout(refit, 300); }; if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', ori); else window.addEventListener('orientationchange', ori); }
}
// expose a tiny API for automated tests
window.DT = { _dim: (p1, p2, val) => { S.pencil = '2H'; U.dimKind = 'A'; U.dimAx = null; U.dimFlip = null; U.dimPts = [p1, p2]; planAuto(); U.dimVal = String(val); doDim(); return S.dims.at(-1); }, dimStatus, letterStatus, startFree, setRef, get U() { return U; }, _fit: () => fitsFrame(layoutBox(TK)), num, cmdRun, setUI, rbDo, aid, aim, nearestSnap, aidToggle, angList, _ell: (c, R, rot, t0 = 0, t1 = 360) => makeEll({ c, rx: R * Math.sqrt(1.5), ry: R * Math.SQRT1_2, rot, R, t0, t1 }, S.lt, S.pencil), _trimEll: p => { const e = live(S.ells).find(x => ellDist(x, p) < .5); if (e) trimEll(e, p); return !!e; }, get S() { return S; }, get TK() { return TK; }, coverage, computeScore, coachNext, startTask: (c, k, m, pj) => { ST.kind = k || 'ortho'; ST.mode = m || 'tut'; ST.proj = pj || 'first'; startTask(c); }, _addLine: (a, b) => addLine(a, b, 'test'), _addArc: (c, r, a0, a1) => { U.comp = { c, r: String(r), a0: String(a0), a1: String(a1), full: a1 - a0 >= 359.5 }; doArc(); }, finish, _set: o => { Object.assign(S, o); renderAll(); }, dimStatus, letterStatus, asmStatus, _hatch: (id, o) => { const R = regOf(id); U.hat = { pat: 'gen', ang: 45, sp: 3, ...(o || {}) }; U.hatAuto = !o; S.tool = 'hatch'; S.pencil = '2H'; doHatch(R.tp); }, _bal: (p, c, n) => { S.tool = 'bal'; U.balN = n; U.balP = p; doBal(c); }, _plist: rows => { S.plist = rows; bump(); }, _lib: (o, P) => { U.lib = o; U.libP = P; placeLib(); }, _trim: (p) => trimAt(p, 1), openPL };
boot();
})();
