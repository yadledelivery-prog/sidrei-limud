// קורא ספרים: דף שמתהפך עם האצבע, זום בצביטה או בנגיעה כפולה, ונגיעה בצדדים לדפדוף. לא מכיר את האפליקציה, הכול עובר דרך o
const TURN = 105, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** o: i, n, rtl, page(i,W,H,q)→{cv,w,h}|null, ribbon(i)→צבע|'', turned(i), tap(), end(), fail(e) */
export function reader(st, o) {
  let i = o.i, z = 1, x = 0, y = 0, an = null, ratio = 1.42, dead = 0, sharp, tapT; const L = new Map(), s = o.rtl ? 1 : -1;
  const W = () => st.clientWidth - 20, H = () => st.clientHeight - 16;
  const fit = r => { const w = Math.min(W(), H() / r); return [Math.round(w), Math.round(w * r)] };
  function size(l, w, h) { l.w = w; l.h = h; l.el.style.cssText += `;width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px` }
  function leaf(k) {
    let l = L.get(k); if (l) return l; const el = document.createElement('div'); el.className = 'leaf'; el.innerHTML = '<div class="lin"><button type="button" class="rbn" data-a="bmk" aria-label="עריכת הסימנייה"></button><i class="shd2"></i></div>';
    l = { el, in: el.firstChild, k, q: 0 }; size(l, ...fit(ratio)); L.set(k, l); st.append(el); rib(l); load(l, 1); return l;
  }
  async function load(l, q) {
    try { const p = await o.page(l.k, W(), H(), q); if (dead || L.get(l.k) !== l || !p || q < l.q) return; l.q = q; ratio = p.h / p.w; size(l, p.w, p.h); const old = l.cv; l.cv = p.cv; old ? old.replaceWith(p.cv) : l.in.prepend(p.cv); if (old) old.width = 0; el(l); if (l.k === i) { stack(l); o.shown?.(p.cv) } } catch (e) { if (!dead && L.get(l.k) === l && l.k === i) o.fail(e) }
  }
  const stack = l => { st.style.setProperty('--w', l.w + 'px'); st.style.setProperty('--h', l.h + 'px') };
  const el = l => l.el.classList.add('rdy');
  const rib = l => { const c = o.ribbon(l.k), b = l.el.querySelector('.rbn'); b.hidden = !c; b.style.background = c || '' };
  const zoom = l => l.in.style.transform = z === 1 && !x && !y ? '' : `translate(${x}px,${y}px) scale(${z})`;
  function pose(l, p) { l.el.style.transform = p ? `rotateY(${s * TURN * p}deg)` : ''; l.el.style.setProperty('--p', p.toFixed(3)); st.style.setProperty('--p', p.toFixed(3)) }
  function layer(top, under) { for (const l of L.values()) { l.el.className = l.el.className.replace(/ (top|und)\b/g, ''); if (l === top) l.el.className += ' top'; else if (l === under) l.el.className += ' und' } }
  function show() {
    const c = leaf(i); for (const l of L.values()) pose(l, 0); layer(c); zoom(c); stack(c); if (z > 1) crisp(); if (c.cv) o.shown?.(c.cv);
    for (const k of [i + 1, i - 1]) if (k >= 0 && k < o.n) zoom(leaf(k));
    for (const [k, l] of L) if (Math.abs(k - i) > 1) { l.el.remove(); if (l.cv) l.cv.width = 0; L.delete(k) }
    st.style.setProperty('--a', i / Math.max(1, o.n - 1)); // עובי הדפים שנקראו ושנשארו
  }
  function crisp() { clearTimeout(sharp); sharp = setTimeout(() => { const l = L.get(i); if (l && z > l.q * 1.15) load(l, Math.min(z, 4)) }, 220) }
  function run(l, a, b, done) {
    const t0 = performance.now(), ms = still() ? 1 : Math.max(140, 460 * Math.abs(b - a)); const end = () => { cancelAnimationFrame(an.r); an = null; pose(l, b); done() };
    const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; pose(l, a + (b - a) * e); if (k < 1) an.r = requestAnimationFrame(f); else end() }; an = { end, r: requestAnimationFrame(f) };
  }
  function begin(to) { const nx = to > i, a = leaf(i), b = leaf(to), top = nx ? a : b; if (z > 1) y = Math.max(0, (b.h * z - st.clientHeight) / 2); zoom(b); layer(top, nx ? b : a); pose(top, nx ? 0 : 1); return { to, nx, top } }
  function finish(t, p, ok) { run(t.top, p, (t.nx ? 1 : 0) ^ !ok, () => { if (ok) { i = t.to; o.turned(i) } show() }) }
  function go(to) { an?.end(); if (to === i) return; if (to < 0 || to >= o.n) return o.end(to); const t = begin(to); finish(t, t.nx ? 0 : 1, true) }
  function bound() { const l = leaf(i), mx = Math.max(0, (l.w * z - st.clientWidth) / 2), my = Math.max(0, (l.h * z - st.clientHeight) / 2); x = clamp(x, -mx, mx); y = clamp(y, -my, my); if (z <= 1.02) z = 1, x = y = 0 }
  function setZ(nz, cx, cy) { const px = (cx - x) / z, py = (cy - y) / z; z = clamp(nz, 1, 5); x = cx - px * z; y = cy - py * z }
  const rel = e => { const r = st.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] };
  // ---------- מגע ----------
  const P = new Map(); let g = null, last = null;
  st.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || e.button > 0) return; an?.end(); P.set(e.pointerId, rel(e)); try { st.setPointerCapture(e.pointerId) } catch { }
    if (P.size === 2) { if (g?.t) finish(g.t, g.p, false), an?.end(); const [a, b] = [...P.values()]; g = { pinch: 1, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z, x, y } }
    else if (P.size === 1) g = { s: rel(e), at: performance.now(), x, y, z };
  });
  st.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !g) return; P.set(e.pointerId, rel(e));
    if (g.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; z = clamp(g.z * d / g.d, .85, 5); x = mx - (g.m[0] - g.x) / g.z * z; y = my - (g.m[1] - g.y) / g.z * z; return zoom(leaf(i)) }
    const q = rel(e), dx = q[0] - g.s[0], dy = q[1] - g.s[1]; g.dx = dx; g.mv = g.mv || Math.hypot(dx, dy) > 9; if (!g.mv) return;
    if (z > 1) { x = g.x + dx; y = g.y + dy; const w = x; bound(); g.over = w - x; return zoom(leaf(i)) }
    if (!g.t) { if (g.no || Math.abs(dy) > Math.abs(dx) * 1.3) return; const to = i + (dx * s > 0 ? 1 : -1); if (to < 0 || to >= o.n) { g.no = 1; return } g.t = begin(to); g.b = dx }
    const f = clamp((dx * s) * (g.t.nx ? 1 : -1) / (leaf(i).w * .92), 0, 1); g.f = f; g.p = g.t.nx ? f : 1 - f; if (!still()) pose(g.t.top, g.p);
  });
  const up = e => {
    if (!P.delete(e.pointerId) || !g) return; const h = g;
    if (h.pinch) { if (P.size) return; g = null; if (z < 1.02) z = 1; bound(); for (const l of L.values()) zoom(l); return crisp() }
    g = null; const ms = performance.now() - h.at; if (e.type === 'pointercancel') { if (h.t) finish(h.t, h.p, false); return }
    if (h.t) return finish(h.t, h.p, h.f > .32 || h.f > .05 && ms < 320);
    if (h.mv) { for (const l of L.values()) zoom(l); if (z > 1 && Math.abs(h.over || 0) > 70) go(i + (h.over * s > 0 ? 1 : -1)); return }
    if (ms > 450) return; const q = rel(e), dbl = last && performance.now() - last.at < 300 && Math.hypot(q[0] - last.q[0], q[1] - last.q[1]) < 40, side = Math.abs(q[0]) > st.clientWidth * .3;
    if (side && !dbl) { last = null; return go(i + (q[0] * s < 0 ? 1 : -1)) } // בספר עברי צד שמאל מתקדם
    if (dbl) { clearTimeout(tapT); last = null; if (z > 1) z = 1, x = y = 0; else setZ(2.2, ...q); bound(); for (const l of L.values()) zoom(l); return crisp() }
    last = { at: performance.now(), q }; tapT = setTimeout(() => o.tap(), 290);
  };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) { setZ(z * Math.exp(-e.deltaY / 200), ...rel(e)) } else if (z > 1) { x -= e.deltaX; y -= e.deltaY } else return; bound(); for (const l of L.values()) zoom(l); crisp() }, { passive: false });
  let rw = st.clientWidth, rh = st.clientHeight; const ro = new ResizeObserver(() => { if (Math.abs(st.clientWidth - rw) < 2 && Math.abs(st.clientHeight - rh) < 2) return; rw = st.clientWidth; rh = st.clientHeight; if (!rw || !rh) return; clearTimeout(ro.t); ro.t = setTimeout(reset, 120) }); ro.observe(st);
  function reset() { if (dead) return; an?.end(); for (const l of L.values()) { l.el.remove(); if (l.cv) l.cv.width = 0 } L.clear(); z = 1; x = y = 0; show() }
  st.classList.toggle('rtl', !!o.rtl); show();
  return { go, reset, at: () => i, next: d => go(i + d), refresh: () => L.forEach(rib), destroy() { dead = 1; ro.disconnect(); clearTimeout(tapT); clearTimeout(sharp); if (an) cancelAnimationFrame(an.r); L.forEach(l => { if (l.cv && l.k !== i) l.cv.width = 0 }); L.clear() } };
}
