import * as C from './core.js';
import * as MT from './meet.js';
import * as CN from './count.js';
import * as GS from './gsync.js';
import * as AI from './ai.js'; import * as T from './theme.js'; import * as K from './hizuk.js'; import * as Y from './yashar.js'; import * as P from './pdf.js'; import { reader } from './reader.js'; import NEWS from '../public/news.json';
const { esc, gem, sets, all, get, put, del, setS, dkey, hhmm } = C;
const $ = q => document.querySelector(q), HOSTED = !!(window.claude && window.claude.use);
const HD = C.HDate, DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], DL = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const COL = ['#7a1f33', '#1c6a8c', '#8a5a14', '#3f6b3a', '#5b3f86', '#a2462a'], colOf = n => COL[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];
const dur = m => !m ? '0 דק׳' : m < 60 ? m + ' דק׳' : Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' שע׳';
const today = () => dkey(new Date()), now = () => C.hebNow(sets()), pday = () => C.parshaDay(sets());
const ic = { grid: 'M4 4h6v7H4zM14 4h6v7h-6zM4 14h6v6H4zM14 14h6v6h-6z', cpy: 'M9 9h11v11H9zM5 15H4V4h11v1', sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1', books: 'M4 4h4v16H4zM8 4h4v16H8zM13 5l4-1 4 15-4 1z', scroll: 'M5 3v18M19 3v18M5 6h14v12H5M3 3h4M17 3h4M3 21h4M17 21h4M9 10h6M9 14h6', cal: 'M3 5h18v16H3zM3 10h18M8 2v5M16 2v5', sum: 'M4 20V10M10 20V4M16 20v-7M22 20H2', mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v4', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M4 12h2M18 12h2M12 4v2M12 18v2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M6.5 17.5l1.4-1.4M16.1 7.9l1.4-1.4', mark: 'M6 3h12v18l-6-4-6 4z', x: 'M5 5l14 14M19 5L5 19', ok: 'M4 12l5 5L20 6', back: 'M9 5l7 7-7 7', fwd: 'M15 5l-7 7 7 7', plus: 'M12 4v16M4 12h16', play: 'M7 4l13 8-13 8z' };
const I = (n, f) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${f ? ' style="fill:currentColor"' : ''}><path d="${ic[n]}"/></svg>`;
const btn = (a, l, c = '', x = '') => `<button type="button" class="${c}" data-a="${a}" ${x}>${l}</button>`;
let tab = 'today', view = null, sheet = null, calY = 0, calM = 0, sumR = 'week', sumOff = 0, chat = [], rec = null, undo = null, filt = '';
const TABS = [['today', 'היום', 'sun'], ['books', 'ספרים', 'books'], ['smt', 'שמו״ת', 'scroll'], ['cal', 'לוח', 'cal'], ['sum', 'סיכום', 'sum']];

// ---------- רישום ----------
const log = o => put('logs', { id: C.uid(), d: today(), at: Date.now(), m: 0, n: 0, ...o });
function markUnits(b, idx, mins = 0) {
  const prev = JSON.stringify(b), nb = { ...b, done: { ...b.done } }, fresh = idx.filter(i => !nb.done[i]);
  idx.forEach(i => nb.done[i] ??= today()); if (idx.length) nb.pos = Math.min(Math.max(...idx) + 1, C.total(b) - 1);
  const a = C.unit(b, idx[0]), z = C.unit(b, idx[idx.length - 1]);
  if (C.total(b) && Object.keys(nb.done).length >= C.total(b) && !nb.fin) nb.fin = today();
  put('books', nb); const l = log({ b: b.id, t: b.he + (idx.length ? ', ' + a.name + (idx.length > 1 ? ' עד ' + gem(z.n) : '') : ''), n: idx.length, m: mins });
  undo = () => { put('books', JSON.parse(prev)); del('logs', l.id) }; return l;
}
function toggleUnit(b, i) {
  if (!b.done[i]) return markUnits(b, [i]);
  const nb = { ...b, done: { ...b.done } }; delete nb.done[i]; delete nb.fin; put('books', nb);
  const l = all('logs').filter(l => l.b === b.id && l.n === 1 && l.t === b.he + ', ' + C.unit(b, i).name).pop(); if (l) l.m ? put('logs', { ...l, n: 0 }) : del('logs', l.id);
}
const smtOf = p => get('smt', p.id)?.a || [];
// כל עלייה נספרת בשלושה חלקים: q = [מקרא א׳, מקרא ב׳, תרגום]. a = העליות שהושלמו בשלושתם. רשומה ישנה בלי q נחשבת שלמה בכל החלקים
const N7 = [1, 2, 3, 4, 5, 6, 7], KS = ['מקרא א׳', 'מקרא ב׳', 'תרגום'];
const partsOf = p => { const r = get('smt', p.id); return r?.q || KS.map(() => r?.a || []) };
const vav = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ו' + l[l.length - 1];
const leftTxt = p => partsOf(p).map((x, k) => x.length === 7 ? '' : KS[k] + (x.length ? ` (${7 - x.length} עליות)` : '')).filter(Boolean).join(', ');
function logTxt(p, q) {
  const al = x => x.length === 7 ? '' : 'עלייה ' + x.map(gem).join(', '), h = 'שמו״ת ' + p.he;
  if (q.every(x => String(x) === String(q[0]))) return h + (q[0].length && q[0].length < 7 ? ', ' + al(q[0]) : '');
  return h + ': ' + q.map((x, k) => x.length ? KS[k] + (x.length < 7 ? ' ' + al(x) : '') : '').filter(Boolean).join('; ');
}
const snapSmt = ps => { const id = new Set(ps.map(p => p.id)), r = ps.map(p => JSON.stringify(get('smt', p.id) || { id: p.id, a: [], q: [[], [], []], he: p.he, d: '' })), f = () => all('logs').filter(l => id.has(l.s)), L = f().map(l => JSON.stringify(l)); return () => { const keep = new Set(L.map(x => JSON.parse(x).id)); f().forEach(l => keep.has(l.id) || del('logs', l.id)); L.forEach(x => put('logs', JSON.parse(x))); r.forEach(x => put('smt', JSON.parse(x))) } };
function putParts(p, q, d) { const r = get('smt', p.id), a = N7.filter(i => q.every(x => x.includes(i))); put('smt', { id: p.id, a, q, he: p.he, d: a.length === 7 ? (r?.d || d || today()) : '' }); return a }
function unlog(p, list, ks) {
  all('logs').filter(l => l.s === p.id).forEach(l => { const o = l.q || KS.map(() => l.al || []), q = o.map((x, k) => ks.includes(k) ? x.filter(i => !list.includes(i)) : x); if (String(o.map(x => x.length)) === String(q.map(x => x.length))) return; const al = (l.al || []).filter(i => !list.includes(i)); q.some(x => x.length) || l.m ? put('logs', { ...l, q, al, n: al.length, t: logTxt(p, q) }) : del('logs', l.id) });
}
function setParts(p, list, ks, on = true) {
  const old = partsOf(p), was = smtOf(p), back = snapSmt([p]), nw = KS.map((_, k) => ks.includes(k) ? list.filter(i => !old[k].includes(i)) : []);
  const a = putParts(p, old.map((x, k) => !ks.includes(k) ? x : on ? [...new Set([...x, ...list])].sort() : x.filter(i => !list.includes(i))));
  if (!on) unlog(p, list, ks); else if (nw.some(x => x.length)) {
    const l = all('logs').find(l => l.s === p.id && l.d === today() && l.q), q = nw.map((x, k) => [...new Set([...(l?.q[k] || []), ...x])].sort()), al = [...(l?.al || []), ...a.filter(i => !was.includes(i))], o = { s: p.id, t: logTxt(p, q), q, al, n: al.length };
    l ? put('logs', { ...l, ...o, at: Date.now() }) : log(o);
  }
  undo = back;
}
const setAliyot = (p, list, on = true) => setParts(p, list, [0, 1, 2], on);
// מה מסמנים בסיום עלייה, לפי מה שקוראים עכשיו
const mode = () => sets().smtM || 'all';
function need(p, i) { const q = partsOf(p), m = KS.map((_, k) => k).filter(k => !q[k].includes(i)); return mode() === 't' ? m.filter(k => k === 2) : mode() === 'm' ? m.filter(k => k < 2).slice(0, sets().twice ? 2 : 1) : m }
const doneToast = p => { const l = leftTxt(p); toast(l ? `פרשת ${p.he}, נשאר: ${l}` : `פרשת ${p.he} הושלמה. יישר כוח!`, 1) };
const dailyDone = (k, id) => get('logs', 'd_' + k + '_' + id);
function toast(t, u) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>${u ? btn('undo', 'ביטול') : ''}`; e.className = 'on'; clearTimeout(toast.k); toast.k = setTimeout(() => e.className = '', 5000) }

// ---------- היום ----------
const sunSvg = (x, y) => `<g class="sunc" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${[...Array(12)].map((_, i) => `<path d="M-2.6 -15L0 -${i % 2 ? 20 : 23}L2.6 -15Z" transform="rotate(${i * 30})"/>`).join('')}<circle r="12.5"/></g>`;
// צורת הירח של אותו לילה. החלק המואר מימין כשהירח מתמלא, ומשמאל כשהוא מתמעט
function moonSvg(x, y, d = new Date(), R = 17) { const a = C.moonAge(d), c = Math.cos(a * Math.PI / 180), rx = Math.abs(c) * R; return `<g class="moon" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${R}" class="mb0"/><path d="M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx.toFixed(2)} ${R} 0 0 ${c > 0 ? 0 : 1} 0 ${-R}Z"${a > 180 ? ' transform="scale(-1 1)"' : ''}/><circle r="${R}" class="mr"/></g>` }
const WN = ['משמרת ראשונה', 'משמרת שנייה', 'משמרת שלישית'], watchAt = n => n && Date.now() >= n.l[3].t ? n.w.findIndex(([a, b]) => Date.now() >= a && Date.now() < b) : -1;
// הלילה: המרחק בין הזמנים לפי הזמן שעובר באמת. הזמנים הצמודים בקצוות מקבלים כיתוב מרוחק עם קו, כדי שלא יסתירו זה את זה
const NL = { 'צאת': [518, 158, 138], 'ר״ת': [564, 34, 64], 'עלות': [76, 34, 64], 'טו״ת': [122, 158, 138] }; // מקום הכיתוב: מרכז, גובה השורה הראשונה, גובה קצה הקו
function arcN(n) {
  const W = 640, H = 170, L = n.l, t = Date.now(), t0 = +L[0].t, at = d => Math.max(0, Math.min(1, (d - t0) / (L.at(-1).t - t0))), y = p => 138 - Math.sin(Math.PI * p) * 108, x = p => 48 + (W - 96) * (1 - p), f = v => v.toFixed(1);
  const seg = (a, b) => [...Array(25)].map((_, i) => { const p = a + (b - a) * i / 24; return f(x(p)) + ' ' + f(y(p)) }), on = t >= L[3].t, hrs = []; for (let h = Math.ceil(t0 / 36e5) * 36e5; h < L.at(-1).t; h += 36e5) hrs.push(`M${f(x(at(h)))} 138v-6`);
  const lbl = m => { const X = x(at(m.t)), Y = y(at(m.t)), [lx, ly, le] = NL[m.k] || [X, m.k === 'חצות' ? Y + 26 : 164], ln = le && (le < Y ? `M${f(X)} ${f(Y)}L${lx + (X - lx) * .35} ${le}` : `M${f(X)} ${f(Y)}V${le}L${lx + Math.sign(X - lx) * 24} ${ly - 11}`); return `${ln ? `<path d="${ln}" class="ld"/>` : ''}<circle cx="${f(X)}" cy="${f(Y)}" r="4" class="dot"/><text x="${f(lx)}" y="${f(ly + (NL[m.k] && le > Y ? 6 : 0))}">${m.k}</text><text x="${f(lx)}" y="${f(ly + (NL[m.k] && le > Y ? 26 : 20))}" class="tm">${hhmm(m.t)}</text>` };
  return `<svg class="arc nt${on ? ' won' : ''}" viewBox="0 -16 ${W} ${H + 40}" role="img" aria-label="מהלך הלילה: ${L.map(m => m.n + ' ' + hhmm(m.t)).join(', ')}"><path d="M${seg(0, 1).join('L')}Z" class="sky"/>${n.w.map(([a, b], i) => { const p = at(a), q = at(b); return `<path class="w${i}" d="M${f(x(p))} 138L${seg(p, q).join('L')}L${f(x(q))} 138Z"/>` }).join('')}<path d="${hrs.join('')}" class="hr"/><path d="M${seg(0, 1).join('L')}" class="ln"/>${[[196, 26], [22, 84], [242, 6], [408, 8], [452, 30], [618, 84]].map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="1.8" class="dot"/>`).join('')}${L.map(lbl).join('')}${moonSvg(x(at(t)), y(at(t)) - 18)}</svg>`;
}
function arc(z) { const n = C.nightZ(sets()); if (n) return arcN(n);
  const g = n => z.find(x => x.n.startsWith(n)).t, r = g('הנץ'), s = g('שקיעה'), t = Date.now(), W = 640, H = 170, x = d => 70 + (W - 140) * (1 - Math.max(-.12, Math.min(1.12, (d - r) / (s - r)))), y = d => { const f = (d - r) / (s - r); return 138 - Math.sin(Math.PI * Math.max(0, Math.min(1, f))) * 108 + (f < 0 || f > 1 ? 14 : 0) };
  const pts = [...Array(41)].map((_, i) => { const d = +r + (s - r) * i / 40; return x(d).toFixed(1) + ' ' + y(d).toFixed(1) });
  const mk = [['הנץ', 'הנץ', 0], ['סוף זמן ק״ש (מג״א)', 'ק״ש', 1], ['חצות', 'חצות', 1], ['מנחה גדולה', 'מנחה ג׳', 1], ['מנחה קטנה', 'מנחה ק׳', 1], ['שקיעה', 'שקיעה', 0]].map(([n, l, up]) => { const d = g(n), X = x(d), Y = y(d), G = l === 'מנחה ג׳', Z = X + (l === 'ק״ש' ? -8 : l === 'מנחה ק׳' ? 20 : G ? 13 : 0), T0 = G ? 106 : Y + 26; return `${G ? `<path d="M${X} ${Y}L${X - 12} 50V88" class="ld"/>` : ''}<circle cx="${X}" cy="${Y}" r="4" class="dot"/><text x="${Z}" y="${T0}">${l}</text><text x="${Z}" y="${T0 + 21}" class="tm">${hhmm(d)}</text>` }).join('');
  return `<svg class="arc" viewBox="0 -16 ${W} ${H + 40}" role="img" aria-label="מהלך היום: הנץ ${hhmm(r)}, שקיעה ${hhmm(s)}"><path d="M${pts.join('L')}Z" class="sky"/><path d="M${pts.join('L')}" class="ln"/>${mk}${sunSvg(x(t), y(t) - 17)}</svg>`;
}
const nextZ = z => z.find(x => x.t > new Date());
function alTiles(p) {
  const q = partsOf(p), dy = p === C.currentParsha(pday()) ? pday().getDay() + 1 : 0;
  return `<div class="pg"><span></span>${N7.map(i => `<b class="${i === dy ? 'td' : ''}">${gem(i).replace('׳', '')}</b>`).join('')}${KS.map((n, k) => btn('ptall', n, 'lnk', `data-p="${p.id}" data-k="${k}" aria-label="${n}, כל הפרשה"`) + N7.map(i => { const on = q[k].includes(i); return btn('pt', on ? I('ok') : '', on ? 'on' : '', `data-p="${p.id}" data-k="${k}" data-i="${i}" aria-pressed="${on}" aria-label="${n}, עלייה ${gem(i)}"`) }).join('')).join('')}</div>`;
}
// מה שבוצע יורד לרקע כשורה שקטה. מה שנשאר מוצג עם כפתור אחד. הסימון המפורט לפי עליות בחלון 'par'
function steps(p) {
  const q = partsOf(p); if (smtOf(p).length === 7) return `<div class="stp"><p class="dn">${I('ok')}<span>${KS.join(', ')}: בוצע</span></p>${btn('par', 'תיקון', 'lnk', `data-p="${p.id}"`)}</div>`;
  return `<ul class="stp">${KS.map((n, k) => { const x = q[k].length; return x === 7 ? `<li class="dn">${I('ok')}<span>${n}: בוצע</span></li>` : `<li><div><b>${n}</b><small>${x ? `${x} מתוך 7 עליות` : 'עוד לא התחיל'}</small></div>${btn('ptall', 'בוצע', 'sec', `data-p="${p.id}" data-k="${k}" aria-label="${n}, כל הפרשה בוצע"`)}</li>` }).join('')}</ul>${btn('par', 'סימון לפי עליות', 'lnk', `data-p="${p.id}"`)}`;
}
const b3 = (q, i) => `<i class="b3">${q.map(x => `<u style="--f:${i ? +x.includes(i) : x.length / 7}"></u>`).join('')}</i>`;
// פרשה נפתחת רק בצאת השבת של הפרשה שלפניה
const locked = p => p.abs > C.currentParsha(pday()).abs;
function opensAt(p) { const y = +p.id.split('_')[0], c = C.cycle(y), q = c[c.indexOf(p) - 1] || C.cycle(y - 1).at(-1); return C.parshaEnd(sets(), q) }
const opensTxt = p => { const d = opensAt(p); return `${d.getDay() === 6 ? 'במוצאי שבת' : 'ביום ' + DAYS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}, בשעה ${hhmm(d)}` };
const lockMsg = p => toast(`פרשת ${p.he} תיפתח ${opensTxt(p)}`);
function behind(h) { const s = sets(), c = C.cycle(C.cycleYear(h)); return c.filter(p => p.abs < h.abs() && smtOf(p).length < 7 && !(s.smtFrom && p.abs < s.smtFrom)) }
function weekStrip() {
  const n = new Date(), st = C.addDays(n, -n.getDay()), v = DL.map((l, i) => { const k = dkey(C.addDays(st, i)); return [l, all('logs').filter(x => x.d === k).reduce((a, x) => a + (x.m || 0), 0), all('logs').filter(x => x.d === k).length, k === dkey(n)] }), mx = Math.max(60, ...v.map(x => x[1]));
  return `<div class="wk">${v.map(([l, m, c, t]) => `<div class="${t ? 't' : ''}"><i><u style="height:${m ? Math.max(8, m / mx * 100) : c ? 6 : 0}%"></u></i><span>${l}</span><small>${m || (c ? '✓' : '')}</small></div>`).join('')}</div>`;
}
const timer = () => { try { return JSON.parse(localStorage.getItem('sl-timer')) } catch { return null } };
function sedHtml() { const s = sets(), tm = timer(), sed = (s.sed || []).filter(x => x.days.includes(new Date().getDay())); return tm ? `<div class="run"><div><b id="clk">0:00</b><span>${esc(tm.t)}</span></div>${btn('tstop', 'סיום ורישום', 'pri')}${btn('tcancel', 'ביטול', 'lnk')}</div>` : `<div class="chips">${sed.length ? sed.map(x => { const dn = all('logs').some(l => l.d === today() && l.sd === x.id); return btn('sedlog', `${dn ? I('ok') : ''}<b>${esc(x.t)}</b><small>${esc(x.f)}–${esc(x.e)}</small>`, 'sed' + (dn ? ' on' : ''), `data-id="${x.id}"`) }).join('') : ''}${btn('tstart', I('play', 1) + 'התחלת סדר', 'pri')}${btn('quick', I('plus') + 'רישום לימוד', 'sec')}</div>` }
function dailyHtml() { const s = sets(), { h } = now(); return `<ul class="list">${C.DAILY.filter(x => s.follow.includes(x[0])).map(([id, n]) => { const o = C.daily(id, h), k = dkey(h.greg()), dn = dailyDone(k, id); return o ? `<li>${btn('daily', dn ? I('ok') : '', 'ck' + (dn ? ' on' : ''), `data-id="${id}" data-k="${k}" aria-pressed="${!!dn}" aria-label="סימון ${esc(n)}"`)}<div><b>${esc(o.t)}</b><small>${esc(n)}</small></div>${o.ref ? btn('read', 'פתיחה', 'sec', `data-r="${esc(o.ref)}" data-n="${esc(n + ': ' + o.t)}"`) : ''}</li>` : '' }).join('') || '<li class="mut">לא נבחרו מסלולים</li>'}</ul>` }
const heroHtml = (s, d, h, night, z, nz, p) => `<header class="hero"><div class="top"><div><h1>${esc(C.hebDate(h))}</h1><p>${night ? 'אור ליום ' + DAYS[h.getDay()] : 'יום ' + DAYS[d.getDay()]}, ${d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })} · פרשת ${esc(p.he)}</p></div>${btn('settings', I('gear'), 'ico', 'aria-label="הגדרות"')}</div>${arc(z)}${watchLine()}<p class="nz">${(nz = C.nightZ(s)?.l.find(x => x.t > d) || nz) ? `${esc(nz.n)} בשעה <b>${hhmm(nz.t)}</b>` : 'אחרי צאת הכוכבים'} · ${esc(s.city)}</p></header>`;
const watchLine = () => { const n = C.nightZ(sets()); if (!n || Date.now() < n.l[3].t) return ''; const c = watchAt(n); return `<p class="msh">${n.w.map(([, b], i) => `<span class="${i === c ? 'cur' : ''}"><i class="w${i}"></i>${WN[i]}${i === c ? ', עד ' + hhmm(new Date(b)) : ''}</span>`).join('')}</p>` };
function vToday() {
  const s = sets(), d = new Date(), { h, night } = now(), z = C.zmanim(s, d), nz = nextZ(z), p = C.currentParsha(pday()), bh = behind(pday()), logs = all('logs').filter(l => l.d === today()).sort((a, b) => b.at - a.at), tm = timer();
  const act = all('books').filter(b => !b.fin).sort((a, b) => (b.u || 0) - (a.u || 0)).slice(0, 4), sed = (s.sed || []).filter(x => x.days.includes(d.getDay()));
  const mo = h.getMonth(), dy = h.getDate(), rh = (mo === C.months.ELUL && dy >= 15) || (mo === C.months.TISHREI && dy <= 10);
  if (s.home === 'ring') return heroHtml(s, d, h, night, z, nz, p) + `<div class="top2">${nightBar()}${minBar()}</div>` + vRing(p, h, nz) + `<div class="top2 lo">${hizuk()}</div>`;
  const full = smtOf(p).length === 7, smtSec = `<section class="${full ? 'bgd' : 'tint'}"><div class="hd"><h2>שניים מקרא: ${esc(p.he)}</h2>${btn('go', 'כל הפרשיות', 'lnk', 'data-t="smt"')}</div>${steps(p)}<div class="row">${btn('smtread', full ? 'לפתוח שוב' : 'ללמוד עכשיו', full ? 'lnk' : 'pri', `data-p="${p.id}"`)}${bh.length ? `<span class="warn">${bh.length === 1 ? 'פרשה אחת' : bh.length + ' פרשיות'} להשלמה</span>` : ''}</div></section>`;
  return `${heroHtml(s, d, h, night, z, nz, p)}${nightBar()}${minBar() || hizuk() ? `<div class="top2">${minBar()}${hizuk()}</div>` : ''}
  ${rh ? `<section class="rh"><h2>${mo === C.months.TISHREI ? 'מה למדתי בשנת ' + C.hebYear(h.getFullYear() - 1) : 'חשבון השנה ' + C.hebYear(h.getFullYear())}</h2><p>${yearLine(mo === C.months.TISHREI ? h.getFullYear() - 1 : h.getFullYear())}</p>${btn('yearsum', 'לסיכום השנה המלא', 'pri', `data-y="${mo === C.months.TISHREI ? h.getFullYear() - 1 : h.getFullYear()}"`)}</section>` : ''}
  ${secChav(1)}
  <section><div class="hd"><h2>סדר לימוד</h2>${btn('sedEdit', 'עריכת סדרים', 'lnk')}</div>
  ${sedHtml()}</section>
  ${secChav()}
  ${full ? '' : smtSec}
  ${s.follow.length ? `<section><div class="hd"><h2>לימוד יומי עולמי</h2>${btn('follow', 'בחירת מסלולים', 'lnk')}</div>${dailyHtml()}</section>` : ''}
  <section><div class="hd"><h2>ממשיכים מכאן</h2>${btn('add', 'הוספת ספר', 'lnk')}</div>${act.length ? `<ul class="list">${act.map(bookRow).join('')}</ul>` : `<div class="empty"><p>עדיין אין ספרים. אפשר לומר למיקרופון "תוסיף ספר מסילת ישרים".</p>${btn('add', 'הוספת ספר ראשון', 'pri')}</div>`}</section>
  <section><div class="hd"><h2>השבוע</h2>${btn('go', 'לסיכומים', 'lnk', 'data-t="sum"')}</div>${weekStrip()}${logs.length ? `<ul class="list slim">${logs.map(logRow).join('')}</ul>` : ''}</section>
  ${full ? smtSec : ''}${syncLine()}`;
}
const logRow = l => `<li><div><b>${esc(l.t)}</b><small>${esc([l.m ? dur(l.m) : '', l.note].filter(Boolean).join(' · '))}</small></div>${btn('logedit', 'עריכה', 'lnk', `data-id="${l.id}"`)}</li>`;
const pct = b => Math.round(Object.keys(b.done || {}).length / (C.total(b) || 1) * 100);
function bookRow(b) { const u = C.unit(b, b.pos || 0); return `<li>${btn('book', `<i class="spine" style="background:${colOf(b.he)}"></i><span><b>${esc(b.he)}</b><small>${b.fin ? 'הושלם' : esc(u?.name || '')}</small><em><u style="width:${pct(b)}%"></u></em></span>`, 'bk', `data-id="${b.id}"`)}${b.fin ? '' : btn('next', I('ok'), 'ck', `data-id="${b.id}" aria-label="סימון ${esc(u?.name || '')} כנלמד"`)}</li>` }

// ---------- סגנון מסך הבית: עיגולים ----------
const RING = { smt: 'שמו״ת', books: 'ספרים', chav: 'חברותות', sed: 'סדרים', cal: 'לוח', sum: 'סיכום', daf: 'לימוד יומי', marks: 'סימניות', min: 'מניינים', night: 'סיכום היום', ai: 'עוזר אישי' };
const RING0 = ['smt', 'books', 'chav', 'sed', 'cal', 'sum'].map(id => ({ id }));
const sites = () => sets().sites || [], siteOf = id => sites().find(x => x.id === id);
const ringL = () => { const l = (sets().ring || RING0).filter(x => RING[x.id] || siteOf(x.id)); return l.length ? l : RING0 };
const ringN = x => x.n || RING[x.id] || siteOf(x.id)?.n || '';
const host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } };
let rp = '';
// לכל נושא: sub כיתוב קטן, big/line במרכז, act הכפתור במרכז, p חלק שהושלם, all קישור לרשימה המלאה
function ringO(id, p, h, nz) {
  const act = (a, l, x = '') => ({ a, l, x });
  if (id === 'smt') { const q = partsOf(p), k = q.findIndex(x => x.length < 7), i = k < 0 ? 0 : N7.find(i => !q[k].includes(i)); return { sub: p.he, big: p.he, line: k < 0 ? 'הפרשה הושלמה' : `${KS[k]}, עלייה ${gem(i)}`, act: act('smtread', k < 0 ? 'לפתוח שוב' : 'ללמוד עכשיו', `data-p="${p.id}"`), p: q.reduce((a, x) => a + x.length, 0) / 21, all: act('go', 'לכל הפרשיות ולסימון', 'data-t="smt"') } }
  if (id === 'books') { const l = all('books').filter(b => !b.fin).sort((a, b) => (b.u || 0) - (a.u || 0)), b = l[0], u = b && C.unit(b, b.pos || 0); return b ? { sub: l.length === 1 ? b.he : l.length + ' במדף', big: b.he, line: u ? 'ממשיכים ב' + u.name : '', act: act(u?.ref ? 'bread' : 'book', 'להמשיך', `data-id="${b.id}" data-i="${b.pos || 0}"`), p: pct(b) / 100, all: act('go', 'לכל הספרים', 'data-t="books"') } : { sub: 'המדף ריק', big: 'ספרים', line: 'המדף עוד ריק', act: act('add', 'הוספת ספר'), p: 0, all: act('go', 'לכל הספרים', 'data-t="books"') } }
  if (id === 'chav') { const c = chavs()[0]; return c ? { sub: nextOf(c)?.live ? 'עכשיו' : whenTxt(c).split(' ב־')[0], big: c.people.map(x => x.n.split(' ')[0]).join(', ') || 'חברותא', line: whenTxt(c), act: act('chav', 'מאיפה ממשיכים', `data-id="${c.id}"`), p: 0, all: act('chavs', 'לכל החברותות') } : { sub: 'חדשה', big: 'חברותא', line: 'עוד לא נקבעה', act: act('cnew', 'חברותא חדשה'), p: 0 } }
  if (id === 'sed') { const l = (sets().sed || []).filter(x => x.days.includes(new Date().getDay())), dn = x => all('logs').some(l => l.d === today() && l.sd === x.id), n = l.filter(dn).length, x = l.find(x => !dn(x)); return { sub: l.length ? `${n} מתוך ${l.length}` : 'היום', big: x ? x.t : 'סדרים', line: x ? `${x.f}–${x.e}` : l.length ? 'כל הסדרים נרשמו' : 'לא נקבעו להיום', act: l.length ? act('rsed', 'רישום הסדרים') : act('sedEdit', 'קביעת סדרים'), p: l.length ? n / l.length : 0, all: l.length ? act('sedEdit', 'עריכת סדרים') : null } }
  if (id === 'cal') return { sub: mName(h), big: mName(h), line: nz ? nz.n.replace(/ \(.*/, '') + ' ' + hhmm(nz.t) : 'זמני היום', act: act('go', 'ללוח ולזמנים', 'data-t="cal"'), p: h.getDate() / h.daysInMonth() };
  if (id === 'sum') { const n = new Date(), st = C.addDays(n, -n.getDay()), ks = [...Array(7)].map((_, i) => dkey(C.addDays(st, i))), l = all('logs').filter(x => ks.includes(x.d)), m = l.reduce((a, x) => a + (x.m || 0), 0); return { sub: 'השבוע', big: 'השבוע', line: !l.length ? 'עוד אין רישומים' : m ? dur(m) : dayT(new Set(l.map(x => x.d)).size), act: act('go', 'לסיכום המלא', 'data-t="sum"'), p: new Set(l.map(x => x.d)).size / 7 } }
  if (id === 'daf') { const l = C.DAILY.filter(x => sets().follow.includes(x[0])).map(x => [x, C.daily(x[0], h)]).filter(x => x[1]), k = dkey(h.greg()), dn = l.filter(x => dailyDone(k, x[0][0])).length, t = l.find(x => !dailyDone(k, x[0][0])) || l[0]; return { sub: l.length ? `${dn} מתוך ${l.length}` : '', big: t ? t[1].t : 'לימוד יומי', line: t ? t[0][1] : 'לא נבחר מסלול', act: t ? act('rdaf', 'פתיחה וסימון') : act('follow', 'בחירת מסלולים'), p: l.length ? dn / l.length : 0, all: act('follow', 'בחירת מסלולים') } }
  if (id === 'marks') { const l = all('marks').sort((a, b) => b.at - a.at), m = l[0]; return { sub: String(l.length), big: 'סימניות', line: m ? m.t : 'עוד אין סימניות', act: m ? act('read', 'לסימנייה האחרונה', `data-r="${esc(m.r)}" data-n="${esc(m.t)}" data-b="${m.b || ''}" data-i="${m.i ?? ''}" data-g="${m.g ?? ''}"`) : act('go', 'לספרים', 'data-t="books"'), p: 0, all: m ? act('go', 'לכל הסימניות', 'data-t="books"') : null } }
  if (id === 'min') { const x = minNext(), l = mins(); return { sub: x ? x.f : l.length ? 'מחר' : 'הגדרה', big: x ? x.t : 'מניינים', line: x ? `בשעה ${x.f}${x.l ? ', ' + x.l : ''}` : l.length ? 'אין עוד מניין היום' : 'עוד לא הוגדרו', act: act('min', l.length ? 'כל המניינים' : 'הגדרת מניינים'), p: 0 } }
  if (id === 'night') { const l = dayLogs(dayOf()); return { sub: l.length ? l.length + ' רישומים' : 'היום', big: 'סיכום היום', line: l.length ? `${l.length} רישומים היום` : 'עוד אין רישומים', act: act('night', 'לסיכום'), p: 0, all: act('sleep', 'הגדרת שעת השינה') } }
  if (id === 'ai') return { sub: AI.key() ? 'מחובר' : 'הגדרה', big: 'עוזר אישי', line: AI.key() ? 'אפשר לשאול ולספר' : 'חינמי, עם זיכרון', act: AI.key() ? act('chat', 'לדבר איתו') : act('ai', 'חיבור העוזר'), p: 0, all: AI.key() ? act('ai', 'זיכרון והגדרות') : null };
  const w = siteOf(id); return { sub: 'אתר', big: ringN((sets().ring || []).find(x => x.id === id) || { id }), line: host(w.u), act: act('site', 'פתיחה', `data-u="${esc(w.u)}" data-n="${esc(w.n)}"`), p: 0 };
}
function vRing(p, h, nz) {
  const l = ringL(), live = chavs().some(c => nextOf(c)?.live), id = l.some(x => x.id === rp) ? rp : live && l.some(x => x.id === 'chav') ? 'chav' : l[0].id, o = ringO(id, p, h, nz), n = l.length, B = 2 * Math.PI * 84, b = x => btn(x.a, x.l, 'lnk', x.x);
  return `<section class="ring"><div class="rg"><svg viewBox="0 0 390 390" aria-hidden="true"><circle cx="195" cy="195" r="141"/><circle cx="195" cy="195" r="84" class="tr"/>${o.p ? `<circle cx="195" cy="195" r="84" class="pr" stroke-dasharray="${(B * Math.min(1, o.p)).toFixed(1)} ${B.toFixed(1)}" transform="rotate(-90 195 195)"/>` : ''}</svg>
  ${btn(o.act.a, `<b class="${o.big.length > 9 ? 's' : ''}">${esc(o.big)}</b><span>${esc(o.line)}</span><u>${esc(o.act.l)}</u>`, 'mid', o.act.x)}
  ${l.map((x, i) => { const t = 2 * Math.PI * i / n - Math.PI / 2, c = ringO(x.id, p, h, nz); return btn('rpick', `<b>${esc(ringN(x))}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}`, 'sat' + (x.id === id ? ' on' : ''), `data-id="${x.id}" aria-pressed="${x.id === id}" style="left:${(50 + 36.15 * Math.cos(t)).toFixed(2)}%;top:${(50 + 36.15 * Math.sin(t)).toFixed(2)}%"`) }).join('')}</div>
  <div class="ra">${o.all ? b(o.all) : ''}</div><div class="rb">${timer() ? sedHtml() : btn('tstart', I('play', 1) + 'התחלת סדר', 'sec') + btn('quick', I('plus') + 'רישום', 'sec')}</div>${sErr || (gUse() ? !GS.live() && waitN() : !isOn() && !HOSTED && C.rows().length > 1) ? syncLine() : ''}</section>`;
}
// אתר חיצוני בתוך האפליקציה. אתר שחוסם הצגה בתוך מסגרת נפתח בחלון דפדפן מעל האפליקציה
const extOn = u => ['kolhalashon.com', 'hebrewbooks.org', ...(sets().ext || [])].includes(host(u));
const vSite = v => `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(v.n)}</h1>${btn('siteout', 'לא נפתח?', 'lnk', `data-u="${esc(v.id)}"`)}</header><iframe class="site" src="${esc(v.id)}" title="${esc(v.n)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; autoplay"></iframe>`;
// בחירת הסגנון והעיגולים
const mini = k => k === 'ring' ? '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="10" class="f"/>' + [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(30 + 21 * Math.sin(i * Math.PI / 3)).toFixed(1)}" cy="${(30 - 21 * Math.cos(i * Math.PI / 3)).toFixed(1)}" r="6"/>`).join('') + '</svg>' : '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="8" y="5" width="44" height="14" rx="3" class="f"/><rect x="8" y="24" width="44" height="9" rx="3"/><rect x="8" y="37" width="44" height="9" rx="3"/><rect x="8" y="50" width="44" height="6" rx="3"/></svg>';
function keepH() { const cn = $('#cnn'); if (cn) sheet.cn = cn.value; sheet.l.forEach((x, i) => { const e = $('#rn' + i); if (e) { const v = e.value.trim().slice(0, 14); x.n = v && v !== (RING[x.id] || sheet.sites.find(w => w.id === x.id)?.n) ? v : '' } }); for (const k of ['wn', 'wu']) { const e = $('#' + k); if (e) sheet[k] = e.value.trim() } }
const redrawH = f => { keepH(); const y = $('.sh')?.scrollTop; f(); drawSheet(); if (y) $('.sh').scrollTop = y };
const openHome = first => open('home', { first, c: first ? sets().th?.c || T.NEW : '', h: sets().home || 'list', l: ringL().map(x => ({ ...x })), sites: sites().map(x => ({ ...x })) });
const cnFirst = () => CN.can() ? cnForm() : '';
const cnForm = () => `<label for="cnn">איך קוראים לך? (לא חובה)</label><input id="cnn" maxlength="40" autocomplete="name" value="${esc(sheet.cn ?? CN.name())}"><p class="mut">השם יישלח למפתח האפליקציה, כדי שידע מי הצטרף. נספרות גם פתיחות, בלי נתוני הלימוד. אפשר לכבות בהגדרות.</p>`;
function shHome() {
  const t = sheet, nm = x => RING[x.id] || t.sites.find(w => w.id === x.id)?.n || '', free = [...Object.keys(RING), ...t.sites.map(w => w.id)].filter(id => !t.l.some(x => x.id === id));
  return `<h2>${t.first ? 'איך לסדר את מסך הבית?' : 'סגנון מסך הבית'}</h2>${t.first ? '<p class="mut">אפשר לשנות בכל זמן בהגדרות.</p>' : ''}<form data-f="home"><div class="hs">${[['ring', 'עיגולים', 'מסך נקי. נוגעים בעיגול לפי הצורך'], ['list', 'רשימה', 'הכול פרוש לאורך המסך']].map(([k, n, d]) => btn('hstyle', `${mini(k)}<b>${n}</b><small>${d}</small>`, t.h === k ? 'on' : '', `data-k="${k}" aria-pressed="${t.h === k}"`)).join('')}</div>${t.first ? `<h3>איזה עיצוב?</h3>${skins(t.c)}<p class="mut">בהגדרות יש גם עיצובים פשוטים בצבעים נוספים.</p>` : ''}
  ${t.h === 'ring' ? `<h3>מה יהיה בעיגולים</h3><p class="mut">אפשר לשנות את הכיתוב, להזיז ולהסיר. עד 8 עיגולים.</p><ul class="list rl">${t.l.map((x, i) => `<li><input id="rn${i}" maxlength="14" aria-label="כיתוב לעיגול ${esc(nm(x))}" value="${esc(x.n || nm(x))}">${btn('hup', '↑', 'ico', `data-i="${i}" aria-label="הזזת ${esc(nm(x))} קדימה"${i ? '' : ' disabled'}`)}${btn('hdel', I('x'), 'ico', `data-i="${i}" aria-label="הסרת ${esc(nm(x))}"${t.l.length > 2 ? '' : ' disabled'}`)}</li>`).join('')}</ul>${free.length && t.l.length < 8 ? `<div class="chips">${free.map(id => btn('hadd', I('plus') + esc(nm({ id })), 'chip', `data-id="${id}"`)).join('')}</div>` : ''}
  ${t.l.length < 8 ? `<details class="hal" ${t.wu || t.wn ? 'open' : ''}><summary>עיגול שפותח אתר</summary><label for="wn">שם</label><input id="wn" maxlength="14" value="${esc(t.wn || '')}"><label for="wu">כתובת האתר</label><input id="wu" dir="ltr" inputmode="url" autocapitalize="off" value="${esc(t.wu || '')}" placeholder="example.com"><div class="row">${btn('hsite', 'הוספת העיגול', 'sec')}</div></details>` : ''}` : ''}<div class="row end">${t.first ? cnFirst() : ''}<button class="pri">${t.first ? 'סיום' : 'שמירה'}</button></div></form>`;
}

// ---------- שינה, מניינים, חיזוק ועיצוב ----------
const at0 = (d, t) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), ...t.split(':').map(Number));
const shift = (t, m) => { const x = (hm(t) + m + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0') };
// שעת השינה של הלילה שאחרי היום d. ליל שבת אין. שעה שלפני הצהריים שייכת ללילה, כלומר לתאריך הבא
function bedAt(d) { const s = sets().sleep; if (!s || d.getDay() === 5) return null; const t = s.by?.[d.getDay()] || s.d; return at0(+t.split(':')[0] < 12 ? C.addDays(d, 1) : d, t) }
const dayOf = (n = new Date()) => n.getHours() < 5 ? C.addDays(n, -1) : n; // היום שמסכמים, גם אחרי חצות
function nightOn() { const n = new Date(), b = bedAt(dayOf(n)); return b && n >= +b - 6e5 && n <= +b + 108e5 }
function dayLogs(d) { const a = +at0(d, '05:00'), z = a + 864e5; return all('logs').filter(l => l.at >= a && l.at < z && Math.abs(C.kdate(l.d) - d) < 1728e5).sort((x, y) => x.at - y.at) }
const midnight = (d = new Date()) => new Date(+C.zmanim(sets(), d).find(z => z.n === 'חצות היום').t + 432e5);
const mins = () => (sets().min || []).slice().sort((a, b) => a.f.localeCompare(b.f));
const minNext = () => { const n = new Date(), l = mins().filter(x => x.days.includes(n.getDay()) && at0(n, x.f) > n); return l[0] };
function recUrl(o) { const x = nextOf({ days: o.days, f: o.f, m: o.m || 15 }); if (!x) return ''; const f = d => { d = new Date(d); return dkey(d) + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00' }; const q = new URLSearchParams({ action: 'TEMPLATE', text: o.t, dates: f(x.s) + '/' + f(x.e), ctz: 'Asia/Jerusalem', recur: 'RRULE:' + rule(o), details: o.d || '' }); if (o.l) q.set('location', o.l); return 'https://calendar.google.com/calendar/render?' + q }
const calBtn = (o, l) => `<a class="btn sec" target="_blank" rel="noopener" href="${esc(recUrl(o))}">${esc(l)}</a>`;
const SITE = 'https://yadledelivery-prog.github.io/sidrei-limud/';
// תזכורות שינה לפי קבוצות של אותה שעה. כשהשעה פחות עשר דקות חוצה את חצות, היום בשבוע נשאר של אותו לילה
function bedRem() { const s = sets().sleep, m = {}; if (!s) return []; for (const w of [0, 1, 2, 3, 4, 6]) { const t = shift(s.by?.[w] || s.d, -10); (m[t] ??= []).push(+t.split(':')[0] < 12 ? (w + 1) % 7 : w) } return Object.entries(m).map(([f, days]) => ({ t: 'סיכום היום וקריאת שמע', f, days: days.sort(), m: 10, d: 'לסיכום היום: ' + SITE + '#night' })) }
const tikRem = () => { const t = sets().tik; return t ? { t: 'תיקון חצות', f: t, days: (+t.split(':')[0] < 12 ? [1, 2, 3, 4, 5, 0] : [0, 1, 2, 3, 4, 6]).sort(), m: 30, d: 'לקריאה: ' + SITE + '#chatzot' } : null };
const minRem = x => ({ t: `${x.t} בשעה ${x.f}`, f: shift(x.f, -(x.r || 0)), days: x.days, m: Math.max(15, x.r || 0), l: x.l, d: 'המניינים שלי' });

function hizuk(w) {
  if (sets().hz === false) return ''; const n = new Date(), l = all('logs'), last = l.reduce((a, x) => x.d > a ? x.d : a, ''), td = l.some(x => x.d === today());
  w ||= chavs().some(c => nextOf(c)?.live) ? 'chav' : td ? 'done' : last && last < dkey(C.addDays(n, -3)) ? 'back' : behind(now().h).length > 2 && n.getDate() % 2 ? 'long' : 'start';
  const q = K.pick(w, Math.floor(n / 864e5)); return `<p class="hz">${esc(q[0])}<small>${esc(q[1])}</small></p>`;
}
const nightBar = () => nightOn() ? `<section class="nb"><div><b>הלילה כבר כאן</b><small>סיכום היום מוכן</small></div>${btn('night', 'לסיכום', 'pri')}</section>` : !sets().sleep && !sets().nosleep && C.rows().length > 1 ? `<section class="bgd syn"><p class="mut">לקבל סיכום של היום לפני השינה?</p>${btn('sleep', 'הגדרה', 'lnk')}${btn('nosleep', 'לא עכשיו', 'lnk')}</section>` : '';
const minBar = () => { const x = minNext(); return x ? `<p class="mb">המניין הבא: ${esc(x.t)} ב־<b>${x.f}</b>${x.l ? ', ' + esc(x.l) : ''}</p>` : '' };
function vNight() {
  const d = dayOf(), l = dayLogs(d), m = l.reduce((a, x) => a + (x.m || 0), 0), w = d.getDay(), s = sets(), left = (s.sed || []).filter(x => x.days.includes(w) && !l.some(y => y.sd === x.id)), p = C.currentParsha(pday()), lt = leftTxt(p), tm = C.addDays(d, 1), tw = tm.getDay();
  const nx = [...mins().filter(x => x.days.includes(tw)).map(x => [x.f, x.t]), ...(s.sed || []).filter(x => x.days.includes(tw)).map(x => [x.f, x.t]), ...chavs().flatMap(c => occs(c, 3).filter(x => dkey(new Date(x.s)) === dkey(tm)).map(x => [hhmm(new Date(x.s)), cName(c)]))].sort((a, b) => a[0].localeCompare(b[0])).slice(0, 4);
  return `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>סיכום יום ${DAYS[w]}</h1></header><section class="tint"><h2>${l.length ? 'מה הספקת היום' : 'היום לא נרשם לימוד'}</h2>${l.length ? `<p>${m ? `<b>${dur(m)}</b> של לימוד, ` : ''}${l.length === 1 ? 'רישום אחד' : l.length + ' רישומים'}</p><ul class="list slim">${l.map(logRow).join('')}</ul>` : '<p>אם למדת ולא רשמת, אפשר להוסיף עכשיו.</p>'}<div class="row">${btn('quick', I('plus') + 'רישום ששכחתי', 'sec')}</div>${hizuk(l.length ? 'night' : 'long')}</section>
  <section><h2>לפני השינה</h2><div class="row">${btn('shma', 'קריאת שמע על המיטה', 'pri')}${btn('tik', 'תיקון חצות', 'sec')}</div><p class="mut">חצות הלילה בשעה ${hhmm(midnight(d))}</p></section>
  ${left.length || lt || nx.length ? `<section>${left.length || lt ? `<h2>נשאר פתוח</h2><ul class="list slim">${left.map(x => `<li><div><b>${esc(x.t)}</b><small>${esc(x.f)}–${esc(x.e)}, לא נרשם</small></div></li>`).join('')}${lt ? `<li><div><b>פרשת ${esc(p.he)}</b><small>נשאר: ${lt}</small></div></li>` : ''}</ul>` : ''}${nx.length ? `<h2 class="cp">מחר</h2><ul class="list slim">${nx.map(x => `<li><div><b>${esc(x[1])}</b></div><span>${x[0]}</span></li>`).join('')}</ul>` : ''}</section>` : ''}`;
}
const SHMA = { mizrach: ['Siddur Edot HaMizrach, Bedtime Shema', 'עדות המזרח'], sefard: ['Siddur Sefard, Bedtime Shema', 'ספרד'], ashkenaz: ["Siddur Ashkenaz, Weekday, Maariv, Keri'at Shema al Hamita", 'אשכנז'] };
const TIK = [['Siddur Edot HaMizrach, The Midnight Rite, LeShem Yichud', 'לשם יחוד'], ['Siddur Edot HaMizrach, The Midnight Rite, Tikkun Rachel', 'תיקון רחל'], ['Siddur Edot HaMizrach, The Midnight Rite, Tikkun Leah', 'תיקון לאה']];
const nusSel = () => `<label for="nus">נוסח התפילה</label><select id="nus"><option value="">בחירה</option>${Object.entries(SHMA).map(([k, v]) => opt(k, v[1], sets().nus)).join('')}</select>`;

// תזכורות כשהאפליקציה פתוחה או ברקע. כשהיא סגורה, התזכורת מגיעה מהיומן
async function ping(id, t, body, hashTo, act) {
  const k = 'sl-p-' + id, d = dkey(dayOf()); try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d) } catch { return }
  if (window.Notification?.permission === 'granted' && navigator.serviceWorker) { const g = await navigator.serviceWorker.getRegistration(); if (g) return g.showNotification(t, { body, tag: id, icon: 'icon-192.png', lang: 'he', dir: 'rtl', data: act ? { go: hashTo, ...Object.fromEntries(act.map(a => [a[0], a[2]])) } : hashTo, ...(act ? { actions: act.map(a => ({ action: a[0], title: a[1] })), requireInteraction: true } : {}) }) } toast(t + '. ' + body);
}
function tickRem() {
  if (HOSTED) return; const n = new Date(), s = sets(), near = d => d && n >= d && n - d < 6e5;
  for (const x of mins()) if (x.r && x.days.includes(n.getDay()) && near(new Date(+at0(n, x.f) - x.r * 6e4))) ping('m' + x.id, x.t + ' בשעה ' + x.f, x.l || 'המניין שלך', '');
  for (const c of chavs()) { const x = nextOf(c), r = c.r ?? 15; if (x && r && near(new Date(x.s - r * 6e4))) ping(c.id + x.s, cName(c) + ' בשעה ' + hhmm(new Date(x.s)), [whereTxt(c), c.topics.map(t => t.he).join(', ')].filter(Boolean).join('. '), '#cv=' + c.id, [['meet', 'דחייה או ביטול', '#meet=' + c.id], ['call', 'שיחה מרחוק', '#call=' + c.id]]); if (x?.live && !ct && !ctR && msgs(c.id).length) chatOn(c.id) }
  const b = bedAt(dayOf(n)); if (b && near(new Date(b - 6e5))) ping('bed', 'סיכום היום מוכן', 'אפשר לקרוא ממנו גם קריאת שמע', '#night');
  if (s.tik && dayOf(n).getDay() !== 5) { const d0 = dayOf(n), t = at0(+s.tik.split(':')[0] < 12 ? C.addDays(d0, 1) : d0, s.tik); if (near(t)) ping('tik', 'תיקון חצות', 'חצות הלילה בשעה ' + hhmm(midnight(d0)), '#chatzot') }
}
setInterval(tickRem, 30000);

let thS = null;
// בזמן בחירה בחלונית המסך מאחור מציג את הערכה, לפני השמירה
function applyTheme() { const t = (sheet?.k === 'theme' ? sheet.t : sheet?.first && sheet.c ? { b: 'plain', m: 'auto', ...sets().th, c: sheet.c } : sets().th) || { c: T.DEF, b: 'plain', m: 'auto' }, k = JSON.stringify(t); if (k === thS) return; thS = k; const e = document.documentElement; if (T.skin(t.c)) { e.dataset.skin = t.c in T.COL ? t.c : T.DEF; e.removeAttribute('style') } else { e.removeAttribute('data-skin'); e.style.cssText = T.vars(t.c, t.b) } if (t.m && t.m !== 'auto') e.dataset.theme = t.m; else if (!HOSTED) e.removeAttribute('data-theme'); $('meta[name=theme-color]')?.setAttribute('content', T.head(t.c, 0)) }
const skins = c => `<div class="dg">${Object.entries(T.SKINS).map(([k, v]) => btn(sheet.first ? 'hskin' : 'thc', `${T.mini(k)}<span>${c === k ? I('ok') : ''}${v.n}</span>`, c === k ? 'on' : '', `data-k="${k}" aria-pressed="${c === k}"`)).join('')}</div>`;
function shTheme() {
  const t = sheet.t, sw = (a, o, g) => Object.entries(o).map(([k, v]) => btn(a, `${g ? `<i style="background:${g(v)}"></i>` : ''}${v.n || v}`, 'chip' + ((t[a.slice(2)] || Object.keys(o)[0]) === k ? ' on' : ''), `data-k="${k}" aria-pressed="${(t[a.slice(2)] || Object.keys(o)[0]) === k}"`)).join('');
  return `<h2>עיצוב וצבעים</h2><p class="mut">המסך שמאחור מתחלף מיד. נשמר רק אחרי לחיצה על שמירה.</p><h3>ערכות נושא</h3>${skins(t.c)}
  <h3>עיצוב פשוט, לפי צבע</h3><div class="chips sw">${sw('thc', T.PLAIN, v => v.fill[0])}</div>${T.skin(t.c) ? '' : `<h3>רקע</h3><div class="chips">${sw('thb', T.BG)}</div>`}<h3>בהירות</h3><div class="chips">${sw('thm', T.MODE)}</div><div class="row end">${btn('thsave', 'שמירה', 'pri')}${sets().th ? btn('thoff', 'חזרה לעיצוב הרגיל', 'lnk') : ''}</div>`;
}
function shMin() { return `<h2>המניינים שלי</h2><p class="mut">הזמן הקרוב מופיע במסך הבית. תזכורת קבועה מגיעה מיומן גוגל, ואז היא עובדת גם כשהאפליקציה סגורה.</p><ul class="list">${mins().map(x => `<li class="wr"><div><b>${esc(x.t)}, ${x.f}</b><small>${x.days.length === 7 ? 'כל יום' : x.days.map(d => DL[d]).join(' ')}${x.l ? ' · ' + esc(x.l) : ''}${x.r ? ` · תזכורת ${x.r} דקות לפני` : ''}</small></div>${btn('mindel', I('x'), 'ico', `data-id="${x.id}" aria-label="מחיקת ${esc(x.t)}"`)}${x.r ? calBtn(minRem(x), 'תזכורת ביומן') : ''}</li>`).join('')}</ul>
  <form data-f="min"><h3>הוספת מניין</h3><div class="two"><div><label for="mt">תפילה</label><select id="mt">${['שחרית', 'מנחה', 'ערבית', 'מוסף'].map(x => opt(x, x, ['שחרית', 'מנחה', 'ערבית'][mins().length] || 'שחרית')).join('')}</select></div><div><label for="mf">שעה</label><input id="mf" type="time" required value="${['06:30', '13:15', '20:00'][mins().length] || '06:30'}"></div></div><label for="ml">מקום (לא חובה)</label><input id="ml" maxlength="60"><fieldset><legend>ימים</legend><div class="chips">${DL.map((l, i) => `<label class="cb"><input type="checkbox" id="md${i}" ${i < 6 ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset><label for="mr">תזכורת</label><select id="mr">${[[0, 'בלי תזכורת'], [10, '10 דקות לפני'], [15, '15 דקות לפני'], [20, '20 דקות לפני'], [30, '30 דקות לפני'], [45, '45 דקות לפני']].map(x => opt(x[0], x[1], 15)).join('')}</select><div class="row"><button class="pri">הוספה</button></div></form>${notif()}` }
const notif = () => HOSTED || !window.Notification ? '' : Notification.permission === 'granted' ? '<p class="mut">התראות מהאפליקציה מאושרות. הן מגיעות כשהיא פתוחה או ברקע.</p>' : Notification.permission === 'denied' ? '' : `<div class="row">${btn('nperm', 'אישור התראות מהאפליקציה', 'lnk')}</div>`;
function shSleep() {
  const s = sets(), z = { ...(s.sleep || { d: '23:00' }), ...(sheet.d ? { d: sheet.d } : {}) }, by = sheet.by ?? !!z.by;
  return `<h2>${sheet.first ? 'מתי הולכים לישון בדרך כלל?' : 'שינה וסיכום היום'}</h2><p class="mut">עשר דקות לפני כן יחכה לך סיכום של היום, עם קריאת שמע. בליל שבת אין סיכום.</p><form data-f="sleep"><label for="zd">שעת השינה</label><input id="zd" type="time" required value="${z.d}"><label class="cb wide"><input type="checkbox" id="zv" ${by ? 'checked' : ''}>השעה משתנה לפי ימים</label>${by ? `<div class="zz">${[0, 1, 2, 3, 4, 6].map(w => `<div><label for="z${w}">${w === 6 ? 'מוצאי שבת' : 'יום ' + DAYS[w]}</label><input id="z${w}" type="time" value="${z.by?.[w] || z.d}"></div>`).join('')}</div>` : ''}
  ${nusSel()}<label class="cb wide"><input type="checkbox" id="zt" ${s.tik ? 'checked' : ''}>להזכיר לי תיקון חצות</label><label for="zk">שעת התזכורת</label><input id="zk" type="time" value="${s.tik || shift(hhmm(midnight()), -15)}"><p class="mut">חצות הלילה הזה ב${esc(s.city)}: ${hhmm(midnight())}. השעה זזה במשך השנה, ובכל לילה היא מופיעה באפליקציה.</p>
  <label class="cb wide"><input type="checkbox" id="zh" ${s.hz === false ? '' : 'checked'}>להציג משפטי חיזוק מהמקורות</label><div class="row"><button class="pri">${sheet.first ? 'סיום' : 'שמירה'}</button>${sheet.first ? btn('nosleep', 'בלי סיכום לילי', 'lnk') : ''}</div></form>${!sheet.first && s.sleep ? `<h3>תזכורות שעובדות גם כשהאפליקציה סגורה</h3><div class="row">${bedRem().map(o => calBtn(o, `סיכום יום ב־${o.f}, ${o.days.map(d => DL[d]).join(' ')}`)).join('')}${tikRem() ? calBtn(tikRem(), 'תיקון חצות ב־' + s.tik) : ''}</div><p class="mut">כל כפתור פותח את יומן גוגל עם תזכורת מוכנה, ושם לוחצים שמירה.</p>${notif()}` : ''}`;
}
const setRow = (a, t, d) => `<li>${btn(a, `<span><b>${t}</b><small>${d}</small></span>`, 'bk')}</li>`;

// ---------- עוזר אישי ----------
const mem = () => get('sets', 'aimem')?.l || [], setMem = l => put('sets', { id: 'aimem', l: l.slice(-40) });
const txStr = (t, n = 9000) => { const s = flatText(t).map(x => (x.l ? `(${x.l}) ` : '') + C.strip(x.s)).join('\n'); return s.length > n ? s.slice(0, n) + '\n[קטוע]' : s };
function onScr() { // מה פתוח עכשיו מאחורי השיחה
  if (view?.k === 'read') return `פתוח על המסך: ${view.n} (${view.ref})` + (view.tx ? '\nהטקסט הפתוח:\n' + txStr(view.tx, 5000) : '');
  if (view?.k === 'pdf') return `פתוח על המסך: ${view.n}, עמוד מתוך ספר שהמשתמש העלה. צילום העמוד מצורף להודעה האחרונה. קרא אותו בעיון, וציין אם משהו לא קריא.`;
  if (view?.k === 'smt') return `פתוח על המסך: פרשת ${view.p.he}, עלייה ${gem(+view.i)}`;
  if (view?.k === 'book') { const b = get('books', view.id); return b ? `פתוח על המסך: הספר ${b.he}` : '' } return 'פתוח על המסך: ' + (AI.SCREENS[tab] || tab);
}
// הדברים שמחכים היום, לפי השעה. בלי שמות של שותפים
function ahead() {
  const d = new Date(), t0 = +d, w = d.getDay(), at = f => { const [h, m] = f.split(':'); return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), +h, +m) };
  return [...(sets().sed || []).filter(x => x.days.includes(w)).map(x => ({ s: at(x.f), t: 'סדר ' + x.t })), ...(sets().min || []).filter(x => x.days.includes(w)).map(x => ({ s: at(x.f), t: x.t })), ...chavs().flatMap(c => occs(c, 2).filter(x => dkey(new Date(x.s)) === today()).map(x => ({ s: x.s, t: 'חברותא' + (c.topics[0] ? ' ב' + c.topics.map(t => t.he).join(' וב') : '') })))].filter(x => x.s > t0).sort((a, b) => a.s - b.s);
}
function aiCtx() { // בלי שמות של שותפים
  const { h } = now(), p = C.currentParsha(pday()), wk = range('week', 0), st = stats(wk.a, wk.z), mn = range('month', 0), sm = stats(mn.a, mn.z), s = sets(), d = new Date(), fl = [...new Set(['dafyomi', ...s.follow])].map(id => { const o = C.daily(id, h), n = C.DAILY.find(x => x[0] === id); return o && n ? `${n[1]}: ${o.t}${o.ref ? ' [' + o.ref + ']' : ''}` : '' }).filter(Boolean);
  let ev = []; try { ev = C.events(s, new HD(d), new HD(C.addDays(d, 10))).map(e => { const g = new HD(e.abs).greg(); return `${DAYS[g.getDay()]} ${g.getDate()}.${g.getMonth() + 1}: ${e.t}` }) } catch { }
  const by = {}; all('logs').filter(l => l.d >= dkey(C.addDays(d, -7))).sort((a, b) => b.at - a.at).slice(0, 30).forEach(l => (by[l.d] ||= []).push(l.t + (l.m ? ` (${dur(l.m)})` : '')));
  return [`היום: יום ${DAYS[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${C.hebDate(h)}, השעה ${hhmm(d)}, ${s.city}`, 'זמני היום (לחומרא): ' + C.zmanim(s, d).map(z => `${z.n} ${hhmm(z.t)}`).join(', '), 'עוד היום: ' + (ahead().map(x => `${hhmm(new Date(x.s))} ${x.t}`).join('; ') || 'אין דברים קבועים'), 'בימים הקרובים בלוח: ' + (ev.slice(0, 14).join('; ') || 'אין'),
    `פרשת ${p.he}. שניים מקרא, נשאר: ${leftTxt(p) || 'הכול הושלם'}. פרשיות להשלמה: ${behind(pday()).map(x => x.he).slice(0, 10).join(', ') || 'אין'}`, 'לימוד יומי להיום: ' + fl.join('; '), 'ספרים: ' + (all('books').sort((a, b) => (b.u || 0) - (a.u || 0)).slice(0, 15).map(b => { const u = C.unit(b, b.pos || 0); return `${b.he} (${b.fin ? 'הסתיים' : (u?.name || '') + (u?.ref ? ' [' + u.ref + ']' : '') + ', ' + pct(b) + '%'})` }).join('; ') || 'אין'), 'סימניות: ' + (all('marks').sort((a, b) => b.at - a.at).slice(0, 8).map(m => m.t).join('; ') || 'אין'),
    'נלמד היום: ' + (dayLogs(dayOf()).map(l => l.t).slice(0, 15).join('; ') || 'עוד לא נרשם'), 'נלמד בשבוע האחרון: ' + (Object.entries(by).map(([k, l]) => `${DAYS[C.kdate(k).getDay()]}: ${l.join(', ')}`).join('; ') || 'אין רישום'), `השבוע: ${dur(st.m)}, ${dayT(st.days)}. החודש: ${dur(sm.m)}, ${dayT(sm.days)}`, 'סדרים קבועים: ' + ((s.sed || []).map(x => `${x.t} ${x.f}-${x.e}`).join('; ') || 'אין'), 'מניינים: ' + (mins().map(x => `${x.t} ${x.f}`).join('; ') || 'אין'), 'חברותות: ' + (chavs().map(c => `${whenTxt(c)}: ${c.topics.map(t => t.he + ' ' + topicAt(t).txt).join(', ')}`).join('; ') || 'אין'), timer() ? `סדר פעיל מאז ${hhmm(new Date(timer().s))}` : '', onScr()].filter(Boolean).join('\n');
}
// שמות השותפים לא יוצאים מהמכשיר, גם לא דרך תשובות קודמות של האפליקציה
const hideP = t => { for (const n of chavs().flatMap(c => c.people.flatMap(p => [p.n, p.n.split(' ')[0]])).filter(n => n?.length > 1).sort((a, b) => b.length - a.length)) t = t.split(n).join('השותף'); return t };
const live = t => { const l = $('#live'); if (l) l.textContent = t };
const okRef = r => /^[\w ,.'’:;()"״׳&\-\u0590-\u05FF]{2,120}$/.test(r);
// קריאת מקור בשביל העוזר. לדף גמרא מצורף גם הביאור, כדי שההסבר יהיה מתוך הטקסט ולא מהזיכרון
async function srcOf(r) {
  if (!okRef(r)) return { r, n: r, t: 'לא נמצא טקסט כזה.' };
  let t; for (const q of [r, 0]) { try { const f = q || await C.refOf(r); if (f) { t = cache[f] ??= await C.text(f); break } } catch { } }
  if (!t) return { r, n: r, t: 'לא נמצא טקסט כזה בספריא.' };
  let s = txStr(t, 8000); const l = C.layers(t).find(x => x[2] === 'stz'), sec = t.ref.match(/ (\d+[ab]?(?::\d+)*(?:-[\d:ab]+)?)$/)?.[1]; if (l && sec) try { s = 'גמרא עם ביאור:\n' + txStr(await C.text(l[0] + ' ' + sec), 12000) } catch { }
  return { r: t.ref, n: `${C.strip(t.he)} | ${t.ref}`, h: C.strip(t.he), t: s };
}
// פתיחת מקור מתוך השיחה
async function openSrc({ ref, title, with: w = [] }) {
  if (w.length) setS({ lay: { ...lay(), ...Object.fromEntries(w.filter(k => /^(stz|rashi|tos)$/.test(k)).map(k => [k, 1])) }, ...(w.includes('stz') && !lay().stz ? { gm: 'both' } : {}) });
  let f = ref; if (/[א-ת]/.test(ref) || !okRef(ref)) f = await C.refOf(ref); if (!f) return bot('לא מצאתי את המקור הזה בספריא.');
  const m = f.match(/^(.+?)[ .](\d+)([ab]?)(?:-\d+b)?$/), b = m && all('books').find(b => b.key === m[1]), i = b && m[3] !== 'a' ? idxOf(b, +m[2]) : -1;
  sheet = null; drawSheet(); scrollTo(0, 0); return openText({ ref: f, n: title || f, ...(i >= 0 ? { b: b.id, i } : {}) });
}
let aiN = 0;
async function askAi() {
  const me = ++aiN, src = [];
  try {
    let o; for (let r = 0; r < 3; r++) {
      live(r ? 'חושב על מה שקראתי…' : 'חושב…'); o = await AI.ask({ hist: chat.filter(m => m.t).map(m => m.me ? m : { ...m, t: hideP(m.t) }), ctx: aiCtx(), mem: mem().map(x => x.t), src, last: r === 2, img: view?.k === 'pdf' && pEl?.width && pI === view.i ? P.shot(pEl) : '' });
      if (me !== aiN) return; const rd = o.read.filter(x => !src.some(y => y.q === x)); if (!rd.length || r === 2) break;
      for (const x of rd) { live('קורא: ' + x); src.push({ q: x, ...await srcOf(x) }) } if (me !== aiN) return;
    }
    if (o.forget.length) setMem(mem().filter(x => !o.forget.includes(x.t))); const add = o.remember.filter(x => !mem().some(y => y.t === x)); if (add.length) setMem([...mem(), ...add.map(t => ({ t, d: today() }))]);
    const op = o.open.map(x => ({ l: 'פתיחה: ' + x.title, f: () => openSrc(x) })), rd = src.filter((x, i) => x.h && src.findIndex(y => y.r === x.r) === i && !o.open.some(y => y.ref === x.r)).slice(0, 3).map(x => ({ l: 'מקור: ' + x.h, f: () => openSrc({ ref: x.r, title: x.h }) })), sg = o.suggest.map(t => ({ l: t, k: 1, f: () => say(t) }));
    if (o.reply || op.length || !o.commands.length && !o.screen) bot(o.reply || (op.length ? 'הנה, ' + o.open[0].title + '.' : 'לא הצלחתי לענות על זה. אפשר לנסח אחרת?'), [...op, ...rd, ...sg]); live('');
    for (const c of o.commands) await say(c, 1); if (add.length) bot('שמרתי לזיכרון: ' + add.join('; '), [{ l: 'לא לשמור', f: () => { setMem(mem().filter(x => !add.includes(x.t))); bot('נמחק מהזיכרון.') } }]);
    // מקור אחד נפתח מיד, ותשובה ארוכה נשארת לקריאה עם כפתור
    if (sheet?.k !== 'chat') return; if (o.open.length === 1 && o.reply.length < 160 && !o.commands.length) return openSrc(o.open[0]); if (o.screen && o.reply.length < 160 && !o.open.length) toScr(o.screen);
  } catch (e) { bot(e.message) }
}
const toScr = k => { sheet = null; drawSheet(); if (TABS.some(t => t[0] === k)) return A.go({ t: k }); A[k]?.({}) };
// פתיחת השיחה: מה המצב עכשיו ומה כדאי להמשיך. מחושב במכשיר, בלי בינה מלאכותית
function brief() {
  const d = new Date(), hr = d.getHours(), p = C.currentParsha(pday()), lg = dayLogs(dayOf()), m = lg.reduce((n, l) => n + (l.m || 0), 0), nx = ahead()[0], z = nextZ(C.zmanim(sets(), d)), lf = leftTxt(p), bk = all('books').filter(b => !b.fin).sort((a, b) => (b.u || 0) - (a.u || 0))[0], u = bk && C.unit(bk, bk.pos || 0), df = C.daily('dafyomi', now().h);
  const L = [(hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 17 ? 'צהריים טובים' : hr < 21 ? 'ערב טוב' : 'לילה טוב') + '.', lg.length ? `היום נרשמו ${lg.length === 1 ? 'לימוד אחד' : lg.length + ' לימודים'}${m ? ', ' + dur(m) : ''}.` : 'היום עוד לא נרשם לימוד.', nx ? `הבא בתור: ${nx.t} ב־${hhmm(new Date(nx.s))}.` : z ? `${z.n} ב־${hhmm(z.t)}.` : '', lf ? `בפרשת ${p.he} נשאר: ${lf}.` : `פרשת ${p.he} הושלמה.`];
  return { t: L.filter(Boolean).join(' '), br: 1, o: [u ? { l: `להמשיך ב${bk.he}, ${u.name}`, f: () => { sheet = null; drawSheet(); scrollTo(0, 0); openUnit(bk, bk.pos || 0) } } : 0, lf ? { l: 'להמשיך שניים מקרא', f: () => A.smtread({ p: p.id }) } : 0, df ? { l: 'הדף היומי: ' + df.t, f: () => openSrc({ ref: df.ref, title: 'הדף היומי: ' + df.t, with: ['stz'] }) } : 0, AI.key() ? { l: 'מה כדאי ללמוד עכשיו?', k: 1, f: () => say('מה כדאי לי ללמוד עכשיו, לפי הזמן שיש לי?') } : 0].filter(Boolean) };
}
const chSave = () => { try { localStorage.setItem('sl-chat', JSON.stringify(chat.filter(m => m.t && !m.br).slice(-30).map(m => ({ t: m.t.slice(0, 3000), me: m.me, at: m.at })))) } catch { } };
function openChat() {
  if (!chat.length) try { chat = JSON.parse(localStorage.getItem('sl-chat') || '[]').filter(m => m.at > Date.now() - 2 * 864e5) } catch { chat = [] }
  const l = chat.at(-1); if (!HOSTED && (!l || l.br || Date.now() - (l.at || 0) > 2 * 36e5)) { chat = chat.filter(m => !m.br); chat.push({ ...brief(), at: Date.now() }) } open('chat');
}
// אשף חיבור העוזר: מסך אחד עם פעולה אחת בכל פעם. השלב נשמר, למקרה שהטלפון סוגר את האפליקציה בזמן שנמצאים באתר של גוגל
const KURL = 'https://aistudio.google.com/apikey', isA = /Android/i.test(navigator.userAgent);
const kLink = (t, k) => `<a class="btn ${k}" href="${KURL}" target="_blank" rel="noopener" data-a="aigo">${t}</a>`;
// בפעם השנייה פותחים ישר ב־Chrome, למקרה שהחלון הפנימי לא נפתח
const KINT = 'intent://aistudio.google.com/apikey#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(KURL) + ';end';
const wizAt = () => { try { return !AI.key() && Date.now() - +localStorage.getItem('sl-aiw') < 36e5 } catch { return false } };
// מוציא את המפתח גם כשהועתק יחד עם טקסט נוסף. מפתח מקוצר עם נקודות (כפי שהוא מוצג באתר) אינו מפתח
const keyOf = t => { t = String(t || '').trim(); const m = t.match(/AIza[\w-]{35}|AQ\.[\w.-]{20,}/); return m ? m[0] : /^[\w.-]{25,}$/.test(t) && !/\.\.|^www|^http/.test(t) ? t : '' };
const EN = t => `<b class="en" dir="ltr">${t}</b>`;
const wizHelp = () => `<details class="hal"><summary>משהו לא הסתדר?</summary><p><b>האתר לא נפתח.</b> ${isA ? 'נסה כך:' : 'מעתיקים את הכתובת ומדביקים בדפדפן:'}</p><div class="row">${isA ? `<a class="btn sec" href="${KINT}" data-a="aigo">פתיחה ב־Chrome</a>` : ''}${btn('aiurl', 'העתקת הכתובת', 'sec')}</div><p><b>אין מפתח במסך של גוגל.</b> לוחצים על ${EN('Create API key')}. אם מבקשים לבחור פרויקט ואין מה לבחור, לוחצים על ${EN('Create project')}, נותנים שם כלשהו וממשיכים.</p><p><b>מבקשים כרטיס אשראי.</b> לא ממשיכים וסוגרים. לשימוש הזה לא צריך תשלום.</p><p><b>גוגל לא מאשרת את החשבון.</b> השירות שלה מיועד לבני 18 ומעלה, ולפעמים חשבון של עבודה או מוסד חסום. אפשר לנסות חשבון אחר.</p><p><b>הכפתור "הדבקת המפתח" לא עובד.</b> מדביקים כאן ביד, בלחיצה ארוכה על השדה:</p><form data-f="ai" class="in"><input id="ak" type="password" autocomplete="off" dir="ltr" aria-label="מפתח"><button class="sec">שמירה</button></form></details>`;
const wizPriv = '<p class="mut">המפתח נשמר רק במכשיר הזה. גוגל רשאית להשתמש במה שכותבים לעוזר לשיפור המוצרים שלה, ולכן לא כותבים לו דברים פרטיים. עם השאלה נשלחים גם נתוני הלימוד, הזמנים והדף הפתוח, בלי שמות השותפים.</p>';
function shAi() {
  const w = sheet.w || (wizAt() ? 2 : 1);
  if (AI.key() && w === 3) return `<div class="wz"><span class="wok">${I('ok')}</span><h2>העוזר מחובר!</h2><p>מדברים איתו מכפתור המיקרופון, בשפה רגילה. אפשר לנסות עכשיו:</p>${['תביא לי מכות דף ה עמוד ב עם פירוש', 'מה כדאי לי ללמוד עכשיו?', 'תסביר לי בקצרה את הדף היומי'].map(t => btn('aitry', t, 'sec', `data-s="${t}"`)).join('')}</div>`;
  if (AI.key()) return `<h2>עוזר אישי</h2><p>העוזר מחובר. מדברים איתו מהמיקרופון או בכתיבה, כמו ברישום הרגיל.</p><div class="row">${btn('chat', 'לדבר איתו', 'pri')}${btn('chclr', 'מחיקת השיחה', 'sec')}${btn('aioff', 'ניתוק העוזר', 'lnk')}</div><p>הוא פותח דפים ומקורות, קורא אותם לפני שהוא מסביר, מכיר את סדר היום שלך ורושם בשבילך. לדוגמה: "תביא לי מכות דף ה עמוד ב עם פירוש", "תסביר לי את מה שפתוח עכשיו", "יש לי עשרים דקות, מה כדאי ללמוד?".</p>${wizPriv}<h3>מה הוא זוכר</h3>${mem().length ? `<ul class="list slim">${mem().map((x, i) => `<li><div><b>${esc(x.t)}</b></div>${btn('memdel', I('x'), 'ico', `data-i="${i}" aria-label="מחיקה"`)}</li>`).join('')}</ul>` : '<p class="mut">עוד לא נשמר כלום.</p>'}<form data-f="mem" class="in"><input id="mm" placeholder="דבר שכדאי שיזכור" aria-label="דבר שכדאי שיזכור"><button class="sec">הוספה</button></form><p class="mut">הזיכרון נשמר עם שאר הנתונים שלך, ונכנס גם לגיליון.</p>`;
  if (w === 1) return `<div class="wz"><h2>חיבור עוזר חכם</h2><p>עוזר שמבין דיבור רגיל, רושם לימוד, עונה על שאלות וזוכר מה חשוב לך. חינם.</p><p>גוגל נותנת לכל אחד מפתח אישי, מעין סיסמה ארוכה. מעתיקים אותו פעם אחת, וזהו.</p><h3>מה עושים באתר של גוגל</h3><ol class="st"><li>נכנסים עם חשבון Google.</li><li>אם מופיעים תנאים, מסמנים את התיבה של התנאים ולוחצים ${EN('Continue')} או ${EN('Accept')}.</li><li>רואים שורה עם מפתח? לוחצים על סמל ההעתקה ${I('cpy')} שלידה. אין שורה? לוחצים על ${EN('Create API key')} ואז על ${EN('Copy')}.</li><li>חוזרים לכאן.</li></ol>${kLink('פתיחת האתר של גוגל', 'pri big')}${btn('aihave', 'כבר יש לי מפתח', 'lnk')}${wizPriv}</div>`;
  return `<div class="wz"><h2>העתקת את המפתח?</h2><p>לחיצה אחת, והאפליקציה מדביקה, בודקת ושומרת לבד.</p>${sheet.er ? `<p class="wer" role="alert">${esc(sheet.er)}</p>` : ''}${btn('aipaste', sheet.bz ? 'בודק…' : 'הדבקת המפתח', 'pri big', sheet.bz ? 'disabled' : '')}<p class="mut">אם הטלפון שואל אם לאפשר הדבקה, לוחצים "אישור".</p>${isA ? `<a class="btn sec" href="${KINT}" data-a="aigo">עוד לא, או שהאתר לא נפתח</a>` : kLink('עוד לא, או שהאתר לא נפתח', 'sec')}${wizHelp()}</div>`;
}
async function aiSave(raw) {
  const k = keyOf(raw), s = sheet, o = AI.key(), end = er => { if (sheet !== s) return er && toast(er); s.bz = 0; s.er = er; drawSheet() };
  if (!k) return end(/\.\.\.|…|•/.test(raw || '') ? 'הועתק רק חלק מהמפתח. באתר של גוגל לוחצים על סמל ההעתקה, ולא מסמנים את הטקסט.' : raw?.trim() ? 'מה שהועתק אינו המפתח. חוזרים לאתר של גוגל ולוחצים על סמל ההעתקה שליד המפתח.' : 'עוד לא הועתק כלום. חוזרים לאתר של גוגל ולוחצים על סמל ההעתקה שליד המפתח.');
  s.bz = 1; s.er = ''; drawSheet(); localStorage.setItem('sl-ai', k); let e = '';
  try { await AI.ask({ hist: [{ me: 1, t: 'שלום' }], ctx: '', mem: [] }) } catch (x) { e = x.message }
  if (e && !/המכסה|קטועה/.test(e)) { o ? localStorage.setItem('sl-ai', o) : localStorage.removeItem('sl-ai'); return end(/לא תקין/.test(e) ? 'גוגל לא מזהה את המפתח. מעתיקים אותו שוב ומנסים.' : /אין חיבור/.test(e) ? 'אין חיבור לאינטרנט. בודקים ומנסים שוב.' : e + '. מנסים שוב בעוד רגע.') }
  localStorage.removeItem('sl-aiw'); chat = []; if (sheet === s) { s.bz = 0; s.w = 3; drawSheet() } toast(e ? 'המפתח נשמר. ' + e : 'העוזר מחובר');
}

// ---------- שיחה בתוך האפליקציה ----------
let call = null, cv = {}, cMin = 0;
const callLink = id => SITE + '#call=' + id;
const loadCall = () => window.SLCall ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'call.js'; e.onload = ok; e.onerror = () => no(Error('השיחה לא נטענה')); document.head.append(e) });
async function callGo(room, title, video) {
  sheet = null; drawSheet(); cv = { title, room, st: 'מתחבר…', peers: [] }; cMin = 0; drawCall();
  try { await loadCall(); const c = await window.SLCall.join(room, { name: sets().me || 'אורח', video, on: x => { if (x.page) { const v = okPage(x.page); if (v) cv.page = { ...v, from: x.from || 'השותף' } } else if (x.full) cv.st = 'השיחה מלאה'; else if (x.gone) { if (!cv.peers.length) cv.st = 'השותף לא נמצא' } else { cv = { ...cv, ...x, st: '' } } drawCall() } }); if (!cv.title) { c.leave(); return } call = c; if (/^chav_/.test(room)) chatOn(room); navigator.wakeLock?.request('screen').then(l => call ? cv.wl = l : l.release()).catch(() => { }) }
  catch (e) { cv = {}; drawCall(); toast('השיחה לא התחברה. אפשר לנסות שוב, או להשתמש בקישור הפגישה.') } drawCall();
}
// הדף שהשותף שלח: מקבלים רק מראה מקום תקין
function okPage(v) { if (v.k === 'read' && typeof v.r === 'string' && /^[\w ,.'’:()\-\u0590-\u05FF]{2,160}$/.test(v.r)) return { k: 'read', r: v.r, n: String(v.n || v.r).slice(0, 80) }; if (v.k === 'smt' && /^\d{4}_[\w-]{2,40}$/.test(v.p) && +v.i >= 1 && +v.i <= 7) { const p = pById(v.p); return p && { k: 'smt', p: v.p, i: +v.i, n: `${p.he}, עלייה ${gem(+v.i)}` } } }
function drawCall() {
  let e = $('#call'); if (!cv.title) { e?.remove(); document.body.classList.remove('incall'); return }
  if (!e) { e = document.createElement('div'); e.id = 'call'; document.body.append(e); dragCall(e) } document.body.classList.add('incall');
  const P = cv.peers || [], key = P.map(p => p.id + !!p.stream).join() + cMin; e.className = (cMin ? 'mn' : '') + ' n' + Math.min(4, P.length || 1);
  if (e.dataset.k !== key || !e.firstChild) { e.dataset.k = key; e.innerHTML = `<div class="ct"></div><div class="cvs">${P.map(p => `<figure data-id="${esc(p.id)}"><video autoplay playsinline></video><figcaption></figcaption></figure>`).join('')}<figure class="mev"><video autoplay playsinline muted></video></figure></div><div class="cg"></div><div class="cb2"></div>` }
  const at = (v, st) => { if (v && v.srcObject !== st) { v.srcObject = st || null; v.play?.().catch(() => { }) } }; P.forEach(p => { const f = [...e.querySelectorAll('figure')].find(x => x.dataset.id === p.id); if (!f) return; at(f.querySelector('video'), p.stream); f.classList.toggle('nov', !p.stream?.getVideoTracks().some(t => t.enabled && !t.muted)); f.querySelector('figcaption').textContent = p.name || 'משתתף' });
  const mv = e.querySelector('.mev'); mv.hidden = !cv.cam; at(mv.querySelector('video'), cv.local);
  e.querySelector('.ct').innerHTML = `<b>${esc(cv.title)}</b><span>${esc(cv.st || (P.length ? (P.length === 1 ? 'מחובר' : P.length + 1 + ' בשיחה') : 'מחכים לשותף'))}</span>${btn('cmin', cMin ? 'הגדלה' : 'הקטנה', 'lnk')}`;
  e.querySelector('.cg').innerHTML = cv.page ? `<span>${esc(cv.page.from)} פתח: ${esc(cv.page.n)}</span>${btn('cgo', 'לעבור', 'pri')}${btn('cgx', I('x'), 'ico', 'aria-label="סגירה"')}` : '';
  e.querySelector('.cb2').innerHTML = `${btn('cmute', cv.muted ? 'הפעלת קול' : 'השתקה', cv.muted ? 'on' : '')}${btn('ccam', cv.cam ? 'כיבוי מצלמה' : 'מצלמה', '')}${cv.cam && !cMin ? btn('cflip', 'היפוך', '') : ''}${btn('cpage', 'שליחת הדף', '')}${/^chav_/.test(cv.room || '') ? btn('cchat', 'צ׳אט' + (unread(cv.room) ? ' ' + unread(cv.room) : ''), '', `data-id="${cv.room}"`) : ''}${btn('cend', 'ניתוק', 'bye')}`;
}
function dragCall(e) { let y0, t0; e.addEventListener('pointerdown', x => { if (x.target.closest('button')) return; y0 = x.clientY; t0 = e.offsetTop; e.setPointerCapture(x.pointerId) }); e.addEventListener('pointermove', x => { if (y0 == null) return; e.style.top = Math.max(0, Math.min(innerHeight - e.offsetHeight, t0 + x.clientY - y0)) + 'px'; e.style.bottom = 'auto' }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => y0 = null) }
const callOff = () => { call?.leave(); call = null; cv.wl?.release?.().catch(() => { }); cv = {}; drawCall() };
const shCall = () => `<h2>${esc(sheet.t)}</h2><p>השיחה נפתחת בחלון קטן מעל האפליקציה, ואפשר לעבור בין הספרים בזמן שמדברים.</p><label for="cme">השם שלך, כפי שהשותפים יראו</label><input id="cme" maxlength="40" value="${esc(sets().me || '')}"><div class="row">${btn('callv', 'קול ותמונה', 'pri')}${btn('calla', 'קול בלבד', 'sec')}</div>${sheet.g ? '' : `<h3>להזמין לשיחה</h3><div class="row">${(chav(sheet.id)?.people || []).filter(p => p.t).map(p => `<a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/${wa(p.t)}?text=${encodeURIComponent(hi1({ people: [p] }) + 'נלמד הפעם מרחוק, בשיחה. נכנסים כאן: ' + callLink(sheet.id))}">וואטסאפ ל${esc(p.n)}</a>`).join('')}${btn('calls', 'שליחת קישור', 'lnk')}</div>`}<p class="mut">כל מי שיש לו הקישור יכול להיכנס. עד 8 משתתפים, ובתמונה מומלץ עד 4. השיחה עוברת ישירות בין המכשירים. ברשתות מסוננות היא עלולה לא להתחבר.</p>`;

// ---------- ספרים ----------
function vBooks() {
  const bs = all('books').sort((a, b) => (a.fin ? 1 : 0) - (b.fin ? 1 : 0) || a.he.localeCompare(b.he, 'he')), ms = all('marks').sort((a, b) => b.at - a.at).filter(m => !filt || m.c === filt);
  return `<header class="bar"><h1>הספרים שלי</h1>${btn('add', I('plus') + 'הוספת ספר', 'pri')}</header><section>${bs.length ? `<div class="shelf">${bs.map(b => btn('book', `<span class="cov${COV[b.pdf] ? ' pc' : ''}" ${b.pdf ? `data-p="${b.pdf}"` : ''} style="background-color:${colOf(b.he)}${COV[b.pdf] ? `;background-image:url(${COV[b.pdf]})` : ''}"><b>${esc(b.he)}</b><i>${pct(b)}%</i></span><small>${Object.keys(b.done).length} מתוך ${C.total(b)}</small>`, 'vol', `data-id="${b.id}"`)).join('')}</div>` : `<div class="empty"><p>המדף ריק. מחפשים ספר לפי שם, והחלוקה לדפים, פרקים או סימנים נטענת לבד מספריא.</p>${btn('add', 'חיפוש ספר', 'pri')}</div>`}</section>
  <section><div class="hd"><h2>סימניות</h2></div><div class="chips">${[['', 'הכול'], ...MC].map(([c, n]) => btn('filt', (c ? `<i class="dot" style="background:${c}"></i>` : '') + n, 'chip' + (filt === c ? ' on' : ''), `data-c="${c}"`)).join('')}</div>${ms.length ? `<ul class="list">${ms.map(m => `<li>${btn('read', `${`<i class="rib" style="background:${m.c}"></i>`}<span><b>${esc(m.t)}</b><small>${esc(m.note || C.hebDate(new HD(new Date(m.at))))}</small></span>`, 'bk', `data-r="${esc(m.r)}" data-n="${esc(m.t)}" data-b="${m.b || ''}" data-i="${m.i ?? ''}" data-g="${m.g ?? ''}"`)}${btn('mkdel', I('x'), 'ico', `data-id="${m.id}" aria-label="מחיקת סימנייה"`)}</li>`).join('')}</ul>` : `<p class="mut">${filt ? 'אין סימניות בצבע הזה.' : 'סימנייה מוסיפים מתוך הלימוד, ליד כל קטע.'}</p>`}</section>`;
}
const MC = [['#b3202f', 'המשך'], ['#1c6a8c', 'לחזרה'], ['#b98212', 'לעיון'], ['#3f6b3a', 'הלכה למעשה']];
function vBook(b) {
  let i = 0; const u = C.unit(b, b.pos || 0);
  return `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(b.he)}</h1>${btn('bdel', 'הסרה', 'lnk', `data-id="${b.id}"`)}</header><section><div class="prog"><b>${pct(b)}%</b><div><em><u style="width:${pct(b)}%"></u></em><p>${Object.keys(b.done).length} מתוך ${C.total(b)}${b.fin ? '. הושלם ב' + esc(C.hebDate(new HD(C.kdate(b.fin)))) : paceTxt(b)}</p></div></div><div class="row">${u?.ref || b.pdf && u ? btn('bread', 'ללמוד: ' + esc(u.name), 'pri', `data-id="${b.id}" data-i="${b.pos || 0}"`) : ''}${btn('range', 'רישום טווח', 'sec', `data-id="${b.id}"`)}${b.fin ? btn('again', 'מחזור חדש', 'sec', `data-id="${b.id}"`) : ''}</div></section>
  <section><p class="mut">נגיעה מסמנת כנלמד. לחיצה ארוכה פותחת את הטקסט.</p>${b.secs.map(s => { const st = i; i += s.n; const g = [...Array(s.n)].map((_, k) => { const n = st + k, x = C.unit(b, n); return btn('un', s.one ? 'כן' : esc(gem(x.n).replace(/[׳״]/g, '')), (b.done[n] ? 'on' : '') + ((b.pos || 0) === n ? ' cur' : ''), `data-i="${n}" aria-pressed="${!!b.done[n]}" aria-label="${esc(x.name)}"`) }).join(''); return b.secs.length > 1 ? `<details ${st <= (b.pos || 0) && i > (b.pos || 0) ? 'open' : ''}><summary>${esc(s.he.replace(b.he + ', ', ''))}</summary><div class="gr">${g}</div></details>` : `<div class="gr">${g}</div>` }).join('')}</section>`;
}
function paceTxt(b) { const n = Object.keys(b.done).length, v = Object.values(b.done).sort(); if (n < 5) return ''; const days = Math.max(1, Math.round((new Date() - C.kdate(v[0])) / 864e5) + 1), left = Math.ceil((C.total(b) - n) / (n / days)); return left > 0 && left < 5000 ? '. בקצב הזה הסיום ב' + esc(C.hebDate(new HD(C.addDays(new Date(), left)))) : '' }

// ---------- שניים מקרא ----------
function vSmt() {
  const h = pday(), y = C.cycleYear(h), c = C.cycle(y), cur = C.currentParsha(pday()), bh = behind(pday()), s = sets(), dn = c.filter(p => smtOf(p).length === 7).length, end = c[c.length - 1];
  const nxt = c[c.indexOf(cur) + 1]; let bk = ''; const row = p => { const a = smtOf(p).length, late = bh.includes(p), wk = late && h.abs() - p.abs <= 4; const b = C.BOOK_HE[C.aliyot(p.names)[0].k], hd = b !== bk ? `<li class="sep">${bk = b}</li>` : ''; const lk = p.abs > cur.abs, any = partsOf(p).some(x => x.length); return hd + `<li class="${p === cur ? 'now' : lk ? 'lk' : ''}">${lk && !any ? '<span class="nock"></span>' : btn('par', a === 7 ? I('ok') : partsOf(p).some(x => x.length) ? b3(partsOf(p)) : '', 'ck' + (a === 7 ? ' on' : ''), `data-p="${p.id}" aria-label="סימון פרשת ${esc(p.he)}"`)}<div><b>${esc(p.he)}</b><small>${p === end ? 'שמחת תורה' : esc(C.hebDate(new HD(p.abs)).replace(/ \S+$/, ''))}${p === cur ? ' · השבוע' : wk ? ' · יש אומרים עד רביעי בשבת' : late ? ' · להשלמה' : ''}</small>${a < 7 && partsOf(p).some(x => x.length) ? `<small>נשאר: ${leftTxt(p)}</small>` : ''}</div>${lk ? (p === nxt ? `<small class="opn">תיפתח ${opensTxt(p)}</small>` : '') : btn('smtread', 'פתיחה', p === cur || late ? 'sec' : 'lnk', `data-p="${p.id}"`)}</li>` };
  return `<header class="bar"><h1>שניים מקרא ואחד תרגום</h1></header><section class="tint"><div class="prog"><b>${dn}<small>/${c.length}</small></b><div><em><u style="width:${dn / c.length * 100}%"></u></em><p>מחזור ${C.hebYear(y)}, עד שמחת תורה: עוד ${end.abs - h.abs()} ימים</p></div></div><p class="mut">${KS.map((n, k) => `${n}: ${c.filter(p => partsOf(p)[k].length === 7).length}`).join(' · ')}</p><h2 class="cp">פרשת ${esc(cur.he)}</h2>${steps(cur)}<div class="row">${btn('smtread', (smtOf(cur).length === 7 ? 'לפתוח שוב את ' : 'ללמוד את ') + esc(cur.he), smtOf(cur).length === 7 ? 'sec' : 'pri', `data-p="${cur.id}"`)}${btn('rem', 'תזכורות ביומן', 'sec')}</div></section>
  ${bh.length ? `<section class="late"><h2>להשלמה: ${bh.length === 1 ? 'פרשה אחת' : bh.length + ' פרשיות'}</h2><p>${esc(bh.map(p => p.he).join(', '))}</p>${new Set(bh.map(leftTxt)).size === 1 ? `<p><b>נשאר${bh.length > 1 ? ' בכל אחת' : ''}:</b> ${leftTxt(bh[0])}</p>` : ''}<div class="row">${btn('smtread', 'להשלים את ' + esc(bh[0].he), 'pri', `data-p="${bh[0].id}"`)}${btn('bulk', 'עדכון כמה פרשיות יחד', 'sec')}${s.smtFrom ? '' : btn('smtfrom', 'להתחיל מהשבוע', 'lnk')}</div></section>` : ''}
  <section><details class="hal"><summary>מה כתוב בשולחן ערוך (או״ח רפ״ה)</summary><p>חייב אדם לקרות לעצמו בכל שבוע את פרשת השבוע, שניים מקרא ואחד תרגום. פירוש רש״י חשוב כתרגום, וירא שמים יקרא את שניהם. מיום ראשון ואילך נחשב "עם הציבור".</p><p>המובחר: להשלים קודם הסעודה בשבת. בדיעבד: עד המנחה; ויש אומרים עד רביעי בשבת; ויש אומרים עד שמיני עצרת, דהיינו בשמחת תורה, שאז משלימים הציבור.</p>${btn('read', 'לקריאה בפנים', 'sec', 'data-r="Shulchan Arukh, Orach Chayim.285" data-n="שולחן ערוך או״ח רפ״ה"')}</details>${bh.length ? '' : `<div class="row">${btn('bulk', 'עדכון כמה פרשיות יחד', 'sec')}</div>`}<ul class="list par">${c.map(row).join('')}</ul></section>`;
}

// ---------- חברותות ----------
// נשמרות כרשומות chav_* בסוג sets, ולכן מסתנכרנות לגיליון בלי שינוי בסקריפט
const chavs = () => all('sets').filter(x => x.id.startsWith('chav_')).sort((a, b) => (nextOf(a)?.s || 9e15) - (nextOf(b)?.s || 9e15));
const chav = id => /^chav_/.test(id || '') ? get('sets', id) : undefined;
const cName = c => 'חברותא עם ' + (c.people.length ? c.people.map(p => p.n).join(', ').replace(/, ([^,]*)$/, ' ו$1') : '…');
const hm = t => t.split(':')[0] * 60 + +t.split(':')[1];
const daysTxt = c => !c.days.length && nextOf(c) ? 'פגישה אחת, ' + dT(nextOf(c).s) : c.days.length ? (c.days.length === 1 ? 'יום ' + DAYS[c.days[0]] : 'ימים ' + c.days.map(d => DL[d]).join(', ')) + ' בשעה ' + c.f : 'בלי זמן קבוע';
// ex: שינוי לפגישה אחת לפי התאריך המקורי. 0 ביטול, מספר מועד חדש. once: פגישות חד־פעמיות
function occs(c, n = 22) { const t = new Date(), o = []; for (let i = -1; i < n; i++) { const d = C.addDays(t, i), k = dkey(d); if (c.days.includes(d.getDay()) && c.ex?.[k] == null) o.push({ k, s: +at0(d, c.f) }) } for (const [k, v] of Object.entries(c.ex || {})) if (v) o.push({ k, s: v }); for (const v of c.once || []) o.push({ k: '', s: v }); return o.map(x => ({ ...x, e: x.s + c.m * 6e4 })).filter(x => x.e > +t).sort((a, b) => a.s - b.s) }
function nextOf(c) { const n = new Date(), x = occs(c)[0]; return x ? { ...x, live: n >= x.s - 30 * 6e4, i: Math.round((at0(new Date(x.s), '00:00') - at0(n, '00:00')) / 864e5) } : null }
const dT = t => { const d = new Date(t), i = Math.round((at0(d, '00:00') - at0(new Date(), '00:00')) / 864e5); return (i === 0 ? 'היום' : i === 1 ? 'מחר' : 'יום ' + DAYS[d.getDay()] + (i > 6 || i < 0 ? ` ${d.getDate()}.${d.getMonth() + 1}` : '')) + ' ב־' + hhmm(d) };
function moveOcc(c, x, ns) { const o = JSON.parse(JSON.stringify(c)), old = dkey(C.addDays(new Date(), -30)); if (x.k) { o.ex = Object.fromEntries(Object.entries(o.ex || {}).filter(([k]) => k > old)); o.ex[x.k] = ns || 0 } else o.once = [...(o.once || []).filter(v => v !== x.s), ...(ns ? [ns] : [])]; if (o.once) o.once = o.once.filter(v => v > Date.now() - 864e5); return put('sets', o) }
const topicAt = t => { const b = get('books', t.b), u = b && C.unit(b, Math.min(t.pos || 0, C.total(b) - 1)); return { b, u, txt: b ? (t.pos >= C.total(b) ? 'הושלם' : u.name + (t.note ? ', ' + t.note : '')) : 'הספר הוסר מהמדף' } };
// w: phys פנים אל פנים, meet מרחוק. l: כתובת המקום או קישור הפגישה
const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : '' } catch { return '' } };
const whereTxt = c => c.w === 'meet' ? 'מרחוק' + (c.l && !okUrl(c.l) ? ', ' + c.l : '') : c.w === 'phys' ? 'פנים אל פנים' + (c.l ? ', ' + c.l : '') : '';
const whereBtn = (c, k) => c.w === 'meet' ? (HOSTED ? '' : btn('cstart', 'שיחה באפליקציה', k, `data-id="${c.id}"`)) + (okUrl(c.l) ? `<a class="btn sec" target="_blank" rel="noopener" href="${esc(okUrl(c.l))}">כניסה לפגישה</a>` : '') : c.w === 'phys' && c.l ? `<a class="btn ${k}" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(c.l)}">ניווט</a>` : '';
const topics = c => `<ul class="list">${c.topics.map((t, i) => { const o = topicAt(t); return `<li><i class="spine" style="background:${colOf(t.he)}"></i><div><b>${esc(t.he)}</b><small>ממשיכים מ${esc(o.txt === 'הושלם' ? 'התחלה: הספר הושלם' : ': ' + o.txt)}</small></div>${o.u?.ref || o.u && get('books', t.b)?.pdf ? btn('cread', 'פתיחה', 'sec', `data-id="${c.id}" data-t="${i}"`) : ''}</li>` }).join('') || '<li class="mut">עוד לא נבחר מה לומדים</li>'}</ul>`;
const whenTxt = c => { const x = nextOf(c); return !x ? 'בלי זמן קבוע' : x.live ? (Date.now() < x.s ? 'מתחילים ב־' + hhmm(new Date(x.s)) : 'עכשיו, עד ' + hhmm(new Date(x.e))) : dT(x.s) };
const whereRow = c => `<div class="wr1"><p>${esc(whereTxt(c) || 'פנים אל פנים')}</p>${HOSTED || c.w === 'meet' ? '' : btn('cstart', 'שיחה מרחוק', 'sec', `data-id="${c.id}"`)}</div>`;
const chatBtn = c => HOSTED ? '' : btn('cchat', 'צ׳אט' + (unread(c.id) ? ` <i class="bdg">${unread(c.id)}</i>` : ''), 'sec', `data-id="${c.id}"`);
function secChav(top) {
  const l = chavs(), live = l.filter(c => nextOf(c)?.live), rest = l.filter(c => !live.includes(c)).slice(0, 3);
  const now = live.map(c => `<section class="live-c"><div class="hd"><h2>${esc(cName(c))}</h2><span>${esc(whenTxt(c))}</span></div>${whereRow(c)}<div class="wr1"><span></span>${btn('cmeet', 'דחייה או ביטול', 'lnk', `data-id="${c.id}"`)}</div>${topics(c)}<div class="row">${c.w === 'meet' ? whereBtn(c, 'pri') : ''}${btn('csess', 'סיימנו ללמוד', c.w === 'meet' ? 'sec' : 'pri', `data-id="${c.id}"`)}${c.w === 'phys' ? whereBtn(c, 'sec') : ''}${chatBtn(c)}${btn('chav', 'פרטים', 'sec', `data-id="${c.id}"`)}</div></section>`).join('');
  return top ? now : `<section><div class="hd"><h2>חברותות</h2>${btn('cnew', 'חברותא חדשה', 'lnk')}</div>${rest.length ? `<ul class="list">${rest.map(chavRow).join('')}</ul>${l.length > live.length + 3 ? btn('chavs', 'כל החברותות', 'lnk') : ''}` : live.length ? '' : '<p class="mut">קובעים זמן, בוחרים שותפים מאנשי הקשר, והאפליקציה זוכרת מאיפה ממשיכים.</p>'}</section>`;
}
const chavRow = c => `<li>${btn('chav', `<span><b>${esc(cName(c))}</b><small>${esc(whenTxt(c))}${c.topics.length ? ' · ' + esc(c.topics.map(t => t.he).join(', ')) : ''}</small></span>`, 'bk', `data-id="${c.id}"`)}</li>`;
const vChavs = () => `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>חברותות</h1>${btn('cnew', I('plus') + 'חדשה', 'pri')}</header><section><ul class="list">${chavs().map(chavRow).join('')}</ul></section>`;
function vChav(c) {
  const ls = all('logs').filter(l => l.ch === c.id).sort((a, b) => b.at - a.at);
  return `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(cName(c))}</h1>${btn('cedit', 'עריכה', 'lnk', `data-id="${c.id}"`)}</header>
  <section class="tint"><p><b>${esc(daysTxt(c))}</b>, ${dur(c.m)}</p>${whereRow(c)}${nextOf(c) ? `<div class="wr1"><p class="mut">הבאה: ${esc(whenTxt(c))}</p>${btn('cmeet', 'דחייה או ביטול', 'lnk', `data-id="${c.id}"`)}</div>` : ''}${topics(c)}<div class="row">${btn('csess', 'סיימנו ללמוד', 'pri', `data-id="${c.id}"`)}${btn('cinv', 'הזמנה ושיתוף המקום', 'sec', `data-id="${c.id}"`)}${chatBtn(c)}${whereBtn(c, 'sec')}</div>${nextOf(c) ? `<div class="row"><a class="btn sec" target="_blank" rel="noopener" href="${esc(gcalUrl(c))}">${mails(c).length ? 'זימון ליומן גוגל, כולל ' + (mails(c).length === 1 ? 'שותף אחד' : mails(c).length + ' שותפים') : 'הוספה ליומן גוגל'}</a></div><p class="mut">${mails(c).length ? 'היומן ייפתח עם השותפים כמוזמנים. בשמירה, גוגל שואלת אם לשלוח להם הזמנה במייל.' : 'כדי שהשותפים יקבלו זימון ליומן, מוסיפים להם מייל בעריכה.'}</p>` : ''}</section>
  <section><h2>שותפים</h2><ul class="list">${c.people.map(p => `<li><div><b>${esc(p.n)}</b><small dir="ltr" style="text-align:right">${esc([p.t, p.e].filter(Boolean).join(' · '))}</small></div>${p.t ? `<a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/${wa(p.t)}">וואטסאפ</a><a class="btn lnk" href="tel:${esc(p.t.replace(/[^\d+]/g, ''))}">חיוג</a>` : ''}</li>`).join('') || '<li class="mut">עוד אין שותפים</li>'}</ul></section>
  <section><h2>מה למדנו</h2>${ls.length ? `<ul class="list slim">${ls.slice(0, 40).map(l => logRow({ ...l, note: [C.hebDate(new HD(C.kdate(l.d))).replace(/ \S+$/, ''), l.note].filter(Boolean).join(' · ') })).join('')}</ul>` : '<p class="mut">אחרי הלימוד לוחצים "סיימנו ללמוד", והמקום להמשך נשמר.</p>'}</section>`;
}
const wa = t => { const d = t.replace(/\D/g, ''); return d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? '972' + d.slice(1) : d };
const mails = c => c.people.map(p => (p.e || '').trim()).filter(e => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(e));
const RD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], rule = c => 'FREQ=WEEKLY;BYDAY=' + c.days.map(d => RD[d]).join(',');
function gcalUrl(c, one) { const nx = nextOf(c); one ||= !c.days.length; const x = one ? nx : nextOf({ days: c.days, f: c.f, m: c.m }); if (!x) return ''; const f = d => { d = new Date(d); return dkey(d) + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00' }, q = new URLSearchParams({ action: 'TEMPLATE', text: cName(c), dates: f(x.s) + '/' + f(x.e), ctz: 'Asia/Jerusalem', ...(one ? {} : { recur: 'RRULE:' + rule(c) }), details: c.topics.map(t => t.he).join(', ') + '\n\nדחייה, ביטול או שיחה מרחוק: ' + SITE + '#meet=' + c.id }), g = mails(c); if (c.l) q.set('location', c.l); if (g.length) q.set('add', g.join(',')); return 'https://calendar.google.com/calendar/render?' + q }
// הזמנה: הקישור מכיל שמות, זמן, ספרים ומקום. בלי מספרי טלפון ובלי מיילים
const b64 = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))));
const invLink = (c, skip = -1) => 'https://yadledelivery-prog.github.io/sidrei-limud/#chav=' + b64({ i: c.id, n: sets().me || '', p: c.people.filter((_, i) => i !== skip).map(p => p.n), d: c.days, f: c.f, m: c.m, x: c.ex || {}, o: c.once || [], w: c.w || '', l: c.l || '', t: c.topics.map(t => [get('books', t.b)?.key || '', t.he, t.pos || 0, t.note || '']) });
const invText = c => { const first = c.people.length === 1 ? ' ' + c.people[0].n.split(' ')[0] : ''; return `שלום${first}, החברותא שלנו: ${daysTxt(c)}.${c.w ? '\n' + (c.w === 'meet' ? 'לומדים מרחוק' + (c.l ? ': ' + c.l : '') : 'נפגשים' + (c.l ? ' ב' + c.l : ' פנים אל פנים')) : ''}\n${c.topics.map(t => `${t.he}, ממשיכים מ: ${topicAt(t).txt}`).join('\n')}\n\nלפתיחה באפליקציית סדרי לימוד:\n${invLink(c)}` };
function readInv(s) {
  const o = un64(s), str = (x, n) => String(x ?? '').slice(0, n), p = Array.isArray(o.p) ? o.p.slice(0, 20).map(x => str(x, 60)).filter(Boolean) : [];
  if (!/^chav_\w{4,40}$/.test(o.i) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(o.f)) throw 0;
  const okT = v => Number.isSafeInteger(v) && v > 1.7e12 && v < 4e12, ex = o.x && Object.fromEntries(Object.entries(o.x).filter(([k, v]) => /^\d{8}$/.test(k) && (v === 0 || okT(v))).slice(0, 30)), once = Array.isArray(o.o) ? o.o.filter(okT).slice(0, 10) : undefined;
  return { id: o.i, ex, once, from: str(o.n, 60), p, days: [...new Set((o.d || []).map(Number))].filter(d => d >= 0 && d < 7).sort(), f: o.f, m: Math.max(5, Math.min(480, +o.m || 60)), w: ['meet', 'phys'].includes(o.w) ? o.w : '', l: str(o.l, 300), t: (o.t || []).slice(0, 8).map(t => ({ key: str(t[0], 120), he: str(t[1], 80), pos: Math.max(0, Math.min(3000, t[2] | 0)), note: str(t[3], 80) })).filter(t => t.he) };
}
function joinInv() {
  const raw = location.hash.slice(6); clean(); render(); let o; try { o = readInv(raw) } catch { return toast('הקישור לחברותא לא תקין') }
  const old = chav(o.id), where = o.t.map(t => { const b = C.CATALOG.find(x => x.key === t.key), u = b && C.unit(b, t.pos); return t.he + (u ? ', ' + u.name : '') + (t.note ? ', ' + t.note : '') }).join('. ');
  open('confirm', { t: old ? 'לעדכן את החברותא?' : 'להוסיף את החברותא?', d: `${o.from ? 'מאת ' + o.from + '. ' : ''}${daysTxt(o)}. ${o.days.length && nextOf(o) ? 'הפגישה הבאה: ' + dT(nextOf(o).s) + '. ' : ''}${whereTxt(o) ? whereTxt(o) + '. ' : ''}${where}`, y: old ? 'עדכון' : 'הוספה', f: async () => {
    toast('רגע…'); const tp = [];
    for (const t of o.t) { let b = all('books').find(x => (t.key && x.key === t.key) || x.he === t.he); try { b ??= t.key ? await C.makeBook(t.key, t.he) : null } catch { } if (b) tp.push({ b: b.id, he: b.he, pos: Math.min(t.pos, C.total(b)), note: t.note }) }
    const names = [...(o.from ? [o.from] : []), ...o.p.filter(n => n !== sets().me && n !== o.from)];
    put('sets', { ...(old || {}), id: o.id, people: old?.people || names.map(n => ({ n })), days: o.days, f: o.f, m: o.m, ...(o.ex ? { ex: o.ex } : {}), ...(o.once ? { once: o.once } : {}), w: o.w || old?.w || '', l: o.w ? o.l : old?.l || '', topics: tp }); view = { k: 'chav', id: o.id }; render(); toast(old ? 'החברותא עודכנה' : 'החברותא נוספה');
  } });
}
const waBtns = c => c.people.map((p, i) => !p.t ? '' : btn('cwa', 'וואטסאפ ל' + esc(p.n), 'pri', `data-t="${wa(p.t)}" data-i="${i}"`)).join('') + (navigator.share ? btn('cshare', 'שיתוף אחר', 'sec') : '') + btn('ccopy', 'העתקה', 'sec');
const hi1 = c => 'שלום' + (c.people.length === 1 ? ' ' + c.people[0].n.split(' ')[0] : '') + ', ';
// שינוי של הפגישה הקרובה, ואחריו הודעה מוכנה לשותפים
function meetSet(id, ns, src) {
  const c = chav(id), x = c && nextOf(c); if (!x) return; if (ns && ns < Date.now()) return toast('המועד הזה כבר עבר'); if (ns === x.s) return toast('זה המועד הקיים');
  const n = moveOcc(c, x, ns), was = dT(x.s), txt = hi1(c) + (ns ? `החברותא שלנו (${was}) עברה ל${dT(ns).replace(/^יום/, 'יום')}.` : `החברותא שלנו (${was}) מתבטלת הפעם.` + (nextOf(n) ? ` הפגישה הבאה: ${dT(nextOf(n).s)}.` : '')) + `\n\nלעדכון באפליקציה:\n${invLink(n)}`;
  undo = () => put('sets', c); render(1); if (src) return { n, txt }; open('cmsg', { id, h: ns ? 'הפגישה עברה ל' + dT(ns) : 'הפגישה בוטלה', txt, u: 1, cal: 1 });
}
async function meetSay(t, sys) { // בקשות בדיבור ובכתיבה: קביעה, דחייה, ביטול, שיחה. מחזיר אמת אם טופל
  const o = MT.parse(t); if (!o || HOSTED && o.op === 'call') return false; const now = new Date(), fst = n => n.split(' ')[0], eq = (p, n) => C.norm(p.n) === C.norm(n) || C.norm(fst(p.n)) === C.norm(n);
  const hit = chavs().filter(c => !o.who.length || o.who.every(n => c.people.some(p => eq(p, n))));
  if (o.op !== 'new') {
    if (!hit.length && !o.meet) return false; const l = o.op === 'call' ? hit : hit.filter(nextOf); if (!l.length) { bot(o.who.length ? `לא מצאתי פגישה עם ${o.who.join(' ו')}.` : 'אין פגישה קרובה.', [{ l: 'חברותא חדשה', f: () => AC.cnew() }]); return true }
    const run = c => {
      if (o.op === 'call') return A.cstart({ id: c.id }); const x = nextOf(c), who = 'ה' + cName(c);
      const done = ns => { const z = meetSet(c.id, ns, 1); if (!z) return; const u = undo; bot(ns ? `${who} עברה ל${dT(ns)}.` : `הפגישה (${dT(x.s)}) בוטלה.`, [{ l: 'הודעה לשותף', f: () => open('cmsg', { id: c.id, h: 'הודעה לשותף', txt: z.txt }) }, { l: 'ביטול השינוי', f: () => { u(); bot('הוחזר.') } }]) };
      if (o.op === 'cancel') { if (o.d != null) { const w = MT.when({ ...o, c: null }, now, x.s); if (w && dkey(new Date(w)) !== dkey(new Date(x.s))) return bot(`הפגישה הקרובה היא ${dT(x.s)}. לבטל אותה?`, [{ l: 'כן, לבטל', f: () => done(0) }]) } return bot(`לבטל את ${who}, ${dT(x.s)}?`, [{ l: 'כן, לבטל', f: () => done(0) }, { l: 'לדחות במקום', f: () => A.cmeet({ id: c.id }) }]) }
      const ns = MT.when(o, now, x.s); if (!ns || ns === x.s) return bot(`${who}, ${dT(x.s)}. לאיזה מועד להעביר?`, [{ l: 'בחירת מועד', f: () => A.cmeet({ id: c.id }) }]); if (ns < now) return bot('המועד הזה כבר עבר. אפשר לומר למשל "תדחה למחר בשמונה בערב".');
      bot(`להעביר את ${who} ל${dT(ns)}?`, [{ l: 'כן, להעביר', f: () => done(ns) }, { l: 'מועד אחר', f: () => A.cmeet({ id: c.id }) }]);
    }; if (l.length > 1 && o.who.length !== 1 && o.meet && o.op !== 'call' && !sys) { run(l[0]); return true } if (l.length > 1 && o.op === 'call') { bot('עם מי?', l.slice(0, 5).map(c => ({ l: cName(c), f: () => run(c) }))); return true } run(l[0]); return true;
  }
  const at = MT.when(o, now), ppl = o.who.map(n => { const p = chavs().flatMap(c => c.people).find(p => eq(p, n)); return p ? { ...p } : { n } }), old = o.who.length && !o.days.length && hit.find(c => c.people.length === o.who.length), tp = [];
  let bk = all('books').filter(b => (' ' + C.norm(t) + ' ').includes(C.norm(b.he))).sort((a, b) => b.he.length - a.he.length)[0]; const cat = !bk && o.on ? C.CATALOG.find(x => C.norm(x.he) === C.norm(o.on)) : null; if (bk) tp.push({ b: bk.id, he: bk.he, pos: bk.pos || 0, note: '' });
  const c = { id: 'chav_' + C.uid(), people: ppl, days: o.days, f: at ? hhmm(new Date(at)) : '17:00', m: o.m, w: o.w, l: o.w === 'phys' ? o.l : '', topics: tp, once: at && !o.days.length ? [at] : [] }, edit = () => open('cedit', { c });
  if (!o.who.length) { bot('עם מי לקבוע?', [{ l: 'מילוי הפרטים', f: edit }]); return true } if (!at) { bot(`מתי לקבוע עם ${o.who.join(' ו')}? אפשר לומר הכול יחד, למשל: "תקבע חברותא עם ${o.who[0]} מחר בשמונה בערב".`, [{ l: 'בחירת מועד', f: edit }]); return true }
  const save = async ms => {
    const sh = ms - at; if (old) { const n = put('sets', { ...old, once: [...(old.once || []), ms] }); bot(`נקבע: ${cName(n)}, ${dT(ms)}.`, aft(n, () => put('sets', old))); return }
    if (sh && c.once.length) c.once = [ms]; c.f = hhmm(new Date(ms)); if (cat) try { const b = await C.makeBook(cat.key, cat.he); c.topics = [{ b: b.id, he: b.he, pos: 0, note: '' }] } catch { } const n = put('sets', c); bot(`נקבע: ${cName(n)}, ${daysTxt(n)}.`, aft(n, () => del('sets', n.id)));
  }, aft = (n, u) => [{ l: 'הזמנה לשותף', f: () => open('cinv', { id: n.id }) }, { l: 'פתיחה', f: () => AC.chav({ id: n.id }) }, { l: 'ביטול', f: () => { u(); bot('בוטל.') } }];
  bot(`לקבוע ${old ? 'פגישה נוספת' : 'חברותא'} עם ${ppl.map(p => p.n).join(' ו')}, ${o.days.length ? daysTxt(c) : dT(at)}, ${dur(old ? old.m : c.m)}${old ? '' : ', ' + whereTxt(c)}${tp[0] || cat ? ', ' + (tp[0] || cat).he : ''}?`, [{ l: 'כן, לקבוע', f: () => save(at) }, ...(o.c?.amb ? [{ l: 'ב־' + hhmm(new Date(at + 432e5)), f: () => save(at + 432e5) }] : []), { l: 'שינוי', f: () => old ? AC.cedit({ id: old.id }) : edit() }]); return true;
}

// ---------- צ׳אט בין השותפים ----------
// ההודעות עוברות ישירות בין המכשירים ונשמרות בהם. מה שנכתב כשהשותף לא מחובר עובר כששניהם בצ׳אט
let ct = null, ctR = '', ctP = [], ctT = 0;
const devId = () => { let d = localStorage.getItem('sl-dev'); if (!d) localStorage.setItem('sl-dev', d = C.uid() + C.uid()); return d };
const msgs = id => LS('sl-ch-' + id) || [], unread = id => { const r = +localStorage.getItem('sl-cr-' + id) || 0, d = devId(); return msgs(id).filter(m => m.d !== d && m.g > r).length };
function msgIn(id, l) { // l: מה שהגיע. בודקים כל שדה
  const o = msgs(id), have = new Set(o.map(m => m.i)), t = Date.now(), nw = (Array.isArray(l) ? l : []).slice(-200).filter(m => m && typeof m.i === 'string' && /^\w{4,40}$/.test(m.i) && typeof m.t === 'string' && m.t.trim() && !have.has(m.i)).map(m => ({ i: m.i, d: String(m.d || '').slice(0, 60), n: String(m.n || '').slice(0, 40), t: m.t.slice(0, 2000), a: Math.min(+m.a || t, t), g: t }));
  if (nw.length) localStorage.setItem('sl-ch-' + id, JSON.stringify([...o, ...nw].sort((a, b) => a.a - b.a).slice(-300))); return nw;
}
async function chatOn(id) {
  if (HOSTED || ctR === id && ct) return; ct?.leave(); ct = null; ctP = []; ctR = id; const k = ++ctT, again = ms => { if (k !== ctT) return; ct?.leave(); ct = null; ctT++; setTimeout(() => { if (ctR === id && !ct) chatOn(id) }, ms) };
  try { await loadCall(); const c = await window.SLCall.join(id + '|chat', { name: sets().me || 'שותף', text: 1, hist: () => msgs(id).slice(-100).map(({ g, ...m }) => m), on: x => { if (k !== ctT) return; if (x.msgs) { const nw = msgIn(id, x.msgs).filter(m => m.d !== devId()); if (nw.length && sheet?.k !== 'cchat') { toast((nw.at(-1).n || 'השותף') + ': ' + nw.at(-1).t.slice(0, 80)); render(1); drawCall() } } else if (x.lost || x.gone) return again(1000 + Math.random() * 3000); else if (x.peers) ctP = x.peers.filter(p => p.on); drawChat() } }); if (k !== ctT) return c.leave(); ct = c; drawChat() } catch { again(15000) }
}
function drawChat() {
  if (sheet?.k !== 'cchat') return; const id = sheet.id, d = devId(), l = msgs(id), e = $('#cl'); if (!e) return; localStorage.setItem('sl-cr-' + id, Date.now());
  $('#cst').textContent = ctP.length ? 'מחובר: ' + ctP.map(p => p.name || 'השותף').join(', ') : ct ? 'השותף לא בצ׳אט כרגע. מה שתכתוב יעבור אליו כששניכם תהיו כאן.' : 'מתחבר…';
  e.innerHTML = l.map((m, i) => `${!i || dkey(new Date(l[i - 1].a)) !== dkey(new Date(m.a)) ? `<p class="cday">${esc(dT(m.a).split(' ב־')[0])}</p>` : ''}<div class="${m.d === d ? 'me' : 'bot'}">${m.d === d ? '' : `<b>${esc(m.n || 'השותף')}</b>`}<span>${esc(m.t)}</span><small>${hhmm(new Date(m.a))}</small></div>`).join('') || '<p class="mut">עוד אין הודעות.</p>'; e.scrollTop = e.scrollHeight;
}
const FC = {
  frnd: () => `<h2>שיתוף לחבר</h2><label for="it">ההודעה</label><textarea id="it" rows="6">${esc('שלום, אני משתמש באפליקציה "סדרי לימוד": מעקב אחרי ספרים וסדרים, שניים מקרא ואחד תרגום, חברותות וזמני היום. היא חינמית ונפתחת בלי הרשמה:\nhttps://is.gd/sidrei')}</textarea><div class="row"><button type="button" class="pri" data-a="fwa">וואטסאפ</button>${navigator.share ? btn('cshare', 'שיתוף אחר', 'sec') : ''}${btn('ccopy', 'העתקה', 'sec')}</div><p class="mut">החבר מקבל אפליקציה ריקה משלו. הנתונים, הספרים והגיליון שלך לא עוברים אליו.${GS.client() ? ' אם ירצה, יוכל להיכנס עם Google ולקבל גיליון משלו.' : ''}</p>`,
  cmeet: () => { const c = chav(sheet.id), x = nextOf(c); if (!x) return `<h2>אין פגישה קרובה</h2><div class="row">${btn('cedit', 'קביעת זמן', 'pri', `data-id="${c.id}"`)}</div>`; const q = (t, l) => btn('cmv', l, 'chip', `data-s="${t}"`), D = n => { const d = new Date(x.s); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()) };
    return `<h2>שינוי הפגישה</h2><p>${esc(cName(c))}, <b>${esc(dT(x.s))}</b></p><h3>דחייה</h3><div class="chips">${q(x.s + 9e5, 'רבע שעה')}${q(x.s + 18e5, 'חצי שעה')}${q(x.s + 36e5, 'שעה')}${q(D(1), 'ביום')}${q(D(7), 'בשבוע')}</div><form data-f="cmv"><div class="two"><div><label for="md">מועד אחר</label><input id="md" type="date" required value="${dash(x.s)}"></div><div><label for="mh">שעה</label><input id="mh" type="time" required value="${hhmm(new Date(x.s))}"></div></div><div class="row"><button class="pri">העברה למועד הזה</button></div></form>
    <h3>אפשרויות נוספות</h3><div class="row">${HOSTED ? '' : btn('cstart', 'ללמוד בשיחה מרחוק', 'sec', `data-id="${c.id}"`)}${btn('clate', 'אני מאחר', 'sec', `data-id="${c.id}"`)}${btn('cmv', 'ביטול הפגישה הזאת', 'sec', 'data-s="0"')}</div><p class="mut">${c.days.length ? 'השינוי הוא רק לפגישה הזאת. הקביעות השבועית נשארת.' : 'זו פגישה חד־פעמית.'}</p>` },
  cmsg: () => { const c = chav(sheet.id); return `<h2>${esc(sheet.h)}</h2><p>לעדכן את ${c.people.length > 1 ? 'השותפים' : esc(c.people[0]?.n || 'השותף')}?</p><label for="it">ההודעה</label><textarea id="it" rows="7">${esc(sheet.txt)}</textarea><div class="row">${waBtns(c)}</div>${sheet.cal && nextOf(c) ? `<p class="mut">מה שכבר נשמר ביומן גוגל לא משתנה לבד. <a href="${esc(gcalUrl(c, 1))}" target="_blank" rel="noopener">הוספת הפגישה הבאה ליומן</a></p>` : ''}<div class="row">${sheet.u ? btn('cundo', 'ביטול השינוי', 'lnk') : ''}${btn('shut', 'סיום', 'lnk')}</div>` },
  cchat: () => { const c = chav(sheet.id), w = (c?.people || []).filter(p => p.t); return `<h2>צ׳אט${c ? ', ' + esc(cName(c)) : ' חברותא'}</h2><p class="mut" id="cst" aria-live="polite"></p>${sets().me ? '' : '<label for="cme">השם שלך, כפי שהשותפים יראו</label><input id="cme" maxlength="40">'}<div class="chat pch" id="cl"></div><form data-f="cchat" class="in"><textarea id="cm1" rows="1" maxlength="2000" placeholder="הודעה" aria-label="הודעה"></textarea><button class="pri">שליחה</button></form><div class="row">${w.map(p => `<a class="btn lnk" target="_blank" rel="noopener" href="https://wa.me/${wa(p.t)}?text=${encodeURIComponent(hi1({ people: [p] }) + 'כתבתי לך בצ׳אט של החברותא: ' + SITE + '#chat=' + sheet.id)}">להודיע ל${esc(p.n)} בוואטסאפ</a>`).join('') || btn('cchl', 'שליחת קישור לצ׳אט', 'lnk')}</div><p class="mut">ההודעות נשמרות במכשירים שלכם בלבד. מי שיש לו הקישור יכול להיכנס ולקרוא.</p>` },
  cedit: () => { const c = sheet.c; return `<h2>${chav(c.id) ? 'עריכת חברותא' : 'חברותא חדשה'}</h2><form data-f="chav"><fieldset><legend>שותפים</legend><ul class="list">${c.people.map((p, i) => `<li><div><b>${esc(p.n)}</b><div class="two"><div><label for="pt${i}">טלפון</label><input id="pt${i}" type="tel" dir="ltr" autocomplete="off" value="${esc(p.t || '')}"></div><div><label for="pe${i}">מייל</label><input id="pe${i}" type="email" dir="ltr" autocomplete="off" value="${esc(p.e || '')}"></div></div></div>${btn('cpdel', I('x'), 'ico', `data-i="${i}" aria-label="הסרת ${esc(p.n)}"`)}</li>`).join('')}</ul><div class="row">${navigator.contacts?.select ? btn('cpick', 'בחירה מאנשי הקשר', 'pri') : ''}</div><label for="pn">או שם של שותף</label><input id="pn" autocomplete="off">${btn('cpadd', I('plus') + 'הוספת שותף', 'sec')}</fieldset>
    <fieldset><legend>ימים</legend>${DL.map((d, i) => `<label class="cb"><input type="checkbox" id="cd${i}" ${c.days.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</fieldset><div class="two"><div><label for="cf">שעה</label><input id="cf" type="time" required value="${c.f}"></div><div><label for="cl">משך בדקות</label><input id="cl" type="number" min="5" max="480" required value="${c.m}"></div></div><label for="cdt">או פגישה אחת בתאריך</label><input id="cdt" type="date" value="${c.once?.[0] ? dash(c.once[0]) : ''}"><label for="cr">תזכורת מהאפליקציה</label><select id="cr">${[[0, 'בלי תזכורת'], [10, '10 דקות לפני'], [15, '15 דקות לפני'], [30, '30 דקות לפני'], [60, 'שעה לפני'], [120, 'שעתיים לפני']].map(x => opt(x[0], x[1], c.r ?? 15)).join('')}</select>${notif()}
    <fieldset><legend>איך לומדים</legend><label class="cb"><input type="radio" name="cw" id="cwp" value="phys" ${c.w !== 'meet' ? 'checked' : ''}>פנים אל פנים</label><label class="cb"><input type="radio" name="cw" id="cwm" value="meet" ${c.w === 'meet' ? 'checked' : ''}>מרחוק, בפגישת וידאו</label><label for="cloc">${c.w === 'meet' ? 'קישור לפגישה' : 'מקום'}</label><input id="cloc" ${c.w === 'meet' ? 'dir="ltr" inputmode="url" placeholder="https://meet.google.com/…"' : 'placeholder="למשל: בית המדרש, רחוב ומספר"'} value="${esc(c.l || '')}">${c.w === 'meet' ? '<p class="mut"><a href="https://meet.google.com/landing" target="_blank" rel="noopener">פתיחת Google Meet</a>: יוצרים שם פגישה לשימוש מאוחר יותר, מעתיקים את הקישור ומדביקים כאן. גם קישור זום מתאים.</p>' : ''}</fieldset>
    <fieldset><legend>מה לומדים</legend><ul class="list">${c.topics.map((t, i) => { const b = get('books', t.b); return `<li><div><b>${esc(t.he)}</b>${b ? `<label for="tp${i}">ממשיכים מ</label><select id="tp${i}" data-ti="${i}">${[...Array(C.total(b))].map((_, k) => opt(k, C.unit(b, k).name, t.pos || 0)).join('')}</select><label for="tn${i}">מקום מדויק</label><input id="tn${i}" value="${esc(t.note || '')}" placeholder="למשל: עמוד ב, או ס״ק י״ב">` : ''}</div>${btn('ctdel', I('x'), 'ico', `data-i="${i}" aria-label="הסרת ${esc(t.he)}"`)}</li>` }).join('')}</ul>${all('books').some(b => !c.topics.some(t => t.b === b.id)) ? `<label for="ct1">מהמדף שלי</label><select id="ct1" data-ct="1"><option value="">בחירת ספר</option>${all('books').filter(b => !c.topics.some(t => t.b === b.id)).map(b => opt(b.id, b.he)).join('')}</select>` : ''}<label for="cq">ספר אחר</label><div class="in"><input id="cq" autocomplete="off" placeholder="למשל: תענית">${btn('cfind', 'חיפוש', 'sec')}</div>${sheet.res ? `<div class="chips">${sheet.res.map(o => btn('cadd', esc(o.he), 'chip', `data-k="${esc(o.key)}" data-h="${esc(o.he)}"`)).join('') || '<span class="mut">לא נמצא</span>'}</div>` : ''}</fieldset>
    <div class="row"><button class="pri">שמירה</button>${chav(c.id) ? btn('cdel', 'מחיקת החברותא', 'lnk', `data-id="${c.id}"`) : ''}</div></form>` },
  csess: () => { const c = chav(sheet.id); return `<h2>סיימנו ללמוד</h2><p>${esc(cName(c))}</p><form data-f="csess">${c.topics.map((t, i) => { const b = get('books', t.b); if (!b) return ''; const n = C.total(b), p = Math.min(t.pos || 0, n - 1); return `<fieldset><legend>${esc(t.he)}</legend><p class="mut">התחלנו מ: ${esc(topicAt(t).txt)}</p><label for="s${i}">סיימנו עד סוף</label><select id="s${i}"><option value="">לא סיימנו יחידה שלמה</option>${[...Array(n - p)].map((_, k) => opt(p + k, C.unit(b, p + k).name)).join('')}</select><label for="sn${i}">נעצרנו ב</label><input id="sn${i}" value="${esc(t.note || '')}" placeholder="למשל: עמוד ב, או ס״ק י״ב"></fieldset>` }).join('')}<label for="sm">דקות</label><input id="sm" type="number" min="0" max="1440" value="${c.m}"><button class="pri">שמירת המקום</button></form>` },
  cinv: () => { const c = chav(sheet.id); return `<h2>הזמנה ושיתוף המקום</h2><label for="me">השם שלי, כפי שיופיע אצלם</label><input id="me" data-me="1" value="${esc(sets().me || '')}"><label for="it">ההודעה</label><textarea id="it" rows="9">${esc(sheet.txt ?? invText(c))}</textarea><p class="mut">ההודעה נפתחת בוואטסאפ, ואתה לוחץ על שליחה. מי שפותח את הקישור מקבל את החברותא והמקום באפליקציה שלו.</p><div class="row">${waBtns(c)}</div>` },
};
const dash = t => { const k = dkey(new Date(t)); return k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6) };
const keepC = () => { const c = sheet.c; if (!$('#cf')) return; const dt = val('cdt'), od = c.once?.[0], of = c.f; c.r = +val('cr'); c.days = DL.map((_, i) => i).filter(i => $('#cd' + i).checked); c.f = val('cf') || c.f; if (!dt) c.once = []; else if (!od || dt !== dash(od) || !c.days.length && of !== c.f) c.once = [+at0(new Date(dt + 'T00:00'), c.f)]; c.m = Math.max(5, Math.min(480, +val('cl') || 60)); c.topics.forEach((t, i) => { const e = $('#tp' + i); if (e) { t.pos = +e.value; t.note = val('tn' + i) } }); c.people.forEach((p, i) => { if ($('#pt' + i)) { p.t = val('pt' + i).slice(0, 25); p.e = val('pe' + i).slice(0, 80) } }); c.w = $('#cwm').checked ? 'meet' : 'phys'; c.l = val('cloc').slice(0, 300); const n = val('pn'); if (n) { c.people.push({ n: n.slice(0, 60) }) } };
const redraw = f => { keepC(); f?.(); const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y };
const cOpen = (c, ti, i) => { const t = c.topics[ti], b = get('books', t.b), k = Math.max(0, Math.min(i ?? t.pos ?? 0, C.total(b) - 1)), u = C.unit(b, k); scrollTo(0, 0); return openText({ ref: u.ref, n: b.he + ', ' + u.name, b: b.id, i: k, ch: c.id, ti }) };
function cMove(c, ti, upto, note, mins) { const t = c.topics[ti], b = get('books', t.b), a = Math.min(t.pos || 0, upto), l = markUnits(b, seq(a, upto), mins); const nb = get('books', b.id); put('books', { ...nb, pos: b.pos ?? 0 }); put('logs', { ...get('logs', l.id), ch: c.id }); const n = chav(c.id); put('sets', { ...n, topics: n.topics.map((x, k) => k === ti ? { ...x, pos: upto + 1, note } : x) }); return l }
const AC = {
  frnd: () => open('frnd'), fb: () => CN.can() ? open('fb') : toast('לא זמין כאן'), fwa: () => window.open('https://wa.me/?text=' + encodeURIComponent($('#it').value), '_blank', 'noopener'),
  cmeet: d => open('cmeet', { id: d.id }), cmv: d => meetSet(sheet.id, +d.s), cundo: () => { undo?.(); A.shut(); render(1); toast('הוחזר למועד הקודם') }, clate: d => { const c = chav(d.id); open('cmsg', { id: c.id, h: 'הודעה על איחור', txt: hi1(c) + 'אני מאחר בכ־10 דקות לחברותא. מתחילים מיד כשאגיע.' }) },
  cchat: d => { cMin = 1; drawCall(); open('cchat', { id: d.id }); drawChat(); chatOn(d.id) }, cchl: () => { const t = 'הצ׳אט של החברותא: ' + SITE + '#chat=' + sheet.id; navigator.share ? navigator.share({ text: t }).catch(() => { }) : copy(t) },
  chavs: () => { view = { k: 'chavs' }; render(); scrollTo(0, 0) }, chav: d => { sheet = null; drawSheet(); view = { k: 'chav', id: d.id }; render(); scrollTo(0, 0) },
  cnew: () => open('cedit', { c: { id: 'chav_' + C.uid(), people: [], days: [], f: '17:00', m: 60, topics: [] } }), cedit: d => open('cedit', { c: JSON.parse(JSON.stringify(chav(d.id))) }),
  cpick: async () => { try { const r = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: true }); redraw(() => r.forEach(p => { const n = (p.name?.[0] || p.tel?.[0] || '').slice(0, 60); if (n) sheet.c.people.push({ n, t: (p.tel?.[0] || '').slice(0, 25), e: (p.email?.[0] || '').slice(0, 80) }) })) } catch { toast('אנשי הקשר לא נפתחו. אפשר להקליד שם וטלפון.') } },
  cpadd: () => { if (!val('pn')) return toast('חסר שם'); redraw() }, cpdel: d => redraw(() => sheet.c.people.splice(+d.i, 1)), ctdel: d => redraw(() => sheet.c.topics.splice(+d.i, 1)),
  cfind: async () => { const q = val('cq'); if (!q) return; const r = await C.findBooks(q); if (sheet?.k === 'cedit') redraw(() => sheet.res = r.list) },
  cadd: async (d, e) => { e.disabled = true; try { const b = all('books').find(x => x.key === d.k) || await C.makeBook(d.k, d.h); redraw(() => { sheet.res = null; if (!sheet.c.topics.some(t => t.b === b.id)) sheet.c.topics.push({ b: b.id, he: b.he, pos: b.pos || 0, note: '' }) }) } catch (x) { toast(x.message) } },
  cdel: d => open('confirm', { t: 'למחוק את החברותא?', d: 'רישומי הלימוד יישארו בסיכומים.', y: 'מחיקה', f: () => { const c = chav(d.id); del('sets', d.id); undo = () => put('sets', c); view = null; toast('החברותא נמחקה', 1) } }),
  csess: d => open('csess', { id: d.id }), cinv: d => open('cinv', { id: d.id }), cread: d => { const c = chav(d.id); cOpen(c, +d.t, d.i == null ? undefined : +d.i) },
  cdone: () => { const c = chav(view.ch), { ti, i } = view; cMove(c, ti, i, '', 0); const b = get('books', c.topics[ti].b); i + 1 < C.total(b) ? cOpen(chav(c.id), ti, i + 1) : (view = { k: 'chav', id: c.id }, render(), toast(b.he + ' הושלם. הדרן עלך!')) },
  cwa: d => window.open('https://wa.me/' + d.t + '?text=' + encodeURIComponent($('#it').value.replace(invLink(chav(sheet.id)), () => invLink(chav(sheet.id), +d.i))), '_blank', 'noopener'), cshare: () => navigator.share({ text: $('#it').value }).catch(() => { }), ccopy: () => copy($('#it').value),
};
const thSet = (k, v) => { sheet.t[k] = v; const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y };
const callPre = v => { const n = val('cme').slice(0, 40), { id, t } = sheet; if (n) setS({ me: n }); callGo(id, t, v) };
const FF = {
  cmv: () => meetSet(sheet.id, +at0(new Date(val('md') + 'T00:00'), val('mh'))),
  cchat: () => { const t = val('cm1').slice(0, 2000), n = val('cme').slice(0, 40), id = sheet.id; if (!t) return; if (n) { setS({ me: n }); $('#cme').previousElementSibling.remove(); $('#cme').remove() } const m = { i: C.uid() + C.uid(), d: devId(), n: sets().me || '', t, a: Date.now() }; msgIn(id, [m]); ct?.send(m); $('#cm1').value = ''; drawChat(); $('#cm1').focus() },
  min: () => { const days = DL.map((_, i) => i).filter(i => $('#md' + i).checked); if (!days.length) return toast('צריך לבחור לפחות יום אחד'); setS({ min: [...(sets().min || []), { id: C.uid(), t: val('mt'), f: val('mf'), l: val('ml').slice(0, 60), r: +val('mr'), days }] }); drawSheet(); render(1); toast('המניין נוסף') },
  sleep: () => { const fr = sheet.first, by = $('#zv').checked ? Object.fromEntries([0, 1, 2, 3, 4, 6].map(w => [w, val('z' + w) || val('zd')])) : null; setS({ sleep: { d: val('zd'), by }, nus: val('nus'), tik: $('#zt').checked ? val('zk') : '', hz: $('#zh').checked, nosleep: 0 }); if (fr) { sheet = null; drawSheet(); render(); return toast('הכול מוכן. בהצלחה בלימוד!') } sheet = { k: 'sleep' }; drawSheet(); render(1); toast('נשמר') },
  pdf: async () => { const s = sheet, he = val('pn'), off = Math.max(1, Math.min(s.n, +val('po') || 1)); if (!he || s.sv) return; s.sv = 1; $('[data-f=pdf] .pri').textContent = 'שומר…'; const id = C.uid() + C.uid(); try { await P.save(id, s.f, s.c); COV[id] = s.c || null } catch (e) { s.sv = 0; s.er = e.message; s.he = he; return drawSheet() } const b = put('books', { id: C.uid(), key: 'pdf:' + id, he, unit: 'עמוד', pdf: id, off, secs: [{ t: '', he, s: 1, n: s.n - off + 1 }], done: {}, added: today() }); sheet = null; drawSheet(); tab = 'books'; view = { k: 'book', id: b.id }; render(); scrollTo(0, 0); toast('הספר במדף') },
  ai: () => aiSave(val('ak')), fb: async () => { const t = val('fbt'), s = sheet, b = $('[data-f=fb] .pri'); if (!t || s.bz) return; s.bz = 1; b.disabled = true; b.textContent = 'שולח…'; try { await CN.feedback(t, val('fbn')); s.ok = 1; if (sheet === s) drawSheet() } catch { s.bz = 0; b.disabled = false; b.textContent = 'שליחה'; toast('ההודעה לא נשלחה. בודקים את החיבור ומנסים שוב.') } },
  mem: () => { const t = val('mm').slice(0, 200); if (!t) return; setMem([...mem(), { t, d: today() }]); drawSheet() },
  cnt: () => { CN.setOn($('#cno').checked); if (CN.on()) CN.setName(val('cnn')); sheet = null; drawSheet(); toast('נשמר') },
  home: () => { const fr = sheet.first; if (fr && $('#cnn')) CN.setName(val('cnn')); keepH(); if (sheet.h === 'ring' && sheet.wu) { A.hsite(); if (sheet.wu) return } const { h, l, sites: w, c } = sheet; setS({ ...(fr ? { th: { b: 'plain', m: 'auto', ...sets().th, c } } : {}), home: h, ring: l.map(x => x.n ? { id: x.id, n: x.n } : { id: x.id }), sites: w }); try { localStorage.setItem('sl-ob', '1') } catch { } rp = ''; sheet = null; drawSheet(); tab = 'today'; view = null; render(); scrollTo(0, 0); fr ? open('sleep', { first: 1 }) : toast('מסך הבית עודכן') },
  chav: () => { keepC(); const c = sheet.c; if (!c.people.length) { drawSheet(); return toast('צריך לפחות שותף אחד') } if (c.w === 'meet' && c.l && !okUrl(c.l)) { drawSheet(); return toast('קישור הפגישה צריך להתחיל ב־https') } const bad = c.people.find(p => p.e && !mails({ people: [p] }).length); if (bad) { drawSheet(); return toast('המייל של ' + bad.n + ' לא תקין') } if (!c.days.length && c.once?.[0] < Date.now()) { drawSheet(); return toast('התאריך כבר עבר') } put('sets', c); sheet = null; drawSheet(); view = { k: 'chav', id: c.id }; render(); scrollTo(0, 0); toast('החברותא נשמרה') },
  csess: () => { const c = chav(sheet.id), m = Math.max(0, Math.min(1440, +val('sm') || 0)), got = c.topics.map((t, i) => ({ i, v: $('#s' + i)?.value ?? '', n: val('sn' + i).slice(0, 80) })), ok = got.filter(x => x.v !== ''), back = JSON.parse(JSON.stringify([c, ...c.topics.map(t => get('books', t.b)).filter(Boolean)])), ids = [];
    if (ok.length) ok.forEach((x, k) => ids.push(cMove(chav(c.id), x.i, +x.v, x.n === (c.topics[x.i].note || '') ? '' : x.n, Math.floor(m / ok.length) + (k ? 0 : m % ok.length)).id)); else ids.push(log({ t: cName(c), m, n: 0, ch: c.id }).id);
    const n = chav(c.id); put('sets', { ...n, topics: n.topics.map((t, i) => got[i].v === '' ? { ...t, note: got[i].n } : t) });
    undo = () => { put('sets', back[0]); back.slice(1).forEach(b => put('books', b)); ids.forEach(i => del('logs', i)) }; A.shut(); toast('המקום נשמר להמשך', 1) },
};

// ---------- קריאה ----------
const cache = {};
const hNum = (ty, n) => ty === 'Talmud' ? gem(Math.ceil(n / 2) + (0)) : gem(n);
async function openText(o) { if (o.b && get('books', o.b)?.pdf) { view = { k: 'pdf', n: o.n, b: o.b, i: o.i, ch: o.ch, ti: o.ti }; return render() } view = { k: 'read', ...o, load: 1 }; render(); try { const t = cache[o.ref] ??= await C.text(o.ref); if (view?.ref !== o.ref) return; view = { ...view, load: 0, tx: t, n: view.n || C.strip(t.he) }; loadLay(view) } catch (e) { delete cache[o.ref]; if (view?.ref !== o.ref) return; view = { ...view, load: 0, err: 1 } } render(1); if (o.g) document.getElementById('g' + o.g)?.scrollIntoView({ block: 'center' }) }
// ---------- ספר מקובץ PDF ----------
let pEl = null, pI = -1, bk = null, bkOn = 0, bkT = 0, bkS = 0, lock = null; const COV = {}; // COV: כריכות שכבר נטענו
const bkRtl = b => /[א-ת]/.test(b.he) || !/[a-z]/i.test(b.he), bkMark = (b, i) => all('marks').filter(m => m.b === b.id && +m.i === i).sort((x, y) => y.at - x.at)[0], tone = () => sets().pbg || (sets().pinv ? 'd' : 's');
const bkPos = (b, i) => `עמוד ${i + 1} מתוך ${C.total(b)}`;
function vPdf(v) {
  const b = get('books', v.b);
  return `<div id="bkr" data-b="${b.id}" class="bkr"><header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(b.he)}<small id="bkn"></small></h1>${btn('bkopt', I('sun'), 'ico', 'aria-label="תצוגה"')}</header><div id="pdfp" class="stage"><p class="load">פותח את הספר…</p></div>
  <footer class="bkf"><div id="bkp" hidden><img alt=""><b></b></div><div class="bks"><span id="bkl"></span><input id="bkr1" type="range" min="0" max="${C.total(b) - 1}" value="${v.i}" dir="${bkRtl(b) ? 'rtl' : 'ltr'}" aria-label="מעבר לעמוד"><span id="bkc"></span></div><div class="bkb">${btn('bkall', I('grid') + '<span>עמודים</span>')}${btn('bkmk', I('mark') + '<span>סימנייה</span>', '', 'id="bkm"')}${btn(v.ch ? 'cdone' : 'bkdn', I('ok') + `<span>${v.ch ? 'למדנו' : 'נלמד'}</span>`, '', 'id="bkd"')}${btn(AI.key() ? 'aiex' : 'chat', I('mic') + `<span>${AI.key() ? 'הסבר לי' : 'עוזר'}</span>`)}</div></footer></div>`;
}
/** מה שמשתנה מעמוד לעמוד, בלי לבנות את המסך מחדש */
function bkUpd() {
  const b = get('books', view?.b), e = $('#bkr'); if (!b || !e) return; const i = view.i, m = bkMark(b, i), on = !!b.done[i]; e.dataset.tone = tone(); e.classList.toggle('im', !!bkOn);
  $('#bkn').textContent = C.unit(b, i).name; $('#bkl').textContent = bkPos(b, i); $('#bkc').textContent = `נלמדו ${pct(b)}%`; $('#bkr1').value = i; $('#bkm').className = m ? 'on' : ''; $('#bkm').setAttribute('aria-pressed', !!m); $('#bkm').style.color = m ? m.c : ''; if (!view.ch) { $('#bkd').className = on ? 'on' : ''; $('#bkd').setAttribute('aria-pressed', on) } bk?.refresh();
}
function bkTo(i) { // העמוד התחלף בספר עצמו
  const b = get('books', view.b), was = view.i, u = C.unit(b, i); if (!view.ch && sets().pauto && i === was + 1 && !b.done[was] && Date.now() - bkT > 8000) markUnits(b, [was]);
  view = { ...view, i, n: b.he + ', ' + u.name }; bkT = Date.now(); if (!view.ch) put('books', { ...get('books', b.id), pos: i }); navLater(); bkUpd();
}
const bkStop = () => { bk?.destroy(); bk = null; bkOn = 0; pEl = null; clearTimeout(bkS); lock?.release?.().catch(() => { }); lock = null };
async function bkWake() { try { if (view?.k === 'pdf' && !lock && document.visibilityState === 'visible') { const l = await navigator.wakeLock.request('screen'); if (view?.k !== 'pdf' || lock) return l.release(); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null }) } } catch { } }
document.addEventListener('visibilitychange', () => bkWake());
async function drawPdf() {
  const st = $('#pdfp'), v = view, b = get('books', v.b); if (!st || !b) return; bkStop(); bkUpd(); bkT = Date.now(); const here = () => $('#pdfp') === st;
  try {
    const d = await P.doc(b.pdf); if (!here()) return;
    if (!d) return st.innerHTML = `<div class="empty"><p>הקובץ של הספר לא נמצא במכשיר הזה. הקובץ נשמר רק במכשיר שבו הוא הועלה.</p>${btn('pdfre', 'בחירת הקובץ', 'pri', `data-id="${b.id}"`)}</div>`;
    st.innerHTML = '<i class="stk a"></i><i class="stk z"></i>';
    bk = reader(st, {
      i: view.i, n: C.total(b), rtl: bkRtl(b), page: (i, W, H, q) => P.page(d, i + (b.off || 1), W, H, q), ribbon: i => bkMark(b, i)?.c || '', shown: c => { pEl = c; pI = view?.i }, turned: bkTo,
      tap: () => { bkOn = bkOn ? 0 : 1; bkUpd() }, end: to => toast(to < 0 ? 'זה העמוד הראשון' : 'זה העמוד האחרון'), fail: bkFail
    }); bkUpd(); bkWake();
    if (!localStorage.getItem('sl-bkh')) { localStorage.setItem('sl-bkh', '1'); toast('מחליקים כדי להפוך דף. נגיעה באמצע מסתירה את הכפתורים, ונגיעה כפולה מגדילה.') }
  } catch (e) { if (here()) bkFail(e) }
}
function bkFail(e) { const n = $('#pdfp'); bkStop(); if (n) n.innerHTML = `<div class="empty"><p>${esc(e.message?.match(/[א-ת]/) ? e.message : 'העמוד לא נפתח.')}</p>${btn('pdfagain', 'לנסות שוב', 'sec')}</div>` }
/** הזזת הסרגל: תצוגה קטנה של העמוד שאליו מגיעים */
function bkSlide(i, end) {
  const b = get('books', view.b), e = $('#bkp'); if (!e) return; clearTimeout(bkS); if (end) { e.hidden = true; return bk?.go(i) } if (!bk) return; e.hidden = false; e.dataset.i = i; e.querySelector('b').textContent = C.unit(b, i).name; $('#bkl').textContent = bkPos(b, i);
  bkS = setTimeout(async () => { try { const d = await P.doc(b.pdf), u = await P.thumb(d, i + (b.off || 1)); if (e.dataset.i === String(i)) e.querySelector('img').src = u } catch { } }, 70);
}
document.addEventListener('input', e => { if (e.target.id === 'bkr1') bkSlide(+e.target.value) }); document.addEventListener('change', e => { if (e.target.id === 'bkr1') bkSlide(+e.target.value, 1) });
document.addEventListener('keydown', e => { if (view?.k !== 'pdf' || !bk || sheet || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const s = bkRtl(get('books', view.b)) ? 1 : -1, d = { ArrowLeft: s, ArrowRight: -s, PageDown: 1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); bk.next(d) } });
// עמודים, תוכן עניינים וסימניות של הספר
function shBk() {
  const s = sheet, b = get('books', s.b), ms = all('marks').filter(m => m.b === b.id).sort((x, y) => x.i - y.i), T = [['p', 'עמודים'], ['m', 'סימניות'], ...(s.toc?.length ? [['t', 'תוכן']] : [])];
  return `<h2>${esc(b.he)}</h2><div class="seg" style="grid-template-columns:repeat(${T.length},1fr)">${T.map(([k, n]) => btn('bktab', n, s.t === k ? 'on' : '', `data-t="${k}" aria-pressed="${s.t === k}"`)).join('')}</div>` + (s.t === 'm' ? ms.length ? `<ul class="list">${ms.map(m => `<li>${btn('bkgo', `<i class="rib" style="background:${m.c}"></i><span><b>${esc(C.unit(b, +m.i).name)}</b><small>${esc(m.note || C.hebDate(new HD(new Date(m.at))))}</small></span>`, 'bk', `data-i="${m.i}"`)}${btn('bmk', I('gear'), 'ico', `data-id="${m.id}" aria-label="עריכת הסימנייה"`)}</li>`).join('')}</ul>` : '<p class="mut">עוד אין סימניות בספר הזה.</p>'
    : s.t === 't' ? `<ul class="list">${s.toc.map(([n, i, k]) => `<li>${btn('bkgo', `<span style="padding-inline-start:${k * 16}px"><b>${esc(n)}</b></span><small>${esc(gem(i + 1))}</small>`, 'bk', `data-i="${i}"`)}</li>`).join('')}</ul>`
      : `<div class="thg" dir="${bkRtl(b) ? 'rtl' : 'ltr'}">${[...Array(C.total(b))].map((_, i) => { const m = ms.find(x => +x.i === i); return btn('bkgo', `<span class="thb">${m ? `<i class="rib" style="background:${m.c}"></i>` : ''}${b.done[i] ? `<u>${I('ok')}</u>` : ''}</span>${esc(gem(C.unit(b, i).n))}`, i === s.i ? 'cur' : '', `data-i="${i}" aria-label="${esc(C.unit(b, i).name)}${b.done[i] ? ', נלמד' : ''}"`) }).join('')}</div>`);
}
async function bkThumbs() {
  const s = sheet, b = get('books', s.b), g = $('.thg'); if (!g) return; g.querySelector('.cur')?.scrollIntoView({ block: 'center' }); const d = await P.doc(b.pdf).catch(() => null); if (!d || !g.isConnected) return;
  const io = new IntersectionObserver(l => { if (!g.isConnected) return io.disconnect(); for (const x of l) if (x.isIntersecting) { const e = x.target; io.unobserve(e); P.thumb(d, +e.dataset.i + (b.off || 1)).then(u => { if (e.isConnected) e.querySelector('.thb').style.backgroundImage = `url(${u})` }).catch(() => { }) } }, { root: $('.sh'), rootMargin: '200px' }); g.querySelectorAll('button').forEach(e => io.observe(e));
}
const shBkOpt = () => `<h2>תצוגת הספר</h2><div class="tns">${[['w', 'לבן'], ['s', 'קלף'], ['d', 'לילה']].map(([k, n]) => btn('bktone', `<i class="tn ${k}">אבג</i>${n}`, tone() === k ? 'on' : '', `data-c="${k}" aria-pressed="${tone() === k}"`)).join('')}</div><label class="cb wide"><input type="checkbox" data-sw="pauto" ${sets().pauto ? 'checked' : ''}>לסמן עמוד כנלמד כשעוברים לעמוד הבא</label><p class="mut">הסימון נעשה רק אם העמוד היה פתוח לפחות 8 שניות.</p>`;
async function covers() { for (const e of document.querySelectorAll('.cov[data-p]')) { const id = e.dataset.p; if (COV[id] == null) { COV[id] = ''; COV[id] = await P.cover(id).catch(() => '') } if (COV[id] && e.isConnected && !e.classList.contains('pc')) { e.classList.add('pc'); e.style.backgroundImage = `url(${COV[id]})` } } }
// בחירת קובץ: קריאת שם ומספר עמודים לפני ההוספה
async function pdfPick(f) {
  const s = sheet; if (!f || s?.k !== 'pdf') return; s.er = ''; s.f = null; s.bz = 1; drawSheet();
  try { const d = await P.read(f); let t = ''; try { t = (await d.getMetadata()).info?.Title || '' } catch { } s.f = f; s.n = d.numPages; const nm = f.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim(); s.he = /[א-ת]/.test(nm) ? nm : /[א-ת]/.test(t) ? t.trim() : nm; s.c = await P.front(d); d.destroy() } catch (e) { s.er = e.message }
  s.bz = 0; if (sheet === s) drawSheet();
}
const shPdf = () => { const s = sheet, re = s.re && get('books', s.re); return `<h2>${re ? 'בחירת הקובץ של ' + esc(re.he) : 'הוספת ספר מקובץ PDF'}</h2>${s.f && !re ? `<form data-f="pdf">${s.c ? `<img class="pcv" src="${s.c}" alt="העמוד הראשון בקובץ">` : ''}<label for="pn">שם הספר</label><input id="pn" required maxlength="80" value="${esc(s.he)}"><label for="po">באיזה עמוד בקובץ מתחיל עמוד א׳ של הספר?</label><input id="po" type="number" inputmode="numeric" min="1" max="${s.n}" value="1"><p class="mut">בקובץ ${s.n === 1 ? 'עמוד אחד' : s.n + ' עמודים'}. אם יש בהתחלה שער והקדמה, כותבים כאן את מספר העמוד שאחריהם. אפשר להשאיר 1.</p><button class="pri">${s.sv ? 'שומר…' : 'הוספה למדף'}</button></form>` : `<label class="btn pri big pfl">${s.bz ? 'קורא את הקובץ…' : 'בחירת קובץ מהטלפון'}<input id="pf" type="file" accept="application/pdf,.pdf" ${s.bz ? 'disabled' : ''}></label>`}${s.er ? `<p class="wer" role="alert">${esc(s.er)}</p>` : ''}<p class="mut">הקובץ נשמר רק במכשיר הזה, ולא נשלח לאף אחד. ההתקדמות והסימניות נשמרות עם שאר הלימוד. במכשיר אחר בוחרים את הקובץ פעם נוספת.</p>` };
const pdfName = (b, i) => b.he + ', ' + C.unit(b, i).name;
function openUnit(b, i, g) { const u = C.unit(b, i); put('books', { ...b, pos: i }); return openText({ ref: u.ref, n: b.he + ', ' + u.name, b: b.id, i, g }) }
const YS = {}; // טקסט מלא של מדורי ספר הישר שכבר נטענו
const yText = async sec => YS[sec] ??= (await C.text(sec)).text.flat(9).map(C.plain).filter(Boolean).join('\n');
async function loadReka(a) { // מחזיר את הקטעים כלשונם, ומסמן בשלוש נקודות מקום שבו דילגנו
  const o = []; let last; for (const x of Y.reka(a)) { const c = Y.cut(await yText(x.sec), x); if (!c) continue; if (last && last.sec === x.sec && c.a < last.z && c.a >= last.a) continue; o.push(c.t); last = { sec: x.sec, a: c.a, z: c.z } } return o;
}
function vReka(v) {
  const l = Y.reka(v.a), s = sets(); if (s.reka === false) return btn('rekat', 'להציג רקע מספר הישר', 'lnk'); if (!l.length) return '<p class="mut">לעלייה הזאת לא נבחר קטע רקע מספר הישר.</p>';
  return `<div class="rk"><div class="hd"><h2>רקע: ספר הישר</h2>${btn('rekat', 'הסתרה', 'lnk')}</div>${!v.rk ? '<p class="load">טוען את הרקע…</p>' : v.rk.length ? `<div style="font-size:${Math.max(17, s.font - 4)}px">${v.rk.map(t => `<p>${esc(t)}</p>`).join('<span class="gap" aria-label="דילוג">…</span>')}</div><p class="src">קטעים נבחרים כלשונם, ולא הנוסח המלא. ספר הישר הוא מדרש, ולא פשט. דפוס ליוורנו 1870, ספריא.</p>${btn('read', 'לנוסח המלא', 'lnk', `data-r="${esc(l[0].sec)}" data-n="ספר הישר"`)}` : '<p class="mut">הרקע לא נטען. כדאי לבדוק את החיבור.</p>'}</div>`;
}
async function openSmt(p, i) {
  const a = C.aliyot(p.names)[i - 1], r = a.b.replace(':', '.') + '-' + a.e.replace(':', '.'); view = { k: 'smt', p, i, a, load: 1 }; render(); const me = view;
  if (sets().reka !== false && !HOSTED && Y.reka(a).length) loadReka(a).catch(() => []).then(rk => { if (view?.k === 'smt' && view.p === p && view.i === i) { view.rk = me.rk = rk; render(1) } });
  try {
    const L = async pre => cache[pre + a.k + r] ??= C.verseMap((await C.text(pre + a.k + '.' + r)).text, a);
    const [m, t] = await Promise.all([L(''), L('Onkelos ')]); let rs = {}; if (sets().rashi) rs = await L('Rashi on ').catch(() => ({}));
    if (view !== me) return; view = { ...me, load: 0, m, t, rs };
  } catch { if (view !== me) return; view = { ...me, load: 0, err: 1 } } render(1);
}
const noT = s => s.replace(/[\u0591-\u05AF\u05BD\u05C0]/g, '').replace(/׀/g, '');
const errBox = ref => `<div class="empty"><p>${HOSTED ? 'הטקסטים עצמם נפתחים באפליקציה המלאה. כאן אפשר לסמן, לרשום ולפתוח את המקור בספריא.' : 'לא הצלחתי לטעון את הטקסט מספריא. כדאי לבדוק את החיבור ולנסות שוב.'}</p><div class="row">${HOSTED ? '' : btn('retry', 'ניסיון נוסף', 'pri')}<a class="btn sec" target="_blank" rel="noopener" href="https://www.sefaria.org.il/${encodeURI(ref.replace(/ /g, '_')).replace(/\?/g, '%3F')}?lang=he">פתיחה באתר ספריא</a></div></div>`;
const fontBtns = () => `${btn('font', 'א−', 'ico', 'data-d="-2" aria-label="הקטנת כתב"')}${btn('font', 'א+', 'ico', 'data-d="2" aria-label="הגדלת כתב"')}`;
function smtText(v, s, md) {
  const ks = Object.keys(v.m), cn = k => k.split(':'), sup = k => { const [c, n] = cn(k); return `<sup>${n === '1' ? gem(+c) + ' ' : ''}${gem(+n)}</sup>` }, tm = k => esc(s.taam ? v.m[k] : noT(v.m[k]));
  const sb = k => { const [c, n] = cn(k); return segBtns(v.p.he + ' ' + gem(+c) + ', ' + gem(+n), v.a.k + ' ' + c + ':' + n, c + '_' + n, c + '_' + n, `${v.a.k}.${c}.${n}`) }, rs = k => s.rashi && v.rs[k] ? `<p class="rs">${esc(v.rs[k])}</p>` : '';
  if (md === 'all' && s.smtL === 'a') { const part = (h, f, id) => `<h3>${h}</h3>${ks.map((k, i) => `<article${id ? ` id="g${cn(k).join('_')}"` : ''}>${f(k)}${sb(k)}</article>`).join('')}`; return `<div class="tx" style="font-size:${s.font}px">${part('מקרא' + (s.twice ? ' א׳' : ''), k => `<p class="mk">${sup(k)}${tm(k)}</p>${rs(k)}`, 1)}${s.twice ? part('מקרא ב׳', k => `<p class="mk">${sup(k)}${tm(k)}</p>`) : ''}${part('תרגום', k => `<p class="tg">${sup(k)}${esc(v.t[k] || '')}</p>`)}</div>` }
  return `<div class="tx" style="font-size:${s.font}px">${ks.map(k => `<article id="g${cn(k).join('_')}">${md === 't' ? '' : `<p class="mk">${sup(k)}${tm(k)}</p>${s.twice ? `<p class="mk two">${tm(k)}</p>` : ''}`}${md === 'm' ? '' : `<p class="tg">${md === 't' ? sup(k) : ''}${esc(v.t[k] || '')}</p>`}${rs(k)}${sb(k)}</article>`).join('')}</div>`;
}
const smtLay = () => `<div class="seg s2" role="group" aria-label="סדר הקריאה">${[['v', 'פסוק אחר פסוק'], ['a', 'כל העלייה ברצף']].map(([k, n]) => btn('smtl', n, (sets().smtL || 'v') === k ? 'on' : '', `data-k="${k}" aria-pressed="${(sets().smtL || 'v') === k}"`)).join('')}</div>`;
function vSmtRead(v) {
  const s = sets(), q = partsOf(v.p), md = mode(), ks = need(v.p, v.i), tg = (k, l) => btn('tog', l, 'chip' + (s[k] ? ' on' : ''), `data-k="${k}" aria-pressed="${!!s[k]}"`);
  return `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(v.p.he)}, עלייה ${gem(v.i)}</h1>${fontBtns()}</header><section class="rd"><div class="al">${N7.map(i => btn('smtgo', `<b>${gem(i).replace('׳', '')}</b>${smtOf(v.p).includes(i) ? I('ok') : b3(q, i)}`, (smtOf(v.p).includes(i) ? 'on' : '') + (i === v.i ? ' cur' : ''), `data-i="${i}" aria-label="עלייה ${gem(i)}"`)).join('')}</div><p class="mut">${esc(C.rangeHe(v.a))} · ${v.a.v} פסוקים</p>
  <div class="seg s3" role="group" aria-label="מה קוראים עכשיו">${[['all', 'הכול'], ['m', 'מקרא'], ['t', 'תרגום']].map(([k, n]) => btn('smtm', n, md === k ? 'on' : '', `data-m="${k}" aria-pressed="${md === k}"`)).join('')}</div>${md === 'all' ? smtLay() : ''}<div class="chips">${md === 't' ? '' : tg('twice', 'מקרא פעמיים') + tg('taam', 'טעמים')}${tg('rashi', 'רש״י')}</div>
  ${HOSTED ? '' : vReka(v)}${v.load ? '<p class="load">טוען את הטקסט…</p>' : v.err ? errBox(v.a.k + '.' + v.a.b.replace(':', '.')) : smtText(v, s, md)}
  ${smtOf(v.p).includes(v.i) ? `<div class="stp"><p class="dn">${I('ok')}<span>עלייה ${gem(v.i)}: בוצע</span></p>${btn('par', 'תיקון', 'lnk', `data-p="${v.p.id}"`)}</div>` : `<div class="stp">${q.some(x => x.includes(v.i)) ? `<p class="dn">${I('ok')}<span>${KS.filter((n, k) => q[k].includes(v.i)).join(', ')}: בוצע</span></p>` : '<p class="dn"></p>'}${btn('par', 'סימון חלקי', 'lnk', `data-p="${v.p.id}"`)}</div>`}
  <div class="row end">${btn('smtdone', ks.length ? 'סיימתי ' + vav(ks.map(k => KS[k])) : 'לעלייה הבאה', 'pri')}</div><p class="src">מקרא על פי המסורה, תרגום אונקלוס ורש״י: ספריא</p></section>`;
}
function flatText(t, bold) {
  const o = [], daf = t.addr[0] === 'Talmud', f = t.first || [];
  const nm = p => { const q = [...p]; if (daf && q.length) { const a = q[0]; q[0] = null; return (q[1] === 1 ? `דף ${gem(Math.ceil(a / 2))} ע״${a % 2 ? 'א' : 'ב'}` : '') } return q.slice(-2).map(gem).join(', ') };
  const start = f.map(x => { const m = /^(\d+)([ab])$/.exec(x); return m ? m[1] * 2 - (m[2] === 'a' ? 1 : 0) : +x || 1 });
  const walk = (x, path, lead) => { if (Array.isArray(x)) x.forEach((y, i) => { const L = path.length, base = lead && i === 0 ? start[L] || 1 : (lead ? (start[L] || 1) + i : i + 1); walk(y, [...path, base], lead && i === 0) }); else { const s = bold ? C.plainB(x) : C.plain(x); if (s) o.push({ p: path.join('_'), l: nm(path), s }) } };
  const depthHave = (function d(x) { return Array.isArray(x) ? 1 + d(x.find(y => Array.isArray(y) ? y.length : y) ?? '') : 0 })(t.text), pre = start.slice(0, Math.max(0, t.depth - depthHave));
  walk(t.text, pre, true); return o;
}
const lay = () => sets().lay || {};
const boldH = x => esc(x).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
// טוען את השכבות שנבחרו (שטיינזלץ, רש״י, ברטנורא…) ומצמיד אותן לשורות לפי מספר השורה
async function loadLay(v) {
  if (!v.tx) return; const L = C.layers(v.tx).filter(l => lay()[l[2]]), sec = v.tx.ref.match(/ (\d+[ab]?(?::\d+)*(?:-[\d:ab]+)?)$/)?.[1]; if (!sec) return;
  for (const [bk, , k] of L) { const key = 'L' + bk + sec; if (cache[key]) continue; try { const t = await C.text(bk + ' ' + sec, 1), m = {}; for (const x of flatText(t, 1)) { const q = x.p.split('_').slice(0, v.tx.depth).join('_'); m[q] = (m[q] ? m[q] + '\n' : '') + x.s } cache[key] = m } catch { cache[key] = {} } if (view?.ref === v.ref) render(1) }
}
const layOf = (v, bk) => cache['L' + bk + v.tx.ref.match(/ (\d+[ab]?(?::\d+)*(?:-[\d:ab]+)?)$/)?.[1]];
const footRow = (b, v) => { const on = b && b.done[v.i]; return `${b && v.ch ? `<div class="row end">${btn('cdone', 'למדנו, להמשיך', 'pri')}${v.i > 0 ? btn('cread', 'הקודם', 'sec', `data-id="${v.ch}" data-t="${v.ti}" data-i="${v.i - 1}"`) : ''}${v.i < C.total(b) - 1 ? btn('cread', 'הבא', 'sec', `data-id="${v.ch}" data-t="${v.ti}" data-i="${v.i + 1}"`) : ''}${btn('chav', 'לחברותא', 'lnk', `data-id="${v.ch}"`)}</div>` : b ? `<div class="row end">${btn('udone', on ? I('ok') + 'נלמד. להמשך' : 'סיימתי, להמשיך', 'pri')}${v.i > 0 ? btn('bread', 'הקודם', 'sec', `data-id="${b.id}" data-i="${v.i - 1}"`) : ''}${v.i < C.total(b) - 1 ? btn('bread', 'הבא', 'sec', `data-id="${b.id}" data-i="${v.i + 1}"`) : ''}</div>` : ''}` };
function vRead(v) {
  const s = sets(), b = v.b && get('books', v.b), on = b && b.done[v.i], t = v.tx, L = t ? C.layers(t) : [], act = L.filter(l => lay()[l[2]]), stz = L.some(l => l[2] === 'stz'), mix = stz && s.gm === 'mix' && lay().stz;
  return `<header class="bar">${btn('close', I('back'), 'ico', 'aria-label="חזרה"')}<h1>${esc(v.n || 'טוען…')}</h1>${fontBtns()}</header><section class="rd">${v.load ? '<p class="load">טוען את הטקסט…</p>' : v.err ? errBox(v.ref) : `${stz ? `<div class="seg s3" role="group" aria-label="תצוגת הגמרא">${[['', 'גמרא'], ['mix', 'גמרא נוחה'], ['both', 'גמרא וביאור']].map(([k, n]) => { const c = !lay().stz ? '' : s.gm === 'mix' ? 'mix' : 'both'; return btn('gm', n, c === k ? 'on' : '', `data-k="${k}" aria-pressed="${c === k}"`) }).join('')}</div>` : ''}<div class="chips">${btn('tog', 'ניקוד וטעמים', 'chip' + (s.nik === false ? '' : ' on'), 'data-k="nik"')}${L.filter(l => l[2] !== 'stz').map(l => btn('lay', l[1], 'chip' + (lay()[l[2]] ? ' on' : ''), `data-k="${l[2]}" aria-pressed="${!!lay()[l[2]]}"`)).join('')}</div>${mix ? '<p class="mut">המודגש הוא לשון הגמרא, והשאר ביאור.</p>' : ''}<div class="tx" style="font-size:${s.font}px">${flatText(t).map(x => { const ex = act.map(l => [l, layOf(v, l[0])?.[x.p]]), m = mix && ex.find(e => e[0][2] === 'stz')?.[1]; return `<article id="g${x.p}"><p class="mk${m ? ' mix' : ''}">${x.l && !v.pl ? `<sup>${esc(x.l)}</sup>` : ''}${m ? boldH(m) : esc(s.nik === false ? C.strip(x.s) : x.s)}</p>${ex.filter(e => e[1] && !(m && e[0][2] === 'stz')).map(([l, y]) => `<p class="rs" data-l="${l[2]}"><i>${l[1]}</i> ${boldH(y)}</p>`).join('')}${v.pl ? '' : segBtns(v.n, C.segRef(t, x.p), x.p, x.p, v.ref)}</article>` }).join('')}</div>`}
  ${footRow(b, v)}${!b && !v.pl && !v.more && t && (t.next || t.prev) ? `<div class="row end">${t.next ? btn('rnx', 'הבא', 'sec', `data-r="${esc(t.next)}"`) : ''}${t.prev ? btn('rnx', 'הקודם', 'sec', `data-r="${esc(t.prev)}"`) : ''}${AI.key() ? btn('aiex', 'הסבר לי', 'pri') : ''}</div>` : ''}${v.more ? `<div class="row end">${v.more.map(([r, n]) => btn('sid', n, 'sec', `data-r="${esc(r)}" data-n="${esc(n)}"`)).join('')}</div>` : ''}${t ? `<p class="src">${esc(t.ver || '')} · ${esc(t.lic || '')} · ספריא${act.some(l => l[2] === 'stz') ? '. ביאור הרב עדין אבן ישראל שטיינזלץ, הוצאת קורן, CC-BY-NC' : ''}</p>` : ''}</section>`;
}
// סימנייה ומפרשים ליד כל קטע
const segBtns = (n, ref, g, mg, mr) => `<div class="sb">${btn('mk', I('mark'), 'ico', `data-g="${mg}" data-n="${esc(n)}" data-r="${esc(mr)}" aria-label="סימנייה"`)}${HOSTED ? '' : btn('mef', I('books'), 'ico', `data-r="${esc(ref)}" data-n="${esc(n)}" aria-label="מפרשים"`)}</div>`;
async function openMef(ref, n) {
  open('mef', { r: ref, n }); const me = sheet;
  try { me.l = cache['M' + ref] ??= await C.links(ref) } catch { me.err = 1 } if (sheet === me) { drawSheet(); if (me.l?.length) { const x = me.l.find(x => x.n === sets().lastMef) || me.l[0]; loadMef(me, me.l.indexOf(x)) } }
}
async function loadMef(me, i) {
  const x = me.l[i]; me.i = i; me.all = 0; me.tx = null; const top = $('.sh')?.scrollTop; if (sheet === me) { drawSheet(); if (top) $('.sh').scrollTop = top }
  const o = []; for (const y of x.refs.slice(0, 12)) { try { const t = cache['X' + y.r] ??= await C.text(y.r, 1); o.push({ h: y.h, s: flatText(t, 1).map(z => z.s).join('\n') }) } catch { o.push({ h: y.h, s: '' }) } }
  if (sheet !== me || me.i !== i) return; me.tx = o; const tp = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = tp;
}
function shMef() {
  const m = sheet; if (m.err) return `<h2>מפרשים</h2><p>לא הצלחתי לטעון את רשימת המפרשים. כדאי לבדוק את החיבור ולנסות שוב.</p>`; if (!m.l) return '<h2>מפרשים</h2><p class="load">טוען…</p>'; if (!m.l.length) return `<h2>מפרשים</h2><p>${esc(m.n)}</p><p>לא נמצאו בספריא מפרשים שמקושרים לקטע הזה.</p>`;
  const gs = [...new Set(m.l.map(x => x.g))], sh = m.all ? m.l : m.l.filter((x, i) => i < 8 || i === m.i);
  return `<h2>מפרשים</h2><p class="mut">${esc(m.n)}</p>${gs.filter(g => sh.some(x => x.g === g)).map(g => `<h3>${g}</h3><div class="chips">${sh.filter(x => x.g === g).map(x => { const i = m.l.indexOf(x); return btn('mefi', esc(x.n), 'chip' + (i === m.i ? ' on' : ''), `data-i="${i}" aria-pressed="${i === m.i}"`) }).join('')}</div>`).join('')}${sh.length < m.l.length ? btn('mefall', `כל ${m.l.length} המקורות`, 'lnk') : ''}<div class="tx mf" style="font-size:${sets().font}px">${!m.tx ? '<p class="load">טוען…</p>' : m.tx.map(x => `<article>${m.tx.length > 1 || m.l[m.i].g !== 'מפרשים' ? `<small>${esc(x.h)}</small>` : ''}<p>${x.s ? boldH(x.s) : 'הטקסט לא זמין בעברית.'}</p></article>`).join('')}</div>${m.l[m.i]?.refs.length > 12 ? '<p class="mut">מוצגים 12 הקטעים הראשונים.</p>' : ''}<p class="src">ספריא</p>`;
}

// ---------- לוח ----------
const MN = h => C.strip(h.render('he')).split(' ').slice(1, -1).join(' ').replace(/,$/, '') || h.getMonthName();
const monthsOf = y => { const o = []; let h = new HD(1, C.months.TISHREI, y); while (h.getFullYear() === y) { o.push(h); h = new HD(h.abs() + h.daysInMonth()) } return o };
const mName = h => C.hebDate(h).split(' ').slice(1, -1).join(' ');
function grid(m0, pr) {
  const s = sets(), n = m0.daysInMonth(), last = new HD(m0.abs() + n - 1), ev = C.events(s, m0, last), t = new HD(new Date()).abs(), cy = C.cycle(C.cycleYear(m0)).concat(C.cycle(C.cycleYear(last)));
  let c = [...Array(m0.getDay())].map(() => '<td class="no"></td>');
  for (let i = 0; i < n; i++) { const h = new HD(m0.abs() + i), g = h.greg(), e = ev.filter(x => x.abs === h.abs()), sd = e.filter(x => !x.candle), p = cy.find(x => x.abs === h.abs()), df = pr && C.daily('dafyomi', h), a = p && smtOf(p).length; c.push(`<td class="${h.getDay() === 6 ? 'sh' : ''}${h.abs() === t ? ' td' : ''}"${pr ? '' : ` data-a="day" data-d="${h.abs()}" tabindex="0" role="button"`}><b>${gem(h.getDate()).replace(/[׳״]/g, '')}</b><i>${g.getDate()}${g.getDate() === 1 || !i ? '/' + (g.getMonth() + 1) : ''}</i>${sd.map(x => `<span>${esc(x.t)}</span>`).join('')}${pr ? e.filter(x => x.candle).map(x => `<small>${esc(x.t)}</small>`).join('') + (df ? `<small>${esc(df.t)}</small>` : '') + (p ? `<small class="bx">שמו״ת ${a === 7 ? '☑' : '☐'}</small>` : '') : a === 7 ? '<u></u>' : ''}</td>`) }
  while (c.length % 7) c.push('<td class="no"></td>');
  return `<table class="cal"><thead><tr>${DAYS.map((d, i) => `<th>${pr ? d : DL[i]}</th>`).join('')}</tr></thead><tbody>${[...Array(c.length / 7)].map((_, i) => `<tr>${c.slice(i * 7, i * 7 + 7).join('')}</tr>`).join('')}</tbody></table>`;
}
const LINKS = [['פורטל הדף היומי', 'https://daf-yomi.com/', 'שיעורים, תרשימים ומראי מקומות'], ['דרשו', 'https://dirshu.co.il/', 'הדף היומי בהלכה ומבחנים'], ['קול הלשון', 'https://www.kolhalashon.com/', 'שיעורים להאזנה', 1], ['ספריא', 'https://www.sefaria.org.il/', 'מאגר המקורות שממנו נפתחים הטקסטים'], ['היברו־בוקס', 'https://hebrewbooks.org/', 'ספרים סרוקים להורדה', 1], ['על התורה', 'https://mg.alhatorah.org/', 'מקראות גדולות'], ['ויקיטקסט', 'https://he.wikisource.org/', 'ספרים פתוחים']];
function vCal() {
  const { h } = now(); if (!calY) { calY = h.getFullYear(); calM = monthsOf(calY).findIndex(m => h.abs() < m.abs() + m.daysInMonth()) }
  const m = monthsOf(calY)[calM], s = sets(), z = C.zmanim(s, new Date()), nz = nextZ(z);
  return `<header class="bar"><h1>לוח וזמני היום</h1></header><section><div class="hd mo">${btn('calp', I('back'), 'ico', 'aria-label="חודש קודם"')}<h2>${esc(mName(m))} ${C.hebYear(calY)}</h2>${btn('caln', I('fwd'), 'ico', 'aria-label="חודש הבא"')}</div>${grid(m)}<div class="row">${HOSTED ? '' : btn('prm', 'הדפסת החודש', 'sec') + btn('pry', 'הדפסת לוח שנתי ' + C.hebYear(calY), 'sec')}${btn('rem', 'חיבור ליומן', 'pri')}</div></section>
  <section class="tint"><div class="hd"><h2>זמני היום ב${esc(s.city)}</h2>${btn('settings', 'שינוי מקום', 'lnk')}</div><dl class="zm">${z.map(x => `<div class="${x === nz ? 'nx' : ''}"><dt>${esc(x.n)}</dt><dd>${hhmm(x.t)}</dd></div>`).join('')}</dl><p class="mut">חישוב אסטרונומי בגובה פני הים, צאת הכוכבים לפי 8.5°. יש להחמיר כמה דקות.</p></section>
  <section><h2>כל הלימודים היומיים להיום</h2><ul class="list">${C.DAILY.map(([id, n]) => { const o = C.daily(id, h); return o ? `<li><div><b>${esc(o.t)}</b><small>${esc(n)}</small></div>${o.ref ? btn('read', 'פתיחה', 'sec', `data-r="${esc(o.ref)}" data-n="${esc(n + ': ' + o.t)}"`) : ''}</li>` : '' }).join('')}</ul></section>
  <section><h2>מקומות ללימוד</h2><ul class="list">${sites().map(w => `<li><div><b>${esc(w.n)}</b><small>${esc(host(w.u))}</small></div>${btn('site', 'פתיחה', 'sec', `data-u="${esc(w.u)}" data-n="${esc(w.n)}"`)}${btn('sitedel', I('x'), 'ico', `data-id="${w.id}" aria-label="הסרת ${esc(w.n)}"`)}</li>`).join('')}${LINKS.map(([n, u, d, x]) => `<li><div><b>${n}</b><small>${d}</small></div>${HOSTED || x ? `<a class="btn sec" href="${u}" target="_blank" rel="noopener">פתיחה</a>` : btn('site', 'פתיחה', 'sec', `data-u="${u}" data-n="${n}"`)}</li>`).join('')}</ul></section>`;
}

// ---------- סיכום ----------
function range(r, off) {
  const { h } = now(), d = new Date();
  if (r === 'day') { const x = C.addDays(d, off); return { a: dkey(x), z: dkey(x), t: off ? 'יום ' + DAYS[x.getDay()] + ', ' + C.hebDate(new HD(x)) : 'היום' } }
  if (r === 'week') { const x = C.addDays(d, -d.getDay() + off * 7); return { a: dkey(x), z: dkey(C.addDays(x, 6)), t: off ? 'שבוע ' + C.hebDate(new HD(x)).replace(/ \S+$/, '') + ' – ' + C.hebDate(new HD(C.addDays(x, 6))).replace(/ \S+$/, '') : 'השבוע' } }
  if (r === 'month') { let m = new HD(1, h.getMonth(), h.getFullYear()); for (let i = 0; i < Math.abs(off); i++) m = off < 0 ? new HD(1, m.prev().getMonth(), m.prev().getFullYear()) : new HD(m.abs() + m.daysInMonth()); return { a: dkey(m.greg()), z: dkey(new HD(m.abs() + m.daysInMonth() - 1).greg()), t: mName(m) + ' ' + C.hebYear(m.getFullYear()) } }
  const y = h.getFullYear() + off; return { a: dkey(new HD(1, C.months.TISHREI, y).greg()), z: dkey(new HD(29, C.months.ELUL, y).greg()), t: 'שנת ' + C.hebYear(y), y };
}
function stats(a, z) {
  const L = all('logs').filter(l => l.d >= a && l.d <= z), by = {}; let al = 0;
  for (const l of L) { const b = l.b && get('books', l.b), k = l.b ? b?.he || l.t.split(',')[0] : l.s ? 'שניים מקרא' : l.dy ? C.DAILY.find(x => x[0] === l.dy)?.[1] || 'יומי' : l.t; const o = by[k] ??= { n: 0, m: 0, u: b ? b.unit : l.s ? 'עליות' : '' }; o.n += l.n || 0; o.m += l.m || 0; if (l.s) al += l.n || 0 }
  return { L, by: Object.entries(by).sort((x, y) => y[1].m - x[1].m || y[1].n - x[1].n), m: L.reduce((n, l) => n + (l.m || 0), 0), days: new Set(L.map(l => l.d)).size, u: L.reduce((n, l) => n + (l.s ? 0 : l.n || 0), 0), al, fin: all('books').filter(b => b.fin >= a && b.fin <= z), par: all('smt').filter(p => p.d && p.d >= a && p.d <= z) };
}
function streak() { const s = new Set(all('logs').map(l => l.d)); let n = 0, d = new Date(); if (!s.has(dkey(d))) d = C.addDays(d, -1); while (s.has(dkey(d)) || (d.getDay() === 6 && n)) { if (s.has(dkey(d))) n++; d = C.addDays(d, -1) } return n }
const dayT = n => n === 1 ? 'יום לימוד אחד' : n + ' ימי לימוד';
const PL = { דף: 'דפים', פרק: 'פרקים', סימן: 'סימנים', הלכה: 'הלכות', שער: 'שערים' };
const unitTxt = o => !o.n ? '' : o.n === 1 ? (o.u === 'עליות' ? 'עלייה אחת' : (o.u || 'פעם') + ' ' + (/^(הלכה|פעם|יחידה)$|^$/.test(o.u) ? 'אחת' : 'אחד')) : o.n + ' ' + (o.u === 'עליות' ? 'עליות' : PL[o.u] || (o.u ? 'יחידות' : 'פעמים'));
function yearLine(y) { const s = stats(dkey(new HD(1, C.months.TISHREI, y).greg()), dkey(new HD(29, C.months.ELUL, y).greg())); return s.L.length ? `${dayT(s.days)}, ${dur(s.m)}, ${s.par.length} פרשיות שמו״ת ו־${s.fin.length} ספרים שהושלמו.` : 'עדיין אין רישומים לשנה הזאת.' }
function vSum() {
  const r = range(sumR, sumOff), s = stats(r.a, r.z), mx = Math.max(1, ...s.by.map(x => x[1].m || 0)), mn = Math.max(1, ...s.by.map(x => x[1].n || 0)), useM = s.m > 0;
  let bars = '';
  if (sumR === 'year') { const v = monthsOf(r.y).map(m => { const q = stats(dkey(m.greg()), dkey(new HD(m.abs() + m.daysInMonth() - 1).greg())); return [mName(m), useM ? q.m : q.L.length] }), M = Math.max(1, ...v.map(x => x[1])); bars = `<h2>לפי חודשים</h2><div class="hb">${v.map(([n, x]) => `<div><span>${esc(n)}</span><i><u style="width:${x / M * 100}%"></u></i><b>${x ? useM ? dur(x) : x : ''}</b></div>`).join('')}</div>` }
  return `<header class="bar"><h1>מה הספקתי</h1></header><section id="rep"><div class="seg noprint">${[['day', 'יום'], ['week', 'שבוע'], ['month', 'חודש'], ['year', 'שנה']].map(([k, n]) => btn('sr', n, sumR === k ? 'on' : '', `data-r="${k}"`)).join('')}</div><div class="hd mo">${btn('sp', I('back'), 'ico noprint', 'aria-label="הקודם"')}<h2>${esc(r.t)}</h2>${sumOff < 0 ? btn('sn', I('fwd'), 'ico noprint', 'aria-label="הבא"') : '<span class="ico"></span>'}</div>
  <div class="kp"><div><b>${dur(s.m)}</b><span>זמן לימוד</span></div><div><b>${s.days}</b><span>ימי לימוד</span></div><div><b>${s.par.length}</b><span>פרשיות שמו״ת</span></div><div><b>${s.fin.length}</b><span>ספרים שהושלמו</span></div></div>
  ${s.by.length ? `<h2>לפי לימוד</h2><div class="hb">${s.by.map(([n, o]) => `<div><span>${esc(n)}</span>${useM && !o.m ? '' : `<i><u style="width:${useM ? o.m / mx * 100 : o.n / mn * 100}%"></u></i>`}<b>${[unitTxt(o), o.m ? dur(o.m) : ''].filter(Boolean).join(' · ')}</b></div>`).join('')}</div>` : '<div class="empty"><p>אין רישומים בתקופה הזאת.</p></div>'}${bars}
  ${s.fin.length ? `<h2>הושלמו</h2><p>${esc(s.fin.map(b => b.he).join(', '))}</p>` : ''}${s.par.length ? `<h2>פרשיות</h2><p>${esc(s.par.map(p => p.he).join(', '))}</p>` : ''}
  <div class="row noprint">${btn('copy', 'העתקת הסיכום', 'sec')}${HOSTED ? '' : btn('prs', 'הדפסה', 'sec')}</div></section>
  <section class="noprint"><h2>יומן הרישומים</h2><p class="mut">רצף נוכחי: ${streak() === 1 ? 'יום אחד' : streak() + ' ימים'}. שבת לא שוברת את הרצף.</p><ul class="list slim">${s.L.sort((a, b) => b.at - a.at).slice(0, 80).map(l => logRow({ ...l, note: [C.hebDate(new HD(C.kdate(l.d))).replace(/ \S+$/, ''), l.note].filter(Boolean).join(' · ') })).join('')}</ul></section>`;
}
const sumText = () => { const r = range(sumR, sumOff), s = stats(r.a, r.z); return `סיכום לימוד: ${r.t}\n${dur(s.m)}, ${dayT(s.days)}\n` + s.by.map(([n, o]) => `• ${n}: ${[unitTxt(o), o.m ? dur(o.m) : ''].filter(Boolean).join(', ')}`).join('\n') + (s.par.length ? `\nשמו״ת: ${s.par.map(p => p.he).join(', ')}` : '') + (s.fin.length ? `\nהושלמו: ${s.fin.map(b => b.he).join(', ')}` : '') };

// ---------- חלונות ----------
const opt = (v, l, s) => `<option value="${esc(v)}"${String(v) === String(s) ? ' selected' : ''}>${esc(l)}</option>`;
const SH = {
  news: () => `<h2>${sheet.up ? 'יש גרסה חדשה' : 'מה חדש'}</h2><ul class="ol">${sheet.l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row">${sheet.up ? btn('newsgo', 'לרענן עכשיו', 'pri') + btn('shut', 'אחר כך', 'sec') : btn('shut', 'הבנתי', 'pri')}</div>`,
  pdf: shPdf, bk: shBk, bkopt: shBkOpt, add: () => `<h2>הוספת ספר</h2><form data-f="find"><label for="bq">שם הספר</label><div class="in"><input id="bq" value="${esc(sheet.q || '')}" placeholder="למשל: מסילת ישרים" autocomplete="off">${btn('dict', I('mic'), 'ico', 'aria-label="הכתבת שם הספר"')}<button class="pri">חיפוש</button></div></form>${sheet.busy ? '<p class="load">מחפש…</p>' : ''}${sheet.res ? `<ul class="list">${sheet.res.map(o => `<li><div><b>${esc(o.he)}</b></div>${btn('pick', 'הוספה', 'sec', `data-k="${esc(o.key)}" data-h="${esc(o.he)}"`)}</li>`).join('') || '<li class="mut">לא נמצא ספר בשם הזה.</li>'}</ul>${sheet.off ? `<p class="mut">${HOSTED ? 'כאן החיפוש ברשימה המובנית. באפליקציה המלאה מחפשים בכל ספריא.' : 'אין כרגע חיבור לספריא, מוצגת הרשימה המובנית.'}</p>` : ''}` : ''}${HOSTED ? '' : `<div class="row">${btn('pdfadd', 'העלאת קובץ PDF', 'sec')}</div>`}<details><summary>הוספה ידנית</summary><form data-f="manual"><label for="mn">שם</label><input id="mn" required value="${esc(sheet.q || '')}"><label for="mu">יחידה</label><select id="mu">${['דף', 'פרק', 'סימן', 'הלכה', 'שער', 'שיעור', 'עמוד'].map(x => opt(x, x)).join('')}</select><label for="mc">כמה יש</label><input id="mc" type="number" min="1" max="3000" required value="30"><button class="pri">הוספה</button></form></details>`,
  quick: () => { const l = sheet.log || {}; return `<h2>${sheet.log ? 'עריכת רישום' : 'רישום לימוד'}</h2><form data-f="quick">${sheet.log ? `<label for="qt">מה למדתי</label><input id="qt" value="${esc(l.t)}">` : `<label for="qb">ספר</label><select id="qb"><option value="">לימוד אחר</option>${all('books').map(b => opt(b.id, b.he, sheet.b)).join('')}</select><div id="qo"><label for="qt">מה למדתי</label><input id="qt" value="${esc(sheet.t || '')}"></div><div id="qr" class="two"><div><label for="qf">מ־</label><select id="qf"></select></div><div><label for="qe">עד</label><select id="qe"></select></div></div>`}<label for="qm">דקות</label><input id="qm" type="number" min="0" max="1440" inputmode="numeric" value="${sheet.m ?? l.m ?? ''}"><div class="chips">${[15, 30, 45, 60, 90].map(m => btn('qmin', m, 'chip', `data-m="${m}"`)).join('')}</div><label for="qd">תאריך</label><input id="qd" type="date" value="${(l.d || today()).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')}"><label for="qn">הערה</label><input id="qn" value="${esc(l.note || '')}"><div class="row"><button class="pri">שמירה</button>${sheet.log ? btn('logdel', 'מחיקה', 'lnk', `data-id="${l.id}"`) : ''}</div></form>` },
  sed: () => `<h2>הסדרים הקבועים</h2><p class="mut">הסדרים מופיעים במסך היום, ונכנסים ליומן יחד עם התזכורות.</p><ul class="list">${(sets().sed || []).map(x => `<li><div><b>${esc(x.t)}</b><small>${esc(x.f)}–${esc(x.e)} · ${x.days.map(d => DL[d]).join(' ')}</small></div>${btn('seddel', I('x'), 'ico', `data-id="${x.id}" aria-label="מחיקה"`)}</li>`).join('')}</ul><form data-f="sed"><label for="st">שם הסדר</label><input id="st" required value="סדר ${(sets().sed || []).length ? 'ערב' : 'בוקר'}"><div class="two"><div><label for="sf">משעה</label><input id="sf" type="time" value="${(sets().sed || []).length ? '20:00' : '09:00'}" required></div><div><label for="se">עד</label><input id="se" type="time" value="${(sets().sed || []).length ? '21:30' : '13:00'}" required></div></div><fieldset><legend>ימים</legend>${DL.map((d, i) => `<label class="cb"><input type="checkbox" id="sd${i}" ${i < 5 ? 'checked' : ''}>${d}</label>`).join('')}</fieldset><button class="pri">הוספת סדר</button></form>`,
  follow: () => `<h2>מסלולי לימוד יומי</h2>${C.DAILY.map(([id, n]) => `<label class="cb wide"><input type="checkbox" id="fl_${id}" data-fl="${id}" ${sets().follow.includes(id) ? 'checked' : ''}>${n}</label>`).join('')}`,
  rem: () => { const s = sets(); return `<h2>חיבור ליומן ותזכורות</h2><p>הקובץ כולל את הסדרים הקבועים, את החברותות, תזכורת שמו״ת בכל יום חמישי, תזכורת השלמה בסוף כל חודש עברי, ותזכורת אחרונה לפני שמחת תורה. אין תזכורות בשבת ובחג.</p><label class="cb wide"><input type="checkbox" id="rw" data-sw="remW" ${s.remW ? 'checked' : ''}>תזכורת שבועית</label><label class="cb wide"><input type="checkbox" id="rm" data-sw="remM" ${s.remM ? 'checked' : ''}>תזכורת חודשית להשלמה</label><label for="rt">שעת התזכורת</label><input id="rt" type="time" data-st="remT" value="${s.remT}"><div class="row">${btn('ics', 'הורדת קובץ היומן', 'pri')}${HOSTED ? '' : btn('gcal', 'מינוי ביומן גוגל', 'sec')}</div><p class="mut">הקובץ (ICS) נפתח ביומן גוגל ובכל יומן שיודע לייבא קובץ כזה. המינוי ביומן גוגל כולל את תזכורות שמו״ת בלבד, בשעה 20:30, ומתעדכן לבד.</p>` },
  mark: () => `<h2>סימנייה</h2><p>${esc(sheet.n)}</p><form data-f="mark"><fieldset><legend>סוג</legend>${MC.map(([c, n], i) => `<label class="cb"><input type="radio" name="mkc" id="mk${i}" value="${c}" ${(sheet.c ? sheet.c === c : !i) ? 'checked' : ''}><i class="dot" style="background:${c}"></i>${n}</label>`).join('')}</fieldset><label for="mt">הערה</label><input id="mt" value="${esc(sheet.o || '')}"><button class="pri">שמירת סימנייה</button>${sheet.id ? btn('bmkx', 'הסרה', 'lnk') : ''}</form>`,
  range: () => { const b = get('books', sheet.b); return `<h2>${esc(b.he)}</h2>` + SH.quick().replace(/<h2>.*?<\/h2>/, '') },
  day: () => { const h = new HD(sheet.abs), s = sets(), k = dkey(h.greg()), ls = all('logs').filter(l => l.d === k); return `<h2>${esc(C.hebDate(h))}</h2><p>יום ${DAYS[h.getDay()]}, ${h.greg().toLocaleDateString('he-IL')}</p>${C.events(s, h, h).map(e => `<p><b>${esc(e.t)}</b></p>`).join('')}<ul class="list slim">${C.DAILY.filter(x => s.follow.includes(x[0])).map(([id, n]) => { const o = C.daily(id, h); return o ? `<li><div><b>${esc(o.t)}</b><small>${n}</small></div></li>` : '' }).join('')}${ls.map(logRow).join('')}</ul><dl class="zm">${C.zmanim(s, h.greg()).map(x => `<div><dt>${esc(x.n)}</dt><dd>${hhmm(x.t)}</dd></div>`).join('')}</dl>` },
  home: shHome, mef: shMef, theme: shTheme, min: shMin, sleep: shSleep, ai: shAi, call: shCall,
  nus: () => `<h2>קריאת שמע על המיטה</h2><p>באיזה נוסח?</p><div class="row">${Object.entries(SHMA).map(([k, v]) => btn('nus', v[1], 'sec', `data-k="${k}"`)).join('')}</div>`,
  tik: () => `<h2>תיקון חצות</h2><p>חצות הלילה: <b>${hhmm(midnight(dayOf()))}</b></p><div class="row">${TIK.map(x => btn('sid', x[1], 'sec', `data-r="${esc(x[0])}" data-n="${x[1]}"`)).join('')}</div><p class="mut">הנוסח בספריא הוא של עדות המזרח. יש ימים שבהם לא אומרים תיקון רחל, וכל אחד ינהג לפי מנהגו.</p>`, rdaf: () => `<div class="hd shd"><h2>לימוד יומי</h2>${btn('follow', 'בחירת מסלולים', 'lnk')}</div>${dailyHtml()}`, rsed: () => `<h2>סדרים להיום</h2>${sedHtml()}`,
  fb: () => `<h2>הצעות והערות</h2>${sheet.ok ? `<p>תודה, ההודעה נשלחה.</p><div class="row">${btn('shut', 'סיום', 'pri')}</div>` : `<p>רעיון, תקלה או בקשה? ההודעה מגיעה רק למפתח האפליקציה.</p><form data-f="fb"><label for="fbt">ההודעה</label><textarea id="fbt" rows="6" maxlength="${CN.FBM}" required></textarea><label for="fbn">שם וטלפון או מייל, אם רוצים תשובה (לא חובה)</label><input id="fbn" maxlength="80" value="${esc(CN.name())}"><p class="mut">עם ההודעה נשלחים סוג המכשיר וגרסת האפליקציה. נתוני הלימוד לא נשלחים.</p><button class="pri">שליחה</button></form>`}`,
  siteout: () => `<h2>האתר לא נפתח?</h2><p>חלק מהאתרים חוסמים הצגה בתוך אפליקציה אחרת. אותם אפשר לפתוח בחלון דפדפן מעל האפליקציה. כפתור "חזור" או סגירת החלון מחזירים לכאן.</p><div class="row">${btn('sitego', 'לפתוח תמיד בחלון', 'pri', `data-u="${esc(sheet.u)}"`)}${btn('shut', 'להישאר כאן', 'sec')}</div>`,
  settings: () => { const s = sets(); if (gCan()) GS.ready().catch(() => { }); return `<h2>הגדרות</h2><div class="row">${btn('frnd', 'שיתוף האפליקציה לחבר', 'pri')}</div><ul class="list nav">${setRow('style', 'סגנון מסך הבית', s.home === 'ring' ? 'עיגולים' : 'רשימה')}${setRow('theme', 'עיצוב וצבעים', (T.COL[s.th?.c] || T.COL[T.DEF]).n)}${setRow('min', 'המניינים שלי', mins().map(x => x.t + ' ' + x.f).join(', ') || 'זמני התפילות ותזכורות')}${setRow('sleep', 'שינה וסיכום היום', s.sleep ? 'סיכום ב־' + shift(s.sleep.by?.[new Date().getDay()] || s.sleep.d, -10) + (s.tik ? ', תיקון חצות ב־' + s.tik : '') : 'סיכום יום, קריאת שמע ותיקון חצות')}${HOSTED ? '' : setRow('ai', 'עוזר אישי', AI.key() ? 'מחובר' : 'חינמי, עם זיכרון')}${setRow('follow', 'לימוד יומי', C.DAILY.filter(x => s.follow.includes(x[0])).map(x => x[1]).join(', ') || 'לא נבחרו מסלולים')}${setRow('rem', 'חיבור ליומן ותזכורות', 'סדרים, חברותות ושמו״ת')}</ul><h3>שניים מקרא ואחד תרגום</h3>${smtLay()}<label for="ct">מקום לזמני היום</label><select id="ct">${C.CITIES.map(c => opt(c[0], c[0], s.city)).join('')}${C.CITIES.some(c => c[0] === s.city) ? '' : opt(s.city, s.city, s.city)}</select>${HOSTED ? '' : btn('geo', 'לפי המיקום שלי', 'lnk')}<label for="cm">הדלקת נרות, דקות לפני השקיעה</label><input id="cm" type="number" min="15" max="60" data-sn="candle" value="${s.candle}"><label class="cb wide"><input type="checkbox" id="md" data-sw="modern" ${s.modern ? 'checked' : ''}>להציג ימים לאומיים בלוח</label>
  ${gCan() ? `<h3>שמירה בחשבון Google</h3><p id="sst">${esc(syncSt())}</p>${GS.on() ? `${GS.mail() ? `<p class="mut">מחובר: <span dir="ltr">${esc(GS.mail())}</span></p>` : ''}<div class="row">${btn('glogin', 'שמירה עכשיו', 'pri')}${GS.sheetUrl() ? `<a class="btn sec" target="_blank" rel="noopener" href="${esc(GS.sheetUrl())}">הגיליון שלי</a>` : ''}${btn('gout', 'ניתוק', 'lnk')}</div><p class="mut">החיבור ל־Google נשאר פתוח כשעה. אחר כך הלימוד נשמר בטלפון, ובנגיעה ב"שמירה עכשיו" הוא עובר לגיליון.</p>` : `<p class="mut">לא חובה, האפליקציה עובדת גם בלי חשבון. הכניסה מועילה אם תחליף מכשיר, תמחק את הדפדפן או תרצה להמשיך ממכשיר נוסף. הגיליון נוצר ב־Drive שלך, ולאפליקציה יש גישה רק אליו.</p>${btn('glogin', 'כניסה עם Google', 'pri')}`}<p><a href="privacy.html" target="_blank" rel="noopener">פרטיות</a></p><details class="hal"><summary>חיבור לגיליון עם קוד</summary>` : ''}<h3>סנכרון לגיליון</h3>${HOSTED ? '<p class="mut">כאן הנתונים נשמרים בחשבון Claude שלך. הסנכרון לגיליון עובד באפליקציה המלאה.</p>' : `<p${gCan() ? '' : ' id="sst"'}>${esc(isOn() ? syncSt() : 'לא מחובר לגיליון עם קוד.')}</p>${isOn() ? btn('syncnow', 'סנכרון עכשיו', 'sec') : '<p class="mut">לחיבור: פותחים את הגיליון "מעקב סדרי לימוד", ובלשונית "סיכום" נוגעים בקישור החיבור.</p>'}<details class="hal"><summary>חיבור ידני</summary><form data-f="sync"><label for="su">כתובת הסנכרון</label><input id="su" dir="ltr" inputmode="url" value="${esc(cfg().url || '')}" placeholder="https://script.google.com/macros/s/…/exec"><label for="sk">קוד החיבור</label><input id="sk" dir="ltr" autocomplete="off" value="${esc(cfg().key || '')}"><button class="pri">חיבור וסנכרון</button></form></details>`}${gCan() ? '</details>' : ''}
  ${CN.can() ? `<details><summary>שם וספירת שימוש</summary><form data-f="cnt"><label class="cb wide"><input type="checkbox" id="cno" ${CN.on() ? 'checked' : ''}>לשלוח ספירת שימוש</label>${cnForm()}<button class="pri">שמירה</button></form></details>` : ''}<h3>גיבוי</h3><div class="row">${btn('bkc', 'העתקת גיבוי', 'sec')}${btn('bks', 'הורדת גיבוי', 'sec')}</div><details><summary>שחזור מגיבוי</summary><form data-f="restore"><label for="bt">הדבקת הגיבוי</label><textarea id="bt" rows="4" dir="ltr"></textarea><label for="bf">או בחירת קובץ</label><input id="bf" type="file" accept=".json,application/json"><button class="pri">שחזור</button></form></details>${CN.can() ? `<p>${btn('fb', 'הצעות והערות', 'lnk')}</p>` : ''}<p class="src">טקסטים: ספריא. לוח וזמנים: Hebcal. הקוד פתוח ברישיון GPL.</p>` },
  par: () => { const p = pById(sheet.p), full = smtOf(p).length === 7; return `<h2>פרשת ${esc(p.he)}</h2><p class="mut">נגיעה בשם השורה מסמנת אותה לכל הפרשה.</p>${alTiles(p)}<div class="row">${locked(p) ? '' : btn('smtread', 'פתיחת הטקסט', 'pri', `data-p="${p.id}"`)}${btn('smtall', full ? 'הסרת כל הסימון' : 'הכול הושלם', 'sec', `data-p="${p.id}"`)}</div>` },
  bulk: () => { const cur = C.currentParsha(pday()), c = C.cycle(C.cycleYear(pday())).filter(p => p.abs <= cur.abs); return `<h2>עדכון כמה פרשיות יחד</h2><form data-f="bulk"><div class="two"><div><label for="bf0">מפרשת</label><select id="bf0">${c.map(p => opt(p.id, p.he, c[0].id)).join('')}</select></div><div><label for="bt0">עד פרשת</label><select id="bt0">${c.map(p => opt(p.id, p.he, cur.id)).join('')}</select></div></div><fieldset><legend>מה כבר קראת בכולן</legend>${KS.map((n, k) => `<label class="cb wide"><input type="checkbox" id="bq${k}" ${sheet.q[k] ? 'checked' : ''}>${n}</label>`).join('')}</fieldset><p class="mut">זה מחליף את הסימון הקיים בפרשיות האלה. מה שלא מסומן כאן יופיע להשלמה.</p><button class="pri">עדכון</button></form>` },
  confirm: () => `<h2>${esc(sheet.t)}</h2><p>${esc(sheet.d || '')}</p><div class="row">${btn('yes', sheet.y || 'אישור', 'pri')}${btn('shut', 'ביטול', 'sec')}</div>`,
  chat: () => `<div class="hd shd"><h2>${AI.key() ? 'עוזר אישי' : 'קול או כתיבה'}</h2>${HOSTED ? '' : btn('ai', AI.key() ? 'זיכרון והגדרות' : 'חיבור עוזר אישי', 'lnk')}</div><div class="chat" id="chat">${chat.length ? chat.map((m, i) => `<div class="${m.me ? 'me' : 'bot'}">${esc(m.t)}${m.o ? `<div class="chips">${m.o.map((o, j) => btn('chatopt', esc(o.l), 'chip' + (o.k ? ' q' : ''), `data-m="${i}" data-j="${j}"`)).join('')}</div>` : ''}</div>`).join('') : `<div class="bot">אפשר לומר או לכתוב, למשל:<div class="chips">${['תוסיף ספר מסילת ישרים', 'סיימתי עלייה ראשונה', 'למדתי ברכות דף ה עד ז חצי שעה', 'מה הדף היומי', 'כמה למדתי השבוע', 'תקבע חברותא עם משה מחר בשמונה בערב', 'תדחה את החברותא בחצי שעה'].map(t => btn('say', t, 'chip', `data-s="${esc(t)}"`)).join('')}</div></div>`}</div><p class="live" id="live" aria-live="polite"></p><form data-f="chat" class="in"><input id="ci" placeholder="לכתוב כאן" autocomplete="off" aria-label="הודעה">${SR ? btn('mic', I('mic'), 'mic' + (rec ? ' rec' : ''), `aria-label="${rec ? 'עצירת הקלטה' : 'דיבור'}"`) : ''}<button class="pri">שליחה</button></form>${SR ? '' : '<p class="mut">הדפדפן הזה לא תומך בהקלטה. אפשר להשתמש במיקרופון של המקלדת.</p>'}`,
};
function open(k, o = {}) { sheet = { k, ...o }; drawSheet() }
function drawSheet() {
  navLater(); applyTheme();
  const e = $('#sheet'); if (!sheet) { e.className = ''; e.innerHTML = ''; document.body.classList.remove('lock'); return }
  e.innerHTML = `<div class="sh" role="dialog" aria-modal="true">${btn('shut', I('x'), 'ico shut', 'aria-label="סגירה"')}${SH[sheet.k]()}</div>`; e.className = 'on'; document.body.classList.add('lock');
  if (sheet.k === 'quick' || sheet.k === 'range') fillRange(); if (sheet.k === 'chat') { const c = $('#chat'); c.scrollTop = c.scrollHeight } if (sheet.k === 'bk') bkThumbs();
}
function fillRange() { const q = $('#qb'); if (!q) return; const b = get('books', q.value); $('#qo').hidden = !!b; $('#qr').hidden = !b; if (b) { const o = [...Array(C.total(b))].map((_, i) => { const u = C.unit(b, i); return opt(i, u.name, sheet.from ?? b.pos ?? 0) }).join(''); $('#qf').innerHTML = '<option value="">בלי יחידה</option>' + o; $('#qe').innerHTML = o; if (sheet.to != null) $('#qe').value = sheet.to } }

// ---------- דיבור ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(cb) {
  if (!SR) return toast('הדפדפן לא תומך בהקלטה');
  if (rec) { rec.stop(); return }
  let fin = '', bad = ''; rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = true; rec.maxAlternatives = 1;
  rec.onresult = e => { const t = [...e.results].map(r => r[0].transcript).join(' '); fin = t; const l = $('#live'); if (l) l.textContent = t };
  rec.onerror = e => bad = e.error; rec.onend = () => { rec = null; $('.mic')?.classList.remove('rec'); const l = $('#live'); if (l) l.textContent = bad === 'not-allowed' ? 'אין הרשאה למיקרופון. אפשר לאשר בהגדרות האתר בדפדפן, או לכתוב.' : bad === 'network' ? 'התמלול דורש חיבור לאינטרנט.' : !fin ? 'לא נשמע דיבור. אפשר לנסות שוב.' : ''; if (fin) cb(fin.trim()) };
  try { rec.start(); $('.mic')?.classList.add('rec'); const l = $('#live'); if (l) l.textContent = 'מקשיב…' } catch { rec = null }
}
const bot = (t, o) => { chat.push({ t, o: o?.length ? o : null, at: Date.now() }); chSave(); if (sheet?.k === 'chat') drawSheet() };
const undoO = () => { const u = undo; return { l: 'ביטול', f: () => { u(); bot('בוטל.') } }; };
function idxOf(b, n) { let i = 0; for (const s of b.secs) { const a = s.s || 1; if (!s.one && n >= a && n < a + s.n) return i + n - a; i += s.n } return -1 }
function addMark(b, i) { const u = C.unit(b, i); put('marks', { id: C.uid(), t: b.he + ', ' + u.name, r: u.ref, b: b.id, i, c: MC[0][0], at: Date.now() }) }
async function say(t, sys) {
  if (!sys) { chat.push({ me: 1, t, at: Date.now() }); chSave(); aiN++ } drawSheet(); live('רגע…'); if (await meetSay(t, sys)) return; const smart = AI.key() && !sys && !HOSTED;
  if (!sys && !HOSTED) { // בקשה לפתוח מקור: נפתח מיד, גם בלי עוזר
    const s0 = C.norm(t), vb = /(^| )(ת?ביאי?|הבא|ת?פתחי?|תראי?|הראה|ת?שלחי?|ת?ציגי?|תני?|תעלה|אני רוצה (ללמוד|לראות)|בוא נלמד)( |$)/.test(s0), qs = /(^| )(ת?סבירי?|הסבר|הסברה|מה|למה|סכם|תסכם|תקציר|איך|מי|כמה|האם|היכן|איפה|מדוע|השווה|תשווה)( |$)/.test(s0), rg = /למדתי|סיימתי|גמרתי|עברתי|למדנו|סיימנו|סימני|(^| )(תוסיף|הוסף|תרשום|תקבע)/.test(s0);
    if (!qs && !rg) { const ow = all('books').filter(b => b.pdf && (' ' + s0 + ' ').match(new RegExp(' [ובלמ]?' + C.norm(b.he).replace(/[^א-ת\w ]/g, '.') + ' '))).sort((x, y) => y.he.length - x.he.length)[0]; if (ow && vb) { const tk = s0.slice(s0.indexOf(C.norm(ow.he)) + C.norm(ow.he).length).trim().replace(/^ב?(עמוד|דף) /, '').split(' '), n = C.numAt(tk, 0), i = n && /(עמוד|דף)/.test(s0) ? idxOf(ow, n[0]) : ow.pos || 0; if (i < 0) return bot(`אין עמוד ${gem(n[0])} ב${ow.he}.`); bot('פתחתי את ' + pdfName(ow, i) + '.'); sheet = null; drawSheet(); scrollTo(0, 0); return openUnit(ow, i) } const q = C.locate(t); if (q?.bad && vb) return bot(q.bad); if (q?.ref && (vb || q.unit || s0.split(' ').length <= 5)) { const w = C.withOf(t); bot(`פתחתי את ${q.n}${w.length ? ', עם ' + w.map(k => ({ stz: 'ביאור', rashi: 'רש״י', tos: 'תוספות' })[k]).join(' ו') : ''}.`, [{ l: 'לפתוח שוב', f: () => openSrc({ ref: q.ref, title: q.n, with: w }) }]); return openSrc({ ref: q.ref, title: q.n, with: w }) }
      if (!q && vb && /(פרק|סימן|דף|הלכה|פסוק|סעיף|מזמור)/.test(s0)) { const q2 = t.replace(/(^|\s)(ת?ביאי?|הבא|ת?פתחי?|תראי?|הראה|ת?שלחי?|ת?ציגי?|תני?|לי|את|בבקשה|אני רוצה (ללמוד|לראות))(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(), f = await C.refOf(q2); if (f) { bot(`פתחתי את ${q2}.`); return openSrc({ ref: f, title: q2, with: C.withOf(t) }) } if (smart) return askAi() } }
  } if (/חברות/.test(t) && (sys || !AI.key() || /^(מתי|איפה|עם מי)/.test(t))) { const l = chavs(), c = l.filter(c => c.people.some(p => t.includes(p.n.split(' ')[0]))), r = c.length ? c : l; return r.length ? bot(r.slice(0, 5).map(c => cName(c) + ': ' + whenTxt(c) + '. ' + c.topics.map(x => x.he + ', ' + topicAt(x).txt).join('; ')).join(' | '), r.slice(0, 5).map(c => ({ l: cName(c), f: () => AC.chav({ id: c.id }) }))) : bot('עוד אין חברותות.', [{ l: 'חברותא חדשה', f: () => AC.cnew() }]) }
  const p = C.parse(t, all('books')), { h } = now(), cur = C.currentParsha(pday());
  if (smart && (p.k === 'search' || /^(zman|sum|daf)$/.test(p.k) && t.split(/\s+/).length > 5 || /^(learn|smt|nobook|mark)$/.test(p.k) && /\?|^(מה|למה|איך|האם|מתי|תסביר|הסבר|כמה|איפה|סכם|תסכם) /.test(t))) return askAi();
  if (p.k === 'add' || p.k === 'search' || p.k === 'nobook') {
    const own = all('books').find(b => C.norm(b.he) === C.norm(p.q)); if (own && p.k !== 'nobook') return bot(own.he + ' כבר במדף.', [{ l: 'פתיחה', f: () => go({ k: 'book', id: own.id }) }]);
    if (!p.q || (p.k === 'search' && p.q.split(' ').length > 5)) return bot('לא הבנתי. אפשר לומר "תוסיף ספר…", "למדתי…", או "סיימתי עלייה…".');
    const alt = p.k === 'nobook' && /^ב./.test(p.q) ? p.q.slice(1) : '', r1 = (await C.findBooks(p.q)).list, r2 = alt ? (await C.findBooks(alt)).list : [];
    const eq = o => [p.q, alt].filter(Boolean).some(q => C.norm(o.he) === C.norm(q)), list = r2.some(eq) && !r1.some(eq) ? r2 : r1.length ? r1 : r2; if (!list.length) return bot(`לא מצאתי ספר בשם "${p.q}".`, [{ l: 'הוספה ידנית', f: () => open('add', { q: p.q }) }]);
    const add = async o => {
      try {
        const b = await C.makeBook(o.key, o.he), op = { l: 'פתיחה', f: () => go({ k: 'book', id: b.id }) }, no = { l: 'לא הספר הזה', f: () => { all('logs').filter(l => l.b === b.id).forEach(l => del('logs', l.id)); del('books', b.id); bot('הוסר. איזה מהם?', opts(list.filter(x => x.key !== o.key))) } };
        if (p.k !== 'nobook') return bot(`${b.he} במדף: ${C.total(b)} יחידות.`, [op, no]);
        const i = p.from ? idxOf(b, p.from) : -1, j = p.to ? idxOf(b, p.to) : i;
        if (p.mark) { addMark(b, Math.max(0, i)); return bot(`הוספתי את ${b.he} ושמרתי סימנייה: ${C.unit(b, Math.max(0, i)).name}.`, [op, no]) }
        const l = i >= 0 ? markUnits(b, seq(i, j < 0 ? i : j), p.mins) : p.mins ? markUnits(b, [], p.mins) : null;
        bot(l ? `הוספתי את ${b.he} ורשמתי: ${l.t}${p.mins ? ', ' + dur(p.mins) : ''}.` : `הוספתי את ${b.he}.`, [op, no]);
      } catch (e) { bot(e.message) }
    }, opts = l => l.slice(0, 5).map(o => ({ l: o.he, f: () => add(o) }));
    const ex = list.find(eq); if (ex) return add(ex);
    return bot(p.k === 'nobook' ? 'הספר עוד לא במדף. איזה להוסיף?' : 'איזה מהם להוסיף?', opts(list));
  }
  if (p.k === 'learn') {
    const i = p.from ? idxOf(p.b, p.from) : -1, j = p.to ? idxOf(p.b, p.to) : i;
    if (p.from && i < 0) return bot(`אין ${p.b.unit} ${gem(p.from)} ב${p.b.he}. אפשר לנסות שוב.`);
    if (i < 0 && !p.mins) return bot(`מה למדת ב${p.b.he}?`, [{ l: C.unit(p.b, p.b.pos || 0).name, f: () => { const l = markUnits(p.b, [p.b.pos || 0]); bot('נרשם: ' + l.t, [undoO()]) } }, { l: 'בחירת טווח', f: () => open('range', { b: p.b.id }) }]);
    if (j < 0 && i >= 0) return bot(`אין ${p.b.unit} ${gem(p.to)} ב${p.b.he}. אפשר לנסות שוב.`);
    const l = markUnits(p.b, i < 0 ? [] : seq(i, j), p.mins); return bot('נרשם: ' + l.t + (p.mins ? ', ' + dur(p.mins) : ''), [undoO()]);
  }
  if (p.k === 'smt') {
    const ks = p.ks || [0, 1, 2], w = p.ks ? KS[ks[0]] + ', ' : '', rec1 = a => { setParts(cur, a, ks); if (p.mins) { const l = all('logs').find(l => l.s === cur.id && l.d === today()); if (l) put('logs', { ...l, m: (l.m || 0) + p.mins }); else log({ s: cur.id, t: logTxt(cur, [[], [], []]), q: [[], [], []], al: [], m: p.mins }) } const f = leftTxt(cur); bot(a.length < 7 ? `נרשם: ${w}עלייה ${gem(a[0])} בפרשת ${cur.he}.` : f ? `נרשם: ${w}כל פרשת ${cur.he}. נשאר: ${f}.` : `יישר כוח! פרשת ${cur.he} הושלמה.`, [undoO()]) };
    return p.a.length ? rec1(p.a) : bot(p.ks ? `${KS[ks[0]]} של איזו עלייה?` : 'איזו עלייה?', [...N7.map(i => ({ l: gem(i), f: () => rec1([i]) })), { l: 'כל הפרשה', f: () => rec1(N7) }]);
  }
  if (p.k === 'mark') { const i = p.from ? idxOf(p.b, p.from) : p.b.pos || 0; if (i < 0) return bot('לא מצאתי את המקום הזה בספר.'); addMark(p.b, i); const u = C.unit(p.b, i); return bot('סימנייה נשמרה: ' + p.b.he + ', ' + u.name) }
  if (p.k === 'daf') { const o = C.daily('dafyomi', h); return bot('הדף היומי: ' + o.t, [{ l: 'פתיחה', f: () => { sheet = null; drawSheet(); openText({ ref: o.ref, n: 'הדף היומי: ' + o.t }) } }]) }
  if (p.k === 'zman') { const z = C.zmanim(sets(), new Date()), k = [['שקיעה', 'שקיעה'], ['זריחה', 'הנץ'], ['הנץ', 'הנץ'], ['צאת', 'צאת'], ['חצות הלילה|חצות לילה', 'חצות הלילה'], ['תם', 'רבנו תם'], ['עלות', 'עלות'], ['טלית|תפילין', 'משיכיר'], ['חצות', 'חצות'], ['קטנה', 'מנחה קטנה'], ['מנחה', 'מנחה גדולה'], ['פלג', 'פלג'], ['שמע|קש', 'סוף זמן ק״ש (מג״א)'], ['תפילה', 'סוף זמן תפילה']].find(x => new RegExp(x[0]).test(p.q)), o = z.find(x => k && x.n.startsWith(k[1])) || nextZ(z) || z.find(x => x.n.startsWith('צאת')); return bot(`${o.n}: ${hhmm(o.t)} (${sets().city})`) }
  if (p.k === 'sum') { const r = range(p.r, 0), s = stats(r.a, r.z); return bot(s.L.length ? `${r.t}: ${dur(s.m)}, ${dayT(s.days)}. ${s.by.map(([n, o]) => n + ' ' + (unitTxt(o) || dur(o.m))).join(', ')}.` : `${r.t}: עוד אין רישומים.`) }
}
const seq = (a, b) => { if (b < a) [a, b] = [b, a]; return [...Array(b - a + 1)].map((_, i) => a + i) };
const go = v => { sheet = null; drawSheet(); view = v; render() };

// ---------- נתונים לווידג׳ט ----------
// תקציר קצר לווידג׳ט, שנשמר בשורה ריקה (מחוקה) בראש הגיליון, כדי שהקריאה תישאר קטנה. בלי שמות של שותפים
const LS = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } };
async function weather() {
  const s = sets(), o = LS('sl-wx'), la = +s.lat.toFixed(2), lo = +s.lon.toFixed(2); if (HOSTED || o && o.la === la && o.lo === lo && Date.now() - o.at < 108e5) return;
  try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=temperature_2m,weather_code&forecast_days=8&timeformat=unixtime&timezone=UTC`); if (!r.ok) return; const h = (await r.json()).hourly, ix = h.time.map((_, i) => i).filter(i => i % 3 === 0 && h.temperature_2m[i] != null && h.weather_code[i] != null); localStorage.setItem('sl-wx', JSON.stringify({ at: Date.now(), la, lo, w: [h.time[ix[0]], ix.map(i => h.weather_code[i]).join(' '), ix.map(i => Math.round(h.temperature_2m[i])).join(' ')] })) } catch { }
}
function wdgData() {
  const { h } = now(), p = C.currentParsha(pday()), q = partsOf(p), k = q.findIndex(x => x.length < 7), s = sets(), z = LS('sl-wx');
  return { la: s.lat, lo: s.lon, ct: s.city, sm: [p.abs - 719163, k < 0 ? '' : KS[k], k < 0 ? '' : gem(N7.find(i => !q[k].includes(i)))], bk: all('books').filter(b => !b.fin).sort((a, b) => (b.u || 0) - (a.u || 0)).slice(0, 4).map(b => [b.he, C.unit(b, b.pos || 0)?.name || '']),
    ev: [...mins().map(x => [x.days.join(''), x.f, x.t]), ...(s.sed || []).map(x => [x.days.join(''), x.f, x.t]), ...chavs().flatMap(c => occs(c).slice(0, 3).map(x => ['@' + x.s / 1000, '', 'חברותא' + (c.topics[0] ? ', ' + c.topics[0].he : '')]))].slice(0, 16), bed: s.sleep ? DL.map((_, d) => d === 5 ? '' : s.sleep.by?.[d] || s.sleep.d) : [], tk: s.tik || '', wx: z?.w || null };
}
function wdgPut() { const b = LS('sl-slot'); if (!b) return; const w = wdgData(), j = JSON.stringify(w); if (localStorage.getItem('sl-wdg') === b.id + j) return; localStorage.setItem('sl-wdg', b.id + j); put(b.t, { id: b.id, del: 1, wdg: w }) }
function wdgSlot(rows) { if (LS('sl-slot')) return; const x = rows.slice(0, 4).find(r => { try { return JSON.parse(r.j).del } catch { return 0 } }); localStorage.setItem('sl-slot', JSON.stringify(x ? { t: x.t, id: x.id } : { t: 'logs', id: 'zwidget' })); wdgPut() }

// ---------- סנכרון ----------
let syncMsg = '', busy = 0, sErr = 0;
const lastSync = () => +localStorage.getItem('sl-synced') || 0, isOn = () => !!(cfg().url && cfg().key), gUse = () => !HOSTED && !isOn() && GS.on(), gCan = () => !HOSTED && !isOn() && !!GS.client(), waitN = () => C.rows().filter(r => r.u > lastSync()).length;
const whenS = t => { const d = new Date(t); return (dkey(d) === today() ? 'היום' : 'ב־' + d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })) + ' בשעה ' + hhmm(d) };
const syncSt = () => gUse() ? syncMsg || (lastSync() ? 'נשמר ב־Drive ' + whenS(lastSync()) : 'עוד לא נשמר ב־Drive') + (waitN() ? '. יש שינויים שמחכים לשמירה' : '') : !isOn() ? 'הנתונים שמורים רק במכשיר הזה.' : syncMsg || (lastSync() ? 'מחובר. סונכרן לאחרונה ' + whenS(lastSync()) : 'מחובר. עוד לא היה סנכרון.');
const later = () => +localStorage.getItem('sl-glater') > Date.now();
// הצעה עדינה, לא חובה: האפליקציה עובדת במלואה גם בלי חשבון
const gOffer = () => later() ? '' : (GS.ready().catch(() => { }), 0) || `<section class="bgd"><p><b>לשמור את הלימוד שלך גם מחוץ לטלפון?</b></p><p class="mut">בכניסה עם Google נוצר גיליון ב־Drive שלך. אם תחליף מכשיר או תמחק את הדפדפן, הכול יחזור, ואפשר להמשיך גם ממכשיר נוסף. אפשר להמשיך גם בלי זה.</p><div class="row">${btn('glogin', 'כניסה עם Google', 'pri')}${btn('glater', 'לא עכשיו', 'lnk')}</div></section>`;
function syncLine() { if (gUse()) return `<section class="bgd syn"><p class="${GS.live() && !sErr && !waitN() ? 'dn' : 'mut'}"><span>${esc(syncSt())}</span></p>${GS.live() && !sErr ? btn('settings', 'פרטים', 'lnk') : btn('glogin', 'שמירה עכשיו', 'sec')}</section>`; if (gCan()) return C.rows().length > 1 ? gOffer() : ''; return HOSTED ? '' : `<section class="bgd syn"><p class="${isOn() && !sErr ? 'dn' : 'mut'}">${isOn() && !sErr && lastSync() ? I('ok') : ''}<span>${esc(isOn() && !sErr && lastSync() ? 'סונכרן לגיליון ' + whenS(lastSync()) : syncSt())}</span></p>${btn('settings', isOn() ? 'פרטים' : 'חיבור', 'lnk')}</section>` }
const cfg = () => { try { return JSON.parse(localStorage.getItem('sl-sync')) || {} } catch { return {} } };
const setMsg = t => { syncMsg = t; if (tab === 'today' && !view && !sheet) render(1); const e = $('#sst'); if (e) e.textContent = syncSt() };
async function gSync(loud) {
  if (!GS.live()) return; if (busy) { gAgain = 1; return } busy = 1; const t0 = Date.now();
  try { const n = await GS.sync({ merge: C.merge, rows: C.rows }); localStorage.setItem('sl-synced', t0); sErr = 0; setMsg(''); if (n && !sheet) render(1); if (loud) toast('הכול נשמר ב־Drive שלך') } catch (e) { if (!GS.live()) { sErr = 0; return setMsg('') } sErr = 1; setMsg('השמירה ל־Drive לא הצליחה: ' + (e instanceof TypeError ? 'אין חיבור' : e.message)); if (loud) toast('השמירה לא הצליחה') } finally { busy = 0; if (gAgain) { gAgain = 0; gSync() } }
}
let gAgain = 0;
async function sync(loud) {
  if (gUse()) return gSync(loud); const c = cfg(); if (!c.url || !c.key || busy || HOSTED) return; busy = 1;
  try {
    await weather(); wdgPut(); const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: c.key, rows: C.rows() }) }), j = await r.json();
    if (!j.ok) throw Error(j.error || 'שגיאה'); localStorage.setItem('sl-synced', Date.now()); sErr = 0; if (C.merge(j.rows)) render(1); wdgSlot(j.rows); setMsg(''); if (loud) toast('הגיליון מחובר ומעודכן');
  } catch (e) { sErr = 1; setMsg('הסנכרון לא הצליח: ' + (e.message === 'Failed to fetch' ? 'אין מענה מהכתובת' : e.message)); if (loud) toast('הסנכרון לא הצליח') } finally { busy = 0 }
}
let sk; C.onSave(() => { clearTimeout(sk); sk = setTimeout(() => HOSTED ? pushDb() : sync(), 2500) });
let col = null, pend = {};
const rid = r => r.t + '__' + r.id;
async function initDb() {
  const db = await window.claude.use('db'); if (!db) return; const c = db.collection('records');
  await new Promise(res => c.onSnapshot(s => { if (C.merge(s.docs.map(d => d.data())) && !sheet) render(1); if (!s.metadata?.fromCache) res() }, res));
  col = c; for (const r of C.rows()) pend[rid(r)] = r; const have = {}; try { (await c.get()).docs.forEach(d => { have[d.id] = d.data().u }) } catch { } for (const k in pend) if (have[k] >= pend[k].u) delete pend[k]; pushDb();
}
async function pushDb() { for (const r of C.takeDirty()) pend[rid(r)] = r; if (!col || busy) return; busy = 1; try { for (const k of Object.keys(pend)) { const r = pend[k]; await col.doc(k).set(r); if (pend[k] === r) delete pend[k] } } catch { toast('השמירה לחשבון לא הצליחה. הנתונים שמורים במכשיר.') } finally { busy = 0 } }

async function save(name, data, type) {
  if (HOSTED) { const d = await window.claude.use('downloads'); if (!d) return toast('הורדה לא זמינה כאן'); try { await d.save({ filename: name, data: new Blob([data], { type }) }) } catch { toast('הקובץ לא נשמר') } return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3);
}
function printIt(html, land) { $('#print').innerHTML = html; let s = $('#pg'); s.textContent = `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:9mm}`; document.body.classList.add('pr'); setTimeout(() => { print(); document.body.classList.remove('pr') }, 80) }
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('הועתק') } catch { toast('ההעתקה נחסמה') } };
const pm = m => `<div class="pp"><h1>${esc(mName(m))} ${C.hebYear(m.getFullYear())}</h1>${grid(m, 1)}</div>`;
const pById = id => { const y = +id.split('_')[0]; return C.cycle(y).find(p => p.id === id) };

// ---------- פעולות ----------
const both = () => { render(1); if (sheet?.k === 'par') drawSheet() };
const A = {
  glogin: async () => { const nw = !GS.on(); try { await GS.login() } catch (e) { return toast(e.message) } if (nw) localStorage.removeItem('sl-synced'); toast('מחובר. שומר…'); await gSync(1); if (sheet) drawSheet(); render(1) }, glater: () => { localStorage.setItem('sl-glater', Date.now() + 30 * 864e5); render(1); toast('בסדר. אפשר להתחבר בכל זמן מההגדרות.') },
  gout: () => open('confirm', { t: 'לנתק את חשבון Google?', d: 'הנתונים נשארים בטלפון, והגיליון נשאר ב־Drive שלך. שינויים חדשים לא יישמרו בו.', y: 'ניתוק', f: () => { GS.logout(); localStorage.removeItem('sl-synced'); sErr = 0; setMsg(''); render(1); toast('החשבון נותק') } }),
  go: d => { tab = d.t; view = null; render(); scrollTo(0, 0) }, close: () => { view = view?.ch ? { k: 'chav', id: view.ch } : null; render() }, shut: () => { rec?.stop(); if (sheet?.first) localStorage.setItem('sl-ob', '1'); sheet = null; drawSheet(); render(1) },
  gm: d => { setS({ gm: d.k, lay: { ...lay(), stz: d.k ? 1 : 0 } }); render(1); loadLay(view) }, lay: d => { setS({ lay: { ...lay(), [d.k]: lay()[d.k] ? 0 : 1 } }); render(1); loadLay(view) }, smtl: d => { setS({ smtL: d.k }); if (sheet) { const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y } render(1) },
  mef: d => openMef(d.r, d.n), mefi: d => { setS({ lastMef: sheet.l[+d.i].n }); loadMef(sheet, +d.i) }, mefall: () => { const y = $('.sh').scrollTop; sheet.all = 1; drawSheet(); $('.sh').scrollTop = y },
  sid: d => { sheet = null; drawSheet(); scrollTo(0, 0); openText({ ref: d.r, n: d.n, pl: 1 }) }, shma: () => { const n = SHMA[sets().nus]; n ? A.sid({ r: n[0], n: 'קריאת שמע על המיטה' }) : open('nus') }, nus: d => { setS({ nus: d.k }); A.shma() }, tik: () => open('tik'),
  night: () => { sheet = null; drawSheet(); view = { k: 'night' }; render(); scrollTo(0, 0) }, sleep: () => open('sleep'), nosleep: () => { setS({ nosleep: 1 }); sheet = null; drawSheet(); render(1) }, min: () => open('min'), mindel: d => { const o = sets().min; setS({ min: o.filter(x => x.id !== d.id) }); undo = () => setS({ min: o }); drawSheet(); render(1); toast('המניין הוסר', 1) },
  nperm: async () => { await Notification.requestPermission(); drawSheet() }, theme: () => open('theme', { t: { c: T.DEF, b: 'plain', m: 'auto', ...(sets().th || {}) } }), thc: d => thSet('c', d.k), thb: d => thSet('b', d.k), thm: d => thSet('m', d.k), thsave: () => { setS({ th: sheet.t }); A.shut(); toast('העיצוב נשמר') }, thoff: () => { const o = sets().th; setS({ th: null }); undo = () => setS({ th: o }); A.shut(); toast('חזרנו לעיצוב הרגיל', 1) },
  ai: () => open('ai'), aigo: () => { try { localStorage.setItem('sl-aiw', Date.now()) } catch { } const s = sheet; setTimeout(() => { if (sheet === s && s) { s.w = 2; s.er = ''; drawSheet() } }, 700) }, pdfadd: () => open('pdf'), pdfre: d => open('pdf', { re: d.id }), pdfagain: () => drawPdf(),
  newsgo: () => location.reload(), bkopt: () => open('bkopt'), bktone: d => { setS({ pbg: d.c }); drawSheet(); bkUpd() }, bkgo: d => { sheet = null; drawSheet(); bk?.go(+d.i) }, bktab: d => { sheet.t = d.t; drawSheet() },
  bkall: async () => { $('#toast').className = ''; const b = get('books', view.b), s = { k: 'bk', b: b.id, i: view.i, t: 'p' }; sheet = s; drawSheet(); try { const n = C.total(b), t = (await P.toc(await P.doc(b.pdf))).map(([a, p, k]) => [a, p - (b.off || 1), k]).filter(x => x[1] >= 0 && x[1] < n); if (t.length && sheet === s) { s.toc = t; const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y } } catch { } },
  bkmk: () => { const b = get('books', view.b), m = bkMark(b, view.i); if (m) { del('marks', m.id); undo = () => put('marks', m); toast('הסימנייה הוסרה', 1) } else { addMark(b, view.i); toast('סימנייה נשמרה. לצבע או להערה נוגעים בסרט שעל הדף.') } bkUpd() },
  bmk: d => { const b = get('books', view.b), m = d.id ? get('marks', d.id) : bkMark(b, view.i); if (m) open('mark', { n: m.t, r: m.r, g: m.g, b: m.b, i: m.i, id: m.id, c: m.c, o: m.note || '' }) }, bmkx: () => { const m = get('marks', sheet.id); del('marks', m.id); undo = () => put('marks', m); A.shut(); toast('הסימנייה הוסרה', 1) },
  bkdn: () => { const b = get('books', view.b), i = view.i, on = b.done[i]; toggleUnit(b, i); const z = get('books', b.id); put('books', { ...z, pos: i }); bkUpd(); if (on) return toast('הסימון הוסר'); if (z.fin && !b.fin) return toast(b.he + ' הושלם. הדרן עלך!'); if (i + 1 < C.total(b)) bk?.next(1) },
  rnx: d => { scrollTo(0, 0); openText({ ref: d.r, n: '' }) }, aiex: () => { openChat(); say('תסביר לי את מה שפתוח על המסך') }, aihave: () => { sheet.w = 2; drawSheet() }, aiurl: () => copy(KURL), aitry: d => { openChat(); say(d.s) }, chclr: () => { chat = []; try { localStorage.removeItem('sl-chat') } catch { } toast('השיחה נמחקה מהמכשיר') },
  aipaste: async () => { let t; try { t = await navigator.clipboard.readText() } catch { sheet.er = 'הטלפון לא אפשר הדבקה. פותחים למטה את "משהו לא הסתדר?" ומדביקים ביד.'; drawSheet(); $('.wz details').open = true; return $('#ak').focus() } aiSave(t) }, aioff: () => { localStorage.removeItem('sl-ai'); drawSheet() }, memdel: d => { const o = mem(); setMem(o.filter((_, i) => i !== +d.i)); undo = () => setMem(o); drawSheet(); toast('נמחק מהזיכרון', 1) },
  cstart: d => { if (call) return toast('כבר יש שיחה פתוחה'); const c = chav(d.id); open('call', { id: c.id, t: cName(c) }) }, callv: () => callPre(true), calla: () => callPre(false), calls: () => { const u = callLink(sheet.id), t = 'קישור לשיחה בחברותא: ' + u; navigator.share ? navigator.share({ text: t }).catch(() => { }) : copy(t) },
  cmin: () => { cMin ^= 1; drawCall() }, cmute: () => call?.mute(), ccam: () => call?.cam().catch(() => toast('המצלמה לא נפתחה')), cflip: () => call?.flip().catch(() => toast('אין מצלמה נוספת')), cend: callOff, cgx: () => { cv.page = null; drawCall() },
  cpage: () => { const v = view?.k === 'read' ? { k: 'read', r: view.ref, n: view.n } : view?.k === 'smt' ? { k: 'smt', p: view.p.id, i: view.i } : null; if (!v) return toast('קודם פותחים דף לימוד, ואז שולחים אותו'); toast(call?.page(v) ? 'הדף נשלח' : 'אין עדיין מי שיקבל') },
  cgo: () => { const v = cv.page; cv.page = null; drawCall(); if (!v) return; if (v.k === 'smt' && locked(pById(v.p))) return lockMsg(pById(v.p)); sheet = null; drawSheet(); scrollTo(0, 0); v.k === 'read' ? openText({ ref: v.r, n: v.n }) : openSmt(pById(v.p), v.i) },
  rpick: d => { if (rp === d.id) return $('.ring .mid')?.click(); rp = d.id; render(1) }, rdaf: () => open('rdaf'), rsed: () => open('rsed'), style: () => openHome(),
  hstyle: d => redrawH(() => sheet.h = d.k), hskin: d => redrawH(() => sheet.c = d.k), hup: d => redrawH(() => { const i = +d.i; sheet.l.splice(i - 1, 0, sheet.l.splice(i, 1)[0]) }), hdel: d => redrawH(() => sheet.l.splice(+d.i, 1)), hadd: d => redrawH(() => sheet.l.push({ id: d.id })),
  hsite: () => { keepH(); const u = okUrl(/^https?:/i.test(sheet.wu) ? sheet.wu.replace(/^http:/i, 'https:') : 'https://' + sheet.wu); if (!sheet.wn) return toast('חסר שם לעיגול'); if (!u || !host(u).includes('.')) return toast('הכתובת לא תקינה'); const id = 'site_' + C.uid(); sheet.sites.push({ id, n: sheet.wn, u }); sheet.l.push({ id }); sheet.wn = sheet.wu = ''; drawSheet() },
  site: d => { if (extOn(d.u)) return window.open(d.u, '_blank', 'noopener'); sheet = null; drawSheet(); view = { k: 'site', id: d.u, n: d.n }; render(); scrollTo(0, 0) },
  siteout: d => open('siteout', { u: d.u }), sitego: d => { setS({ ext: [...new Set([...(sets().ext || []), host(d.u)])] }); window.open(d.u, '_blank', 'noopener'); sheet = null; view = null; drawSheet(); render() },
  sitedel: d => { const o = { sites: sites(), ring: sets().ring }; setS({ sites: o.sites.filter(x => x.id !== d.id) }); undo = () => setS(o); render(1); toast('האתר הוסר', 1) },
  settings: () => open('settings'), add: () => open('add'), quick: () => open('quick'), sedEdit: () => open('sed'), follow: () => open('follow'), rem: () => open('rem'), chat: () => openChat(),
  undo: () => { undo?.(); undo = null; $('#toast').className = ''; render(1) },
  pt: d => { const p = pById(d.p), i = +d.i, k = +d.k, on = partsOf(p)[k].includes(i); setParts(p, [i], [k], !on); both(); if (!on && partsOf(p)[k].length === 7) doneToast(p) },
  ptall: d => { const p = pById(d.p), k = +d.k, full = partsOf(p)[k].length === 7; setParts(p, N7, [k], !full); both(); toast(full ? `הסימון הוסר: ${KS[k]}` : `סומן: ${KS[k]}, כל פרשת ${p.he}`, 1) },
  par: d => open('par', { p: d.p }), bulk: () => open('bulk', { q: [1, 1, 1] }),
  smtall: d => { const p = pById(d.p), full = smtOf(p).length === 7; setAliyot(p, N7, !full); both(); toast(full ? 'הסימון הוסר' : `פרשת ${p.he} סומנה כהושלמה`, 1) },
  rekat: () => { setS({ reka: sets().reka === false }); sets().reka === false ? render(1) : openSmt(view.p, view.i) },
  smtm: d => { setS({ smtM: d.m }); render(1) },
  smtfrom: () => { setS({ smtFrom: C.currentParsha(pday()).abs }); undo = () => setS({ smtFrom: 0 }); render(1); toast('ההשלמות נספרות מהשבוע ואילך', 1) },
  smtread: d => { const p = pById(d.p); if (locked(p)) return lockMsg(p); sheet = null; drawSheet(); scrollTo(0, 0); openSmt(p, N7.find(i => need(p, i).length) || N7.find(i => !smtOf(p).includes(i)) || 1) }, smtgo: d => { scrollTo(0, 0); openSmt(view.p, +d.i) },
  smtdone: () => {
    const { p, i } = view, ks = need(p, i), k = ks[ks.length - 1]; if (ks.length) setParts(p, [i], ks);
    const go1 = x => ks.length && mode() !== 'all' ? !partsOf(p)[k].includes(x) : need(p, x).length, nx = N7.find(x => x > i && go1(x)) || N7.find(go1); scrollTo(0, 0);
    if (nx && nx !== i) openSmt(p, nx); else { view = null; render(); doneToast(p) }
  },
  daily: d => { const id = 'd_' + d.k + '_' + d.id.replace(/[^\w-]/g, '_'), o = C.daily(d.id, new HD(C.kdate(d.k))); dailyDone(d.k, d.id) ? del('logs', id) : put('logs', { id, d: today(), at: Date.now(), t: C.DAILY.find(x => x[0] === d.id)[1] + ': ' + o.t, n: 1, m: 0, dy: d.id }); render(1) },
  read: d => { const b = d.b && get('books', d.b); sheet = null; drawSheet(); scrollTo(0, 0); if (b && d.i !== '') return openUnit(b, +d.i, d.g); if (!d.r) return toast('לספר הזה אין טקסט מקושר'); openText({ ref: d.r, n: d.n, g: d.g }) },
  book: d => { view = { k: 'book', id: d.id }; render(); scrollTo(0, 0); $('.gr .cur')?.scrollIntoView({ block: 'center' }); scrollTo(0, 0) }, next: d => { const b = get('books', d.id), l = markUnits(b, [b.pos || 0]); render(1); toast('נרשם: ' + l.t, 1) },
  un: d => { toggleUnit(get('books', view.id), +d.i); render(1) }, bread: d => { scrollTo(0, 0); openUnit(get('books', d.id), +d.i) }, range: d => open('range', { b: d.id }),
  udone: () => { const b = get('books', view.b), i = view.i; if (!b.done[i]) markUnits(b, [i]); scrollTo(0, 0); i + 1 < C.total(b) ? openUnit(get('books', b.id), i + 1) : (view = { k: 'book', id: b.id }, render(), toast(b.he + ' הושלם. הדרן עלך!')) },
  bdel: d => open('confirm', { t: 'להסיר את הספר מהמדף?', d: 'רישומי הלימוד שלו יישארו בסיכומים.', y: 'הסרה', f: () => { const b = get('books', d.id); del('books', d.id); undo = () => put('books', b); view = null; toast('הספר הוסר', 1) } }),
  again: d => { const b = get('books', d.id), nb = { ...b, id: C.uid(), done: {}, pos: 0, added: today() }; delete nb.fin; put('books', nb); view = { k: 'book', id: nb.id }; render(); toast('נפתח מחזור חדש') },
  yes: () => { const f = sheet.f; sheet = null; f(); drawSheet(); render() },
  filt: d => { filt = d.c; render(1) }, mkdel: d => { const m = get('marks', d.id); del('marks', d.id); undo = () => put('marks', m); render(1); toast('הסימנייה נמחקה', 1) }, mk: d => open('mark', { n: d.n, r: d.r, g: d.g, b: view.b, i: view.i }),
  syncnow: () => { busy ? toast('מסנכרן…') : sync(1) },
  font: d => { setS({ font: Math.max(16, Math.min(40, sets().font + +d.d)) }); render(1) }, tog: d => { setS({ [d.k]: d.k === 'nik' ? sets().nik === false : !sets()[d.k] }); if (d.k === 'rashi' && sets().rashi && view?.k === 'smt') return openSmt(view.p, view.i); render(1) }, retry: () => view.k === 'smt' ? openSmt(view.p, view.i) : openText(view),
  calp: () => { if (--calM < 0) { calY--; calM = monthsOf(calY).length - 1 } render(1) }, caln: () => { if (++calM >= monthsOf(calY).length) { calY++; calM = 0 } render(1) }, day: d => open('day', { abs: +d.d }),
  prm: () => printIt(pm(monthsOf(calY)[calM]), 1), pry: () => { toast('מכין את הלוח להדפסה'); setTimeout(() => printIt(monthsOf(calY).map(pm).join(''), 1), 60) }, prs: () => printIt($('#rep').innerHTML),
  sr: d => { sumR = d.r; sumOff = 0; render(1) }, sp: () => { sumOff--; render(1) }, sn: () => { sumOff++; render(1) }, yearsum: d => { tab = 'sum'; sumR = 'year'; sumOff = +d.y - now().h.getFullYear(); view = null; render(); scrollTo(0, 0) }, copy: () => copy(sumText()),
  tstart: () => { localStorage.setItem('sl-timer', JSON.stringify({ s: Date.now(), t: 'סדר לימוד' })); render(1) }, tcancel: () => { localStorage.removeItem('sl-timer'); render(1) },
  tstop: () => { const t = timer(); if (!t) return; localStorage.removeItem('sl-timer'); render(1); open('quick', { m: Math.max(1, Math.min(1440, Math.round((Date.now() - t.s) / 6e4))), t: t.t }) },
  sedlog: d => { const x = sets().sed.find(s => s.id === d.id), l = all('logs').find(l => l.d === today() && l.sd === x.id); if (l) { del('logs', l.id); return render(1) } const mn = t => t.split(':')[0] * 60 + +t.split(':')[1], n = log({ sd: x.id, t: x.t, m: Math.max(0, mn(x.e) - mn(x.f)), n: 1 }); undo = () => del('logs', n.id); render(1); toast('נרשם: ' + x.t, 1) },
  seddel: d => { setS({ sed: sets().sed.filter(x => x.id !== d.id) }); drawSheet() }, qmin: d => { $('#qm').value = d.m }, logedit: d => open('quick', { log: get('logs', d.id) }), logdel: d => { const l = get('logs', d.id); del('logs', d.id); undo = () => put('logs', l); A.shut(); toast('הרישום נמחק', 1) },
  dict: () => listen(t => { sheet.q = t.replace(/^(תוסיף|הוסף) (את )?(ספר )?/, ''); F.find(sheet.q) }), mic: () => listen(say), say: d => say(d.s), chatopt: async d => { const o = chat[+d.m]?.o?.[+d.j]; if (!o) return; chat[+d.m].o = null; await o.f(); if (sheet?.k === 'chat') drawSheet(); render(1) },
  pick: async (d, e) => { e.disabled = true; e.textContent = 'טוען…'; try { const b = await C.makeBook(d.k, d.h); go({ k: 'book', id: b.id }); toast(b.he + ' נוסף למדף') } catch (x) { e.textContent = 'לא נטען'; toast(x.message) } },
  geo: () => navigator.geolocation?.getCurrentPosition(p => { setS({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), city: 'המיקום שלי' }); drawSheet() }, () => toast('לא התקבלה הרשאת מיקום')),
  bkc: () => copy(C.backup()), bks: () => save('גיבוי-סדרי-לימוד.json', C.backup(), 'application/json'),
  gcal: () => window.open('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(new URL('shnayim-mikra.ics', location.href).href.replace(/^https:/, 'webcal:')), '_blank', 'noopener'),
  ics: () => {
    const s = sets(), { h } = now(), y = C.cycleYear(h), o = { from: h.abs(), time: s.remT, week: s.remW, month: s.remM }, ev = [...C.smtReminders(y, o), ...C.smtReminders(y + 1, o)], D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], mn = t => t.split(':')[0] * 60 + +t.split(':')[1];
    for (const x of s.sed || []) { if (!x.days.length) continue; let d = new Date(); while (!x.days.includes(d.getDay())) d = C.addDays(d, 1); ev.push({ id: 'sed-' + x.id, day: dkey(d), time: x.f, mins: Math.max(5, mn(x.e) - mn(x.f)), t: x.t, rule: 'FREQ=WEEKLY;BYDAY=' + x.days.map(i => D[i]).join(',') }) }
    for (const c of chavs()) { const b = { mins: c.m, loc: c.l, t: cName(c), d: c.topics.map(t => t.he).join(', ') }, x = nextOf({ days: c.days, f: c.f, m: c.m }); if (x) ev.push({ ...b, id: c.id, day: dkey(new Date(x.s)), time: c.f, rule: rule(c), ex: Object.keys(c.ex || {}) }); for (const v of [...(c.once || []), ...Object.values(c.ex || {})]) if (v > Date.now()) ev.push({ ...b, id: c.id + '-' + v, day: dkey(new Date(v)), time: hhmm(new Date(v)) }) }
    for (const [i, o] of [...bedRem(), tikRem(), ...mins().filter(x => x.r).map(minRem)].filter(Boolean).entries()) { const x = nextOf(o); if (x) ev.push({ id: 'rem-' + i + '-' + o.f.replace(':', ''), day: dkey(new Date(x.s)), time: o.f, mins: o.m, loc: o.l, t: o.t, d: o.d, rule: rule(o) }) }
    save('סדרי-לימוד-ותזכורות.ics', C.ics('סדרי לימוד', ev), 'text/calendar');
  },
};
Object.assign(A, AC); Object.assign(SH, FC);
const val = i => $('#' + i)?.value.trim() ?? '';
const F = {
  find: async q => { q = typeof q === 'string' ? q : val('bq'); if (!q) return; sheet = { k: 'add', q, busy: 1 }; drawSheet(); const r = await C.findBooks(q); if (sheet?.k !== 'add') return; sheet = { k: 'add', q, res: r.list, off: r.off }; drawSheet() },
  manual: () => { const n = Math.min(3000, +val('mc')); if (!val('mn') || !(n > 0)) return; const u = val('mu'), b = put('books', { id: C.uid(), key: '', he: val('mn'), unit: u, secs: [{ t: '', he: val('mn'), s: u === 'דף' ? 2 : 1, n }], done: {}, added: today() }); go({ k: 'book', id: b.id }) },
  quick: () => { const m = Math.max(0, Math.min(1440, +val('qm') || 0)), d = val('qd').replace(/-/g, '') || today(), note = val('qn'); if (sheet.log) put('logs', { ...sheet.log, t: val('qt') || sheet.log.t, m, d, note }); else { const b = get('books', val('qb')); if (b) { const f = val('qf'); const l = markUnits(b, f === '' ? [] : seq(+f, Math.max(+f, +val('qe'))), m); if (d !== l.d || note) { put('logs', { ...l, d, note }); if (d !== l.d && f !== '') { const nb = { ...get('books', b.id) }; nb.done = { ...nb.done }; seq(+f, Math.max(+f, +val('qe'))).forEach(i => { if (!b.done[i]) nb.done[i] = d }); put('books', nb) } } } else { if (!val('qt') && !m) return toast('חסר מה נלמד או כמה זמן'); const l = log({ t: val('qt') || 'לימוד', m, d, note, n: 1 }); undo = () => del('logs', l.id) } } A.shut(); toast('נרשם', !sheet?.log && undo) },
  bulk: () => {
    const c = C.cycle(C.cycleYear(pday())), x = c.findIndex(p => p.id === val('bf0')), y = c.findIndex(p => p.id === val('bt0')); if (y < x) return toast('הפרשה האחרונה צריכה להיות אחרי הראשונה');
    const on = KS.map((_, k) => $('#bq' + k).checked), ps = c.slice(x, y + 1), back = snapSmt(ps), t = today();
    for (const p of ps) { const d = dkey(new HD(p.abs).greg()); unlog(p, N7, [0, 1, 2].filter(k => !on[k])); putParts(p, on.map(o => o ? [...N7] : []), d < t ? d : t) }
    undo = back; A.shut(); scrollTo(0, 0); toast(ps.length === 1 ? 'הפרשה עודכנה' : ps.length + ' פרשיות עודכנו', 1);
  },
  sed: () => { const days = DL.map((_, i) => i).filter(i => $('#sd' + i).checked); if (!days.length) return toast('צריך לבחור לפחות יום אחד'); if (val('se') <= val('sf')) return toast('שעת הסיום צריכה להיות אחרי ההתחלה'); setS({ sed: [...(sets().sed || []), { id: C.uid(), t: val('st'), f: val('sf'), e: val('se'), days }] }); drawSheet() },
  mark: () => { put('marks', { ...(sheet.id ? get('marks', sheet.id) : {}), id: sheet.id || C.uid(), t: sheet.n, r: sheet.r, g: sheet.g, ...(sheet.b ? { b: sheet.b, i: sheet.i } : {}), c: $('[name=mkc]:checked').value, note: val('mt'), at: sheet.id ? get('marks', sheet.id).at : Date.now() }); A.shut(); toast('הסימנייה נשמרה') },
  chat: () => { const t = val('ci'); if (t) say(t) },
  sync: () => { const url = val('su'), key = val('sk'); if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return toast('הכתובת צריכה להתחיל ב־script.google.com ולהסתיים ב־exec'); localStorage.setItem('sl-sync', JSON.stringify({ url, key })); localStorage.removeItem('sl-synced'); sync(1) },
  restore: async () => { try { const f = $('#bf').files[0], o = JSON.parse(f ? await f.text() : val('bt')); if (o.app !== 'sidrei-limud') throw 0; const n = C.merge(o.rows); A.shut(); toast(n ? n + ' רשומות שוחזרו' : 'הכול כבר מעודכן'); if (HOSTED) { for (const r of C.rows()) pend[rid(r)] = r; pushDb() } else sync() } catch { toast('זה לא גיבוי תקין של האפליקציה') } },
};
Object.assign(F, FF);

// ---------- כפתור "חזור" של הטלפון ----------
// לכל מסך רשומה בהיסטוריה של הדפדפן. חזור סוגר קודם חלון פתוח ואז חוזר מסך אחד. יוצאים מהאפליקציה רק ממסך "היום"
const vKey = () => tab + '|' + (view ? [view.k, view.p?.id, view.k === 'pdf' ? '' : view.i, view.id, view.ref, view.b, view.ch].join('|') : '');
let hn = 0, trav = 0, navQ = 0, lastY = 0; const hs = [{ key: 'today|', tab: 'today', view: null, y: 0 }];
const snap = () => ({ key: vKey(), tab, view, sh: !!sheet, y: 0 });
// גלישה בתוך אתר מוטמע מוסיפה צעדים להיסטוריה, ולכן בודקים שהגענו למסך הנכון וממשיכים אחורה אם צריך
function travel(n) { trav = 1; const d = n - hn; hn = n; let k = 0; history.go(d); const chk = () => { if (!trav) return; if ((history.state?.n ?? 0) > n && k++ < 40) { history.back(); return setTimeout(chk, 120) } trav = 0; navLater() }; setTimeout(chk, 300) }
function navSync() {
  navQ = 0; if (trav) return; const c = snap(), t = hs[hn];
  if (c.sh) { if (t.sh) hs[hn] = c; else { if (t.key === '#') { if (hs[hn - 1]?.key === c.key) { hs[hn] = c; return } hs[hn] = { ...c, sh: false } } else if (t.key !== c.key) push({ ...c, sh: false }); push(c) } return }
  if (t.key === c.key && !t.sh) { t.view = view; return }
  let i = hn - 1; while (i >= 0 && (hs[i].key !== c.key || hs[i].sh)) i--;
  if (i >= 0) { hs[i].view = view; return travel(i) }
  if (t.sh || t.key === '#') { hs[hn] = c; return } push(c);
}
function push(c) { hs[hn].y = lastY; hs.length = ++hn; hs[hn] = c; history.pushState({ n: hn }, '') }
function navLater() { if (!navQ) { navQ = 1; queueMicrotask(navSync) } }
for (const n of ['pointerdown', 'click']) document.addEventListener(n, () => lastY = scrollY, true);
function clean() { if (navOn && location.hash && history.state?.n == null) { hs.length = ++hn; hs[hn] = { ...snap(), key: '#' } } history.replaceState({ n: hn }, '', location.pathname) }
let navOn = 0;
addEventListener('popstate', e => {
  const n = e.state?.n; if (n == null) return; if (trav) { if (n > hn) return; trav = 0; return navLater() } if (n === hn && !sheet) return;
  const t = hs[n]; hn = n; rec?.stop(); const had = sheet; sheet = null; drawSheet(); if (!t) { tab = 'today'; view = null; hn = 0; return render() }
  if (had && t.key === vKey()) return render(1);
  tab = t.tab; view = t.view; if (view?.load && view.k === 'smt') openSmt(view.p, view.i); else if (view?.load) openText(view); else render(); scrollTo(0, t.y || 0);
});
function render(keep) {
  applyTheme();
  const y = scrollY; document.body.dataset.v = view ? view.k : tab; document.body.dataset.h = !view && tab === 'today' && sets().home === 'ring' ? 'ring' : '';
  const fr = $('iframe.site'); if (view?.k === 'site' && fr?.getAttribute('src') === view.id) return navLater(); // לא טוענים את האתר מחדש בכל רענון מסך
  if (view?.k === 'pdf' && $('#bkr')?.dataset.b === view.b && !!$('#bkr .bkb [data-a=cdone]') === !!view.ch && get('books', view.b)) { if (bk && bk.at() !== view.i) bk.go(view.i); bkUpd(); bkWake(); return navLater() } if (bk) bkStop(); // הספר כבר פתוח
  $('#main').innerHTML = view?.k === 'book' ? (get('books', view.id) ? vBook(get('books', view.id)) : (view = null, vBooks())) : view?.k === 'chavs' ? vChavs() : view?.k === 'chav' ? (chav(view.id) ? vChav(chav(view.id)) : (view = null, vToday())) : view?.k === 'smt' ? vSmtRead(view) : view?.k === 'site' ? vSite(view) : view?.k === 'night' ? vNight() : view?.k === 'read' ? vRead(view) : view?.k === 'pdf' ? (get('books', view.b) ? vPdf(view) : (view = null, vBooks())) : { today: vToday, books: vBooks, smt: vSmt, cal: vCal, sum: vSum }[tab]();
  if (view?.k === 'pdf') drawPdf(); covers();
  $('#nav').innerHTML = TABS.map(([k, n, i]) => btn('go', I(i) + `<span>${n}</span>`, tab === k && !(view && view.k === 'x') ? 'on' : '', `data-t="${k}"${tab === k ? ' aria-current="page"' : ''}`)).join('');
  if (keep) scrollTo(0, y); tick(); navLater(); if (sheet?.k === 'rdaf' || sheet?.k === 'rsed') drawSheet();
}
function tick() { const c = $('#clk'), t = timer(); if (c && t) { const s = Math.floor((Date.now() - t.s) / 1000); c.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') } }
setInterval(tick, 1000); setInterval(() => { if ((tab === 'today' || tab === 'smt') && !view && !sheet) render(1) }, 60000);
let press, long;
document.addEventListener('pointerdown', e => { long = 0; const u = e.target.closest('[data-a=un]'); if (u) press = setTimeout(() => { long = 1; const b = get('books', view?.id), x = b && C.unit(b, +u.dataset.i); if (x?.ref || b?.pdf) { scrollTo(0, 0); openUnit(b, +u.dataset.i) } }, 550) });
for (const n of ['pointerup', 'pointercancel', 'pointermove']) document.addEventListener(n, e => { if (n !== 'pointermove' || Math.abs(e.movementY) > 3) clearTimeout(press) });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-a=un]')) e.preventDefault() });
document.addEventListener('click', e => { if (e.target.id === 'sheet') return A.shut(); const b = e.target.closest('[data-a]'); if (!b) return; if (long && b.dataset.a === 'un') { long = 0; return } A[b.dataset.a]?.(b.dataset, b) });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) A.shut(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('td[data-a]')) { e.preventDefault(); e.target.click() } });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.() });
document.addEventListener('change', e => { const t = e.target, d = t.dataset; if (t.id === 'qb') { sheet.b = t.value; sheet.from = sheet.to = null; fillRange() } if (t.id === 'qf' && +$('#qe').value < +t.value) $('#qe').value = t.value; if (d.fl) setS({ follow: t.checked ? [...sets().follow, d.fl] : sets().follow.filter(x => x !== d.fl) }); if (t.name === 'cw') { const c = sheet.c; keepC(); if (c.w === 'meet' ? !okUrl(c.l) : okUrl(c.l)) c.l = ''; const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y } if (d.ct && t.value) { const b = get('books', t.value); redraw(() => sheet.c.topics.push({ b: b.id, he: b.he, pos: b.pos || 0, note: '' })) } if (d.me) { setS({ me: t.value.trim().slice(0, 60) }); drawSheet() } if (d.sw) setS({ [d.sw]: t.checked }); if (t.id === 'zv') { sheet.by = t.checked; sheet.d = val('zd'); const y = $('.sh').scrollTop; drawSheet(); $('.sh').scrollTop = y } if (d.st && t.value) setS({ [d.st]: t.value }); if (d.sn) setS({ [d.sn]: Math.max(15, Math.min(60, +t.value || 30)) }); if (t.id === 'ct') { const c = C.CITIES.find(x => x[0] === t.value); if (c) setS({ city: c[0], lat: c[1], lon: c[2] }) } });
// קישור חיבור מהגיליון: #sync=מזהה-פריסה.קוד. הקוד נמחק מיד משורת הכתובת, והחיבור דורש אישור
function pair() {
  const m = /^#sync=([\w-]{20,120})\.([\w-]{16,64})$/.exec(location.hash); if (!m || HOSTED) return;
  clean(); render();
  open('confirm', { t: 'לחבר את האפליקציה לגיליון?', d: 'הלימודים שבמכשיר הזה יישמרו בגיליון, ומה ששמור בגיליון יופיע כאן. מאשרים רק אם פתחת את הקישור מהגיליון שלך.', y: 'חיבור', f: () => { localStorage.setItem('sl-sync', JSON.stringify({ url: 'https://script.google.com/macros/s/' + m[1] + '/exec', key: m[2] })); toast('מתחבר…'); sync(1) } });
}
// מהווידג'ט: #al=יום השבת.עליות שסומנו
function fromWidget() {
  const m = /^#al=(\d{4,6})\.([0-7]{1,7})$/.exec(location.hash); clean(); tab = 'smt'; view = null; render(); if (!m) return;
  const a = +m[1] + 719163, h = new HD(a), p = [...C.cycle(h.getFullYear() - 1), ...C.cycle(h.getFullYear())].find(x => x.abs === a); if (!p) return; if (locked(p)) return lockMsg(p);
  const nw = [...new Set([...m[2]].map(Number))].filter(i => i && !smtOf(p).includes(i)); if (!nw.length) return A.smtread({ p: p.id });
  const f = () => { setAliyot(p, nw); toast('עודכן מהווידג׳ט: ' + p.he, 1); A.smtread({ p: p.id }) }; if (!partsOf(p).some(x => x.length > smtOf(p).length)) return f();
  open('confirm', { t: `לסמן בפרשת ${p.he} עלייה ${nw.map(gem).join(', ')} כהושלמה?`, d: 'הסימון בווידג׳ט כולל את שני המקראות ואת התרגום.', y: 'סימון', f });
}
// בדיקת מראי המקום של הרקע: #yashar-check
async function yCheck() { clean(); view = null; render(); const bad = []; let ok = 0, w = 0, max = 0; for (const x of Y.allReka()) { try { const c = Y.cut(await yText(x.sec), x); if (!c) bad.push('חסר ' + x.r + ' ' + x.q); else { ok++; const n = c.t.split(' ').length; w += n; if (c.dup) bad.push('כפול ' + x.r + ' ' + x.q); if (n > 150) bad.push('ארוך ' + n + ' ' + x.r + ' ' + x.q) } } catch (e) { bad.push('לא נטען ' + x.sec) } } $('#main').innerHTML = `<section><h1>נמצאו ${ok} מתוך ${Y.allReka().length}, ${w} מילים</h1><p>${bad.map(esc).join('<br>') || 'הכול תקין'}</p></section>` }
// בדיקת מראי המקום של הסידור ומשפטי החיזוק: #ref-check
async function refCheck() { clean(); view = null; render(); const o = [], fl = t => C.strip(flatText(t).map(x => x.s).join(' ')).replace(/[^א-ת]+/g, ' '); for (const [q, , ref] of K.H) { try { const t = fl(await C.text(ref)), w = C.strip(q).replace(/[^א-ת]+/g, ' ').trim(); o.push((t.includes(w) ? 'תקין ' : 'שונה ') + ref + (t.includes(w) ? '' : ' | ' + q + ' | ' + t.slice(0, 160))) } catch (e) { o.push('לא נטען ' + ref) } } for (const [ref] of [...Object.values(SHMA), ...TIK]) { try { const l = flatText(await C.text(ref)); o.push(`סידור ${ref}: ${l.length} קטעים, ${l.map(x => x.s).join(' ').split(' ').length} מילים | ${l[0].s.slice(0, 60)}`) } catch (e) { o.push('לא נטען ' + ref) } } $('#main').innerHTML = `<section>${o.map(x => `<p>${esc(x)}</p>`).join('')}</section>` }
const hash = () => { if (location.hash === '#ref-check' && !HOSTED) return refCheck(); if (location.hash === '#night') { clean(); return A.night() } if (location.hash === '#chatzot') { clean(); A.night(); return open('tik') } const cl = /^#call=(chav_[\w-]{6,40})$/.exec(location.hash); if (cl && !HOSTED) { clean(); render(); return open('call', { id: cl[1], t: chav(cl[1]) ? cName(chav(cl[1])) : 'שיחת חברותא', g: 1 }) } const cm = /^#(cv|meet|chat)=(chav_\w{4,40})$/.exec(location.hash); if (cm && !HOSTED) { clean(); const [, k, id] = cm; if (k !== 'chat' && !chav(id)) { render(); return toast('החברותא לא נמצאה במכשיר הזה') } if (chav(id)) AC.chav({ id }); else render(); return k === 'chat' ? AC.cchat({ id }) : k === 'meet' ? open('cmeet', { id }) : undefined } if (location.hash === '#style') { clean(); tab = 'today'; view = null; render(); return openHome() } if (location.hash === '#yashar-check' && !HOSTED) return yCheck(); if (location.hash.startsWith('#sync=')) return pair(); if (location.hash.startsWith('#chav=')) return joinInv(); if (location.hash.startsWith('#al=')) return fromWidget(); const bk = /^#smt=([01])\.([01])\.([01])$/.exec(location.hash); if (bk) { clean(); tab = 'smt'; view = null; render(); return open('bulk', { q: bk.slice(1).map(Number) }) }
  if (location.hash === '#daf') { clean(); render(); const o = C.daily('dafyomi', now().h); return openText({ ref: o.ref, n: 'הדף היומי: ' + o.t }) } const k = location.hash.slice(1); if (TABS.some(t => t[0] === k)) { tab = k; view = null } clean(); render(); if (k === 'voice') openChat() };
document.addEventListener('change', e => { if (e.target.id !== 'pf') return; const f = e.target.files[0], re = sheet?.re && get('books', sheet.re); if (!re) return pdfPick(f); const s = sheet; s.bz = 1; s.er = ''; drawSheet(); (async () => { try { const d = await P.read(f), n = d.numPages; d.destroy(); if (n !== C.total(re) + (re.off || 1) - 1) throw Error(`בקובץ הזה ${n} עמודים, ובספר שבמדף ${C.total(re) + (re.off || 1) - 1}. כנראה זה קובץ אחר.`); await P.save(re.pdf, f); if (sheet === s) { sheet = null; drawSheet() } COV[re.pdf] = null; $('#bkr')?.remove(); render(1); toast('הקובץ נשמר במכשיר') } catch (x) { s.bz = 0; s.er = x.message; if (sheet === s) drawSheet() } })() });
if (!HOSTED) setTimeout(() => P.sweep(new Set(all('books').map(b => b.pdf).filter(Boolean))), 15000);
// ---------- גרסה חדשה: הודעה אחת לכל גרסה, עם מה שהשתנה ----------
// sl-news = הגרסה האחרונה שהוצגה. ראו אותה בהצעה לרענן, ולכן היא לא חוזרת אחרי הרענון
let nwAt = 0, nwP = null;
const nwSeen = v => { try { if (v) localStorage.setItem('sl-news', v); return +localStorage.getItem('sl-news') || 0 } catch { return 1e9 } };
function nwShow() {
  if (!nwP || sheet || view || call || rec || document.visibilityState !== 'visible' || !localStorage.getItem('sl-ob')) return; const { d, up } = nwP, seen = nwSeen() || d.v - 1; nwP = null; if (d.v <= seen) return;
  const l = Object.keys(d.news || {}).map(Number).filter(v => v > seen && v <= d.v).sort((a, b) => b - a).flatMap(v => d.news[v]).filter(x => typeof x === 'string').slice(0, 6); nwSeen(d.v); if (l.length) open('news', { l, up });
}
async function nwCheck() {
  if (Date.now() - nwAt < 15 * 6e4 || document.visibilityState !== 'visible') return; nwAt = Date.now();
  try { const d = await (await fetch('news.json', { cache: 'no-cache' })).json(); if (Number.isInteger(d.v) && d.v > NEWS.v && d.v > nwSeen()) { nwP = { d, up: 1 }; nwShow() } } catch { }
}
if (!HOSTED) { if (!localStorage.getItem('sl-ob')) nwSeen(NEWS.v); else if (nwSeen() < NEWS.v) nwP = { d: NEWS }; setTimeout(async () => { await nwCheck(); nwShow() }, 1500); setInterval(nwShow, 5000); document.addEventListener('visibilitychange', nwCheck) }
addEventListener('hashchange', hash); addEventListener('focus', () => sync()); addEventListener('online', () => sync());
if (history.state?.n) { hn = history.state.n; travel(0) } // רענון: חוזרים לתחילת ההיסטוריה
history.scrollRestoration = 'manual';
if (!HOSTED && !location.hash && !sheet && wizAt()) open('ai');
const fresh = !C.rows().length && !location.hash && !localStorage.getItem('sl-ob');
if (gUse() || gCan() && !later() && C.rows().length > 1) GS.ready().catch(() => { }); hash(); if (fresh) openHome(1); if (!HOSTED) setTimeout(CN.open, 4000); tickRem(); navigator.serviceWorker?.addEventListener('message', e => { if (typeof e.data?.go === 'string' && /^#(night|chatzot|(cv|meet|call)=chav_\w{4,40})$/.test(e.data.go)) location.hash = e.data.go }); navOn = 1; if (HOSTED) initDb(); else { sync(); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js') }
