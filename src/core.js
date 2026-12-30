// ליבה: תאריכים, פרשות, זמנים, מאגר וסנכרון
import { HDate, HebrewCalendar, Location, Zmanim, DailyLearning, flags, gematriya, months } from '@hebcal/core';
import '@hebcal/learning';
import { getLeyningForParsha } from '@hebcal/leyning';
export { HDate, gematriya, months };

export const strip = s => String(s ?? '').replace(/[\u0591-\u05C7]/g, m => m === '\u05BE' ? '־' : '');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const gem = n => { try { return gematriya(n) } catch { return String(n) } };
const p2 = n => String(n).padStart(2, '0');
export const dkey = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
export const kdate = k => new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8));
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const hebDate = h => strip(h.renderGematriya());
export const hebYear = y => gem(y % 1000);
export const hhmm = d => d && !isNaN(d) ? d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jerusalem' }) : '–';

export const CITIES = [['טבריה', 32.7922, 35.5312], ['ירושלים', 31.778, 35.235], ['בני ברק', 32.084, 34.834], ['צפת', 32.965, 35.496], ['חיפה', 32.794, 34.989], ['תל אביב', 32.08, 34.78], ['בית שמש', 31.747, 34.988], ['מודיעין עילית', 31.932, 35.04], ['אשדוד', 31.801, 34.643], ['נתניה', 32.33, 34.857], ['באר שבע', 31.253, 34.791], ['אילת', 29.557, 34.95]];
export const location = s => new Location(s.lat, s.lon, true, 'Asia/Jerusalem', s.city, 'IL');
export function zmanim(set, date) {
  // לחומרא: מנחה גדולה לא פחות מ־30 דקות אחרי חצות, טלית ותפילין לפי 10.2 מעלות, ק״ש ותפילה גם לפי מג״א. זמן שמתחיל מעוגל קדימה, זמן שנגמר מעוגל אחורה
  const z = new Zmanim(location(set), date, false), up = d => new Date(Math.ceil(d / 6e4) * 6e4);
  return [['עלות השחר', z.alotHaShachar()], ['משיכיר', up(z.misheyakirMachmir())], ['הנץ החמה', z.sunrise()],
    ['סוף זמן ק״ש (מג״א)', z.sofZmanShmaMGA16Point1()], ['סוף זמן ק״ש (גר״א)', z.sofZmanShma()], ['סוף זמן תפילה (מג״א)', z.sofZmanTfillaMGA16Point1()], ['סוף זמן תפילה (גר״א)', z.sofZmanTfilla()],
    ['חצות היום', z.chatzot()], ['מנחה גדולה', up(Math.max(z.minchaGedola(), +z.chatzot() + 18e5))], ['מנחה קטנה', up(z.minchaKetana())], ['פלג המנחה', up(z.plagHaMincha())],
    ['שקיעה', z.sunset()], ['צאת הכוכבים', up(z.tzeit(8.5))], ['רבנו תם', up(+z.sunset() + 72 * 6e4)], ['חצות הלילה', new Date(+z.chatzot() + 432e5)]].map(([n, t]) => ({ n, t }));
}
/** זמני הלילה הנוכחי, או null ביום. שלוש משמרות שוות, מצאת הכוכבים עד עלות השחר */
export function nightZ(set, now = new Date()) {
  const a = zmanim(set, now), g = (z, n) => z.find(x => x.n === n).t, r = g(a, 'הנץ החמה'), s = g(a, 'שקיעה'); if (now >= r && now < s) return null;
  const e = now < r ? zmanim(set, addDays(now, -1)) : a, m = now < r ? a : zmanim(set, addDays(now, 1)), t0 = +g(e, 'צאת הכוכבים'), al = +g(m, 'עלות השחר'), w = (al - t0) / 3;
  return { l: [['שקיעה', 'שקיעה', g(e, 'שקיעה')], ['צאת הכוכבים', 'צאת', g(e, 'צאת הכוכבים')], ['רבנו תם', 'ר״ת', g(e, 'רבנו תם')], ['חצות הלילה', 'חצות', g(e, 'חצות הלילה')], ['עלות השחר', 'עלות', g(m, 'עלות השחר')], ['זמן טלית ותפילין', 'טו״ת', g(m, 'משיכיר')], ['הנץ החמה', 'זריחה', g(m, 'הנץ החמה')]].map(([n, k, t]) => ({ n, k, t })), w: [0, 1, 2].map(i => [t0 + w * i, t0 + w * (i + 1)]) };
}
/** מופע הירח: הזווית מהשמש, 0 מולד, 180 ירח מלא (Meeus, פרק 48) */
export function moonAge(d = new Date()) {
  const T = (d / 864e5 + 2440587.5 - 2451545) / 36525, k = Math.PI / 180, sn = x => Math.sin(x * k), D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, A = 134.9633964 + 477198.8675055 * T;
  return (((D + 6.289 * sn(A) - 2.1 * sn(M) + 1.274 * sn(2 * D - A) + .658 * sn(2 * D) + .214 * sn(2 * A) + .11 * sn(D)) % 360) + 360) % 360;
}
/** התאריך העברי כעת, כולל מעבר היום בשקיעה */
export function hebNow(set, now = new Date()) {
  const z = new Zmanim(location(set), now, false), night = now > z.sunset();
  const h = new HDate(now);
  return { h: night ? h.next() : h, night };
}

/** היום לעניין הפרשה: מתחלף בצאת הכוכבים במקום שנבחר ולא בשקיעה, ולכן פרשה חדשה נפתחת בצאת השבת */
export function parshaDay(set, now = new Date()) {
  const h = new HDate(now); return now >= new Zmanim(location(set), now, false).tzeit(8.5) ? h.next() : h;
}
/** צאת השבת שבה פרשה מתחלפת */
export const parshaEnd = (set, p) => new Zmanim(location(set), new HDate(p.abs).greg(), false).tzeit(8.5);

// ---------- שניים מקרא ----------
export const PARSHA_HE = {};
const heb = n => { const l = getLeyningForParsha(n); return strip(l.name.he) };
const cyc = {};
/** מחזור הקריאה בארץ ישראל: משבת בראשית ועד שמחת תורה */
export function cycle(hy) {
  if (cyc[hy]) return cyc[hy];
  const out = [], end = new HDate(22, months.TISHREI, hy + 1), sed = {};
  let d = new HDate(22, months.TISHREI, hy).next();
  while (d.getDay() !== 6) d = d.next();
  for (; d.abs() < end.abs(); d = new HDate(d.abs() + 7)) {
    const y = d.getFullYear(); sed[y] ??= HebrewCalendar.getSedra(y, true);
    const r = sed[y].lookup(d);
    if (r.chag) continue;
    out.push({ id: hy + '_' + r.parsha.join('-').replace(/[^A-Za-z-]/g, '_'), names: r.parsha, he: heb(r.parsha), abs: d.abs() });
  }
  out.push({ id: hy + '_VezotHaberakhah', names: ['Vezot Haberakhah'], he: 'וזאת הברכה', abs: end.abs() });
  return cyc[hy] = out;
}
export const cycleYear = h => h.abs() > new HDate(22, months.TISHREI, h.getFullYear()).abs() ? h.getFullYear() : h.getFullYear() - 1;
export function currentParsha(h) { const c = cycle(cycleYear(h)); return c.find(p => p.abs >= h.abs()) || c[c.length - 1] }
export function aliyot(names) {
  const k = getLeyningForParsha(names).fullkriyah;
  return [1, 2, 3, 4, 5, 6, 7].map(i => ({ k: k[i].k, b: k[i].b, e: k[i].e, v: k[i].v }));
}
export const BOOK_HE = { Genesis: 'בראשית', Exodus: 'שמות', Leviticus: 'ויקרא', Numbers: 'במדבר', Deuteronomy: 'דברים' };
export const cv = s => s.split(':').map(Number);
export const rangeHe = a => { const [c, v] = cv(a.b), [c2, v2] = cv(a.e); return `${BOOK_HE[a.k]} ${gem(c)}, ${gem(v)} – ${c2 === c ? '' : gem(c2) + ', '}${gem(v2)}` };

// ---------- לימודים יומיים ----------
export const DAILY = [['dafyomi', 'הדף היומי'], ['dirshuamudyomi', 'עמוד היומי (דרשו)'], ['dirshudafhalacha', 'דף היומי בהלכה (דרשו)'], ['mishnayomi', 'משנה יומית'], ['perekyomi', 'פרק משניות יומי'], ['yerushalmi-vilna', 'ירושלמי יומי'], ['rambam1', 'רמב״ם, פרק אחד'], ['rambam3', 'רמב״ם, שלושה פרקים'], ['nachyomi', 'נ״ך יומי'], ['929', 'תנ״ך 929'], ['psalms', 'תהילים, מחזור חודשי'], ['chofetzchaim', 'חפץ חיים'], ['shemirathalashon', 'שמירת הלשון'], ['kitzurshulchanaruch', 'קיצור שולחן ערוך'], ['arukhhashulchanyomi', 'ערוך השולחן'], ['tanyayomi', 'תניא'], ['dafweekly', 'דף השבוע']];
const PRE = [/^דף יומי:?\s*/, /^Dirshu Amud HaYomi:\s*/, /^דף היומי בהלכה:\s*/, /^Kitzur Shulchan Arukh\s*/, /^תניא:\s*/, /^Book I+,\s*/];
export function daily(id, h) {
  let e; try { e = DailyLearning.lookup(id, h, true) } catch { }
  if (!e) return null;
  let t = strip(e.render('he')); for (const r of PRE) t = t.replace(r, '');
  t = t.replace(/(\d+)/g, n => +n < 1000 ? gem(+n) : n);
  const u = e.url?.() || ''; let ref = '';
  if (/sefaria\.org/.test(u)) ref = decodeURIComponent(new URL(u).pathname.slice(1)).replace(/_/g, ' ');
  if (id === 'dafyomi' || id === 'dafweekly') ref = ref.replace(/ ?\.?(\d+)a$/, '.$1a-$1b');
  if (id === 'kitzurshulchanaruch') ref = ref.replace(/:/g, '.');
  return { t, ref };
}

export function events(set, start, end) {
  return HebrewCalendar.calendar({ start, end, il: true, sedrot: true, candlelighting: true, candleLightingMins: set.candle, location: location(set), noModern: !set.modern, omer: false })
    .filter(e => e.getDesc() !== 'Chag HaBanot')
    .map(e => ({ abs: e.getDate().abs(), t: strip(e.render('he-x-NoNikud')).replace(/ (5\d{3})$/, (m, y) => ' ' + hebYear(+y)), f: e.getFlags(), time: e.eventTimeStr || '', candle: /Candle|Havdalah/.test(e.getDesc()), hav: /Havdalah/.test(e.getDesc()), sedra: !!(e.getFlags() & flags.PARSHA_HASHAVUA) }));
}

// ---------- מאגר ----------
export const TYPES = ['books', 'logs', 'smt', 'marks', 'sets'];
const KEY = 'sidrei-limud-v1';
const DEF = { id: 'main', u: 0, city: 'טבריה', lat: 32.7922, lon: 35.5312, candle: 30, modern: false, follow: ['dafyomi'], font: 22, taam: true, rashi: false, twice: true, remM: true, remW: true, remT: '20:30' };
let S = Object.fromEntries(TYPES.map(t => [t, {}]));
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) for (const t of TYPES) S[t] = o[t] || {} } catch { }
export const all = t => Object.values(S[t]).filter(x => !x.del);
export const get = (t, id) => { const x = S[t][id]; return x && !x.del ? x : undefined };
export const sets = () => ({ ...DEF, ...S.sets.main });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const subs = []; export const onSave = f => subs.push(f);
const dirty = new Set();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } }
export function put(t, rec) { rec.u = Date.now(); S[t][rec.id] = rec; dirty.add(t + '|' + rec.id); persist(); subs.forEach(f => f()); return rec }
export const del = (t, id) => S[t][id] && put(t, { id, del: 1 });
export const setS = o => put('sets', { ...S.sets.main, ...o, id: 'main' });
export const rows = () => TYPES.flatMap(t => Object.values(S[t]).map(r => ({ t, id: r.id, u: r.u || 0, j: JSON.stringify(r) })));
/** מיזוג לפי הרשומה החדשה ביותר. מחזיר אם משהו השתנה */
export function merge(rs) {
  let n = 0;
  for (const r of rs || []) {
    if (!TYPES.includes(r.t)) continue;
    let o; try { o = JSON.parse(r.j) } catch { continue }
    if (!o || typeof o !== 'object' || !/^[\w-]{1,80}$/.test(o.id || '')) continue;
    if (!S[r.t][o.id] || (S[r.t][o.id].u || 0) < (o.u || 0)) { S[r.t][o.id] = o; n++ }
  }
  if (n) persist();
  return n;
}
export const backup = () => JSON.stringify({ app: 'sidrei-limud', v: 1, rows: rows() });
export const takeDirty = () => { const o = [...dirty].map(k => { const i = k.indexOf('|'), t = k.slice(0, i), r = S[t][k.slice(i + 1)]; return { t, id: r.id, u: r.u, j: JSON.stringify(r) } }); dirty.clear(); return o };

// ---------- ספריא ----------
const API = 'https://www.sefaria.org/api/';
export async function api(path) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), 20000);
  try { const r = await fetch(API + path, { signal: c.signal }); if (!r.ok) throw Error('HTTP ' + r.status); return await r.json() } finally { clearTimeout(k) }
}
const enc = r => encodeURIComponent(r.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3B/g, ';').replace(/%3A/g, '.');
export async function text(ref, html) {
  const j = await api('v3/texts/' + enc(ref) + '?version=hebrew' + (html ? '' : '&return_format=text_only'));
  const v = j.versions?.[0]; if (!v || !v.text || !String(v.text).length) throw Error('אין טקסט');
  return { text: v.text, he: j.heRef || ref, ref: j.ref || ref, first: j.sections || [], names: j.heSectionNames || [], span: j.isSpanning, depth: j.textDepth, next: j.next, prev: j.prev, addr: j.addressTypes || [], ver: v.versionTitleInHebrew || v.versionTitle, lic: v.license, cat: j.categories || [] };
}
const ENT = { nbsp: ' ', thinsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"' };
export const plain = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/&(\w+);/g, (m, k) => ENT[k] ?? ' ').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/\s*\{[פס]\}\s*/g, ' ').trim();
/** פריסת טווח פסוקים למפה "פרק:פסוק" ← טקסט */
export function verseMap(t, a) {
  const [c, v] = cv(a.b), [c2] = cv(a.e), o = {};
  const flat = x => Array.isArray(x) ? x.map(flat).filter(Boolean).join('\n') : plain(x);
  const chs = c === c2 ? [t] : t;
  chs.forEach((ch, i) => (Array.isArray(ch) ? ch : [ch]).forEach((x, k) => o[(c + i) + ':' + (k + (i ? 1 : v))] = flat(x)));
  return o;
}
/** הפיכת מבנה ספר מספריא לרשימת יחידות מעקב */
export function shapeToSecs(sh, daf) {
  const root = Array.isArray(sh) ? sh[0] : sh, out = [];
  const leaf = x => {
    if (Array.isArray(x.chapters) && x.chapters.some(c => c && c.title)) return x.chapters.forEach(leaf);
    if (!Array.isArray(x.chapters)) return out.push({ t: x.title, he: x.heTitle, n: 1, one: 1 });
    const len = x.chapters.map(c => Array.isArray(c) ? c.length : +c || 0); let e = len.length, s = 0;
    while (e && !len[e - 1]) e--; while (s < e && !len[s]) s++;
    if (e > s) out.push(daf ? { t: x.title, he: x.heTitle, daf: 1, s: Math.floor(s / 2) + 1, n: Math.floor((e - 1) / 2) - Math.floor(s / 2) + 1, a: e % 2 } : { t: x.title, he: x.heTitle, s: s + 1, n: e - s });
  };
  leaf(root); return out;
}
export const total = b => (b.secs || []).reduce((n, s) => n + s.n, 0);
export function unit(b, i) {
  let k = i;
  for (const s of b.secs) {
    if (k < s.n) {
      const n = (s.s || 1) + k, multi = b.secs.length > 1, short = s.one ? s.he : gem(n);
      const name = s.one ? s.he : (multi ? s.he.replace(b.he + ', ', '') + ' ' : '') + (s.daf ? 'דף' : b.unit) + ' ' + gem(n);
      return { i, n, short, name, sec: s, ref: !s.t ? '' : s.one ? s.t : s.daf ? `${s.t}.${n}a` + (s.a && k === s.n - 1 ? '' : `-${n}b`) : `${s.t}.${n}` };
    } k -= s.n;
  } return null;
}
// ספרים מובנים, לשימוש גם בלי רשת. לש״ס: הדף האחרון
const SH = 'Berakhot,ברכות,64|Shabbat,שבת,157|Eruvin,עירובין,105|Pesachim,פסחים,121|Yoma,יומא,88|Sukkah,סוכה,56|Beitzah,ביצה,40|Rosh Hashanah,ראש השנה,35|Taanit,תענית,31|Megillah,מגילה,32|Moed Katan,מועד קטן,29|Chagigah,חגיגה,27|Yevamot,יבמות,122|Ketubot,כתובות,112|Nedarim,נדרים,91|Nazir,נזיר,66|Sotah,סוטה,49|Gittin,גיטין,90|Kiddushin,קידושין,82|Bava Kamma,בבא קמא,119|Bava Metzia,בבא מציעא,119|Bava Batra,בבא בתרא,176|Sanhedrin,סנהדרין,113|Makkot,מכות,24|Shevuot,שבועות,49|Avodah Zarah,עבודה זרה,76|Horayot,הוריות,14|Zevachim,זבחים,120|Menachot,מנחות,110|Chullin,חולין,142|Bekhorot,בכורות,61|Arakhin,ערכין,34|Temurah,תמורה,34|Keritot,כריתות,28|Niddah,נדה,73';
const BK = 'Mesillat Yesharim,מסילת ישרים,פרק,26|Mishnah Berurah,משנה ברורה,סימן,697|Kitzur Shulchan Arukh,קיצור שולחן ערוך,סימן,221|Shulchan Arukh, Orach Chayim;שולחן ערוך, אורח חיים;סימן;697|Genesis,בראשית,פרק,50|Exodus,שמות,פרק,40|Leviticus,ויקרא,פרק,27|Numbers,במדבר,פרק,36|Deuteronomy,דברים,פרק,34|Joshua,יהושע,פרק,24|Judges,שופטים,פרק,21|Isaiah,ישעיהו,פרק,66|Psalms,תהילים,פרק,150|Proverbs,משלי,פרק,31|Pirkei Avot,פרקי אבות,פרק,6';
export const CATALOG = [...SH.split('|').map(x => { const [t, he, n] = x.split(','); return { key: t, he, unit: 'דף', secs: [{ t, he, daf: 1, s: 2, n: n - 1 }] } }),
  ...BK.split('|').map(x => { const [t, he, unit, n] = x.split(x.includes(';') ? ';' : ','); return { key: t, he, unit, secs: [{ t, he, s: 1, n: +n }] } })];
const nz = s => strip(s).replace(/["'׳״.,\-־]/g, '').replace(/\s+/g, ' ').trim();
export const norm = nz;
export async function findBooks(q) {
  const n = nz(q), loc = CATALOG.filter(b => nz(b.he).includes(n) || n.includes(nz(b.he))).map(b => ({ key: b.key, he: b.he }));
  let net = [], off = false;
  try { const j = await api('name/' + encodeURIComponent(q) + '?limit=8&type=ref'); net = (j.completion_objects || []).filter(o => o.type === 'ref').map(o => ({ key: o.key, he: o.title })) } catch { off = true }
  const seen = new Set(); const list = [...(net.length ? net : []), ...loc].filter(o => !seen.has(o.key) && seen.add(o.key)).slice(0, 8);
  return { list, off };
}
export async function makeBook(key, he) {
  let b;
  try {
    const [sh, nm] = await Promise.all([api('shape/' + enc(key)), api('name/' + encodeURIComponent(key))]);
    const secs = shapeToSecs(sh, (nm.sectionNames || [])[0] === 'Daf');
    if (!secs.length) throw Error();
    b = { he, unit: (nm.heSectionNames || [])[0] || (secs.length > 1 ? 'פרק' : 'יחידה'), secs };
  } catch { b = CATALOG.find(x => x.key === key); if (!b) throw Error('לא הצלחתי לטעון את מבנה הספר') }
  return put('books', { id: uid(), key, he, unit: b.unit, secs: b.secs.map(s => ({ ...s })), done: {}, added: dkey(new Date()) });
}

// ---------- הבנת דיבור ----------
const ONES = { אחד: 1, אחת: 1, ראשון: 1, ראשונה: 1, שני: 2, שתי: 2, שתיים: 2, שניים: 2, שניה: 2, שנייה: 2, שלוש: 3, שלושה: 3, שלישי: 3, שלישית: 3, ארבע: 4, ארבעה: 4, רביעי: 4, רביעית: 4, חמש: 5, חמישה: 5, חמישי: 5, חמישית: 5, שש: 6, שישה: 6, שישי: 6, שישית: 6, שבע: 7, שבעה: 7, שביעי: 7, שביעית: 7, שמונה: 8, שמיני: 8, תשע: 9, תשעה: 9, תשיעי: 9, עשר: 10, עשרה: 10, עשירי: 10, עשרים: 20, שלושים: 30, ארבעים: 40, חמישים: 50, שישים: 60, שבעים: 70, שמונים: 80, תשעים: 90, מאה: 100, מאתיים: 200 };
const GV = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90, ק: 100, ר: 200, ש: 300, ת: 400 };
export function numAt(tok, i) { // מחזיר [ערך, כמה מילים נצרכו]
  const w = (tok[i] || ''); if (/^\d+$/.test(w)) return [+w, 1];
  if (ONES[w]) {
    let n = ONES[w], k = 1;
    for (; tok[i + k]; k++) { const x = tok[i + k].replace(/^ו/, ''); if (x === 'עשרה' || x === 'עשר') { n += 10; continue } if (tok[i + k][0] === 'ו' && ONES[x] && ONES[x] < n) { n += ONES[x]; continue } if (n >= 100 && ONES[x] && ONES[x] < 100) { n += ONES[x]; continue } break }
    return [n, k];
  }
  if (/^[א-ת]{1,4}$/.test(w)) { const v = [...w].map(c => GV[c]); const s = v.reduce((a, b) => a + b, 0); const ok = v.every((x, j) => !j || x <= v[j - 1]); if (ok) return [s, 1] }
  return null;
}
export function minutes(s) {
  let m; if (/שלושת רבעי שעה/.test(s)) return 45; if (/שעתיים וחצי/.test(s)) return 150; if (/שעתיים/.test(s)) return 120; if (/שעה וחצי/.test(s)) return 90; if (/שעה ורבע/.test(s)) return 75; if (/חצי שעה/.test(s)) return 30; if (/רבע שעה/.test(s)) return 15;
  const t = s.split(' '), i = t.findIndex(x => /^דקו?ת$|^דקה$/.test(x)), h = t.indexOf('שעות');
  for (let j = 0; j < t.length; j++) if (/^ו/.test(t[j]) && ONES[t[j].slice(1)] && t[j - 1] === 'שעה') t[j] = t[j].slice(1);
  const hr = t.includes('שעה') && i > t.indexOf('שעה');
  const back = k => { for (let j = Math.max(0, k - 3); j < k; j++) { const n = numAt(t, j); if (n && j + n[1] === k) return n[0] } return 0 };
  m = (h > 0 ? back(h) * 60 : 0) + (i > 0 ? back(i) : 0) + (hr ? 60 : 0);
  if (h > 0 && t[h + 1] === 'וחצי') m += 30;
  return m || (/(^| )שעה( |$)/.test(s) ? 60 : 0);
}
export function parse(raw, books) {
  const s = nz(raw), t = s.split(' '); let m;
  if ((m = s.match(/^(?:אני רוצה |בבקשה )?(?:תוסיף|הוסף|הוסיף|להוסיף|תוסיפי|תפתח|פתח)(?: לי)?(?: את)?(?: ה?ספר)?(?: חדש)? (.+)$/)) && !/סימני/.test(s)) return { k: 'add', q: m[1].replace(/^(מסכת|ספר) /, '') };
  if (/מה.*(דף היומי|דף יומי)|^(ה)?דף (ה)?יומי$/.test(s)) return { k: 'daf' };
  if (/(מתי|מה|איזו).*(שקיעה|זריחה|הנץ|צאת|חצות|זמן|מנחה|פלג)/.test(s)) return { k: 'zman', q: s };
  if (/כמה.*(למדתי|הספקתי)|מה הספקתי|מה למדתי/.test(s)) return { k: 'sum', r: /היום/.test(s) ? 'day' : /חודש/.test(s) ? 'month' : /שנה/.test(s) ? 'year' : 'week' };
  const mins = minutes(s);
  const ks = /שני[יי]?ם מקרא/.test(s) ? null : /מקרא (ראשון|א|אחד)( |$)/.test(s) ? [0] : /מקרא (שני|ב)( |$)/.test(s) ? [1] : /תרגום/.test(s) ? [2] : null;
  if (ks && /עלי[יה]|פרשה|(תרגום|מקרא \S+)$/.test(s)) {
    const i = t.findIndex(x => /^ה?ב?עלי/.test(x)), n = i >= 0 ? numAt(t, i + 1) : null;
    return { k: 'smt', ks, a: i < 0 && /פרשה/.test(s) ? [1, 2, 3, 4, 5, 6, 7] : n && n[0] >= 1 && n[0] <= 7 ? [n[0]] : [], mins };
  }
  if (/שני[יי]?ם מקרא|שמות?ת|עלי[יה]|הפרשה/.test(s) && /מקרא|עלי|הפרשה/.test(s)) {
    if (/כל הפרשה|את הפרשה|סיימתי שני/.test(s) && !/עלי/.test(s)) return { k: 'smt', a: [1, 2, 3, 4, 5, 6, 7], mins };
    const i = t.findIndex(x => /^ה?עלי/.test(x)); let n = i >= 0 ? numAt(t.map(x => x.replace(/^ה(?=[א-ת]{4,})/, '')), i + 1) || numAt(t, i - 1) : null;
    if (n && n[0] >= 1 && n[0] <= 7) return { k: 'smt', a: [n[0]], mins };
    return { k: 'smt', a: [], mins };
  }
  const mark = /סימני/.test(s);
  if (mark || /(למדתי|סיימתי|גמרתי|עברתי|למדנו|סיימנו)/.test(s)) {
    const cand = books.map(b => ({ b, w: nz(b.he) })).filter(x => (' ' + s).includes(' ' + x.w) || (' ' + s).includes(' ב' + x.w)).sort((a, b) => b.w.length - a.w.length)[0];
    let from, to; const i = t.findIndex(x => /^ב?(דף|דפים|פרק|פרקים|סימן|סימנים|הלכה|הלכות|שער|יחידה|מזמור|עמוד)$/.test(x));
    if (i >= 0) { const a = numAt(t, i + 1); if (a) { from = to = a[0]; let j = i + 1 + a[1]; if (/^עד$/.test(t[j])) { if (/^(דף|פרק|סימן)$/.test(t[j + 1])) j++; const z = numAt(t, j + 1); if (z) to = z[0] } } }
    if (cand) return { k: mark ? 'mark' : 'learn', b: cand.b, from, to, mins };
    const q = s.replace(/.*?(למדתי|סיימתי|גמרתי|עברתי על|למדנו|סיימנו|סימנייה|סימניה)( את)? /, '').replace(/ ?(דף|דפים|פרק|פרקים|סימן|סימנים) .*$/, '').replace(/ ?(\S+ )?(דקות|שעה|שעות|שעתיים).*$/, '').replace(/^(מסכת|ספר|ב?מסכת|ב?ספר) /, '').trim();
    return { k: 'nobook', q, from, to, mins, mark };
  }
  return { k: 'search', q: s };
}

// ---------- פתיחת מקור לפי שם ----------
const PL_ = /^ו?[בהלמ]?(דף|פרק|סימן|סעיף|הלכה|מזמור|שער|משנה)$/, STOP = /^(עם|לי|לך|כל|גם|של|אם|לא|כן|מה|זה|עד|על|אל|או|הם|בו|לו|בה|אז|את)$/;
/** איזה פירוש ביקשו להציג ליד הטקסט */
export const withOf = s => { const n = nz(s), o = []; if (/פירוש|פרוש|ביאור|באור|מבואר|מוסבר|שטיינ?זלץ/.test(n)) o.push('stz'); if (/(^| )ו?ב?רשי( |$)|רש י/.test(n)) o.push('rashi'); if (/תוספות|תוספו/.test(n)) o.push('tos'); return o };
/** ספר מוכר ומקום בתוכו, בלי רשת: "מכות דף ה עמוד ב" */
export function locate(raw) {
  const s = ' ' + nz(raw) + ' '; let best;
  for (const b of CATALOG) { const m = new RegExp(' [ובלמ]{0,2}' + nz(b.he) + ' ').exec(s); if (m && (!best || nz(b.he).length > nz(best.b.he).length)) best = { b, r: s.slice(m.index + m[0].length).trim(), pre: s.slice(0, m.index) } }
  if (!best || /(רמבם|רמבן|הלכות|משנה|משנת|ירושלמי|תוספתא|טור|מדרש|ילקוט|ספורנו|רי[ף״]|מהרשא|מהרשל|חידושי|תרגום|זוהר|מאירי|ריטבא|רשבא|אור החיים|אבן עזרא)( על| למסכת| ל| ב)?( מסכת| ספר)? ?$/.test(best.pre)) return null; const { b } = best, t = best.r.split(' '), u = PL_.test(t[0]), k = u ? 1 : 0; if (u && b.unit === 'דף' && !/דף$/.test(t[0])) return null; if (!t[k] || STOP.test(t[k])) return null;
  let a = numAt(t, k), am = ''; if (!a || !u && t[k].length > 3 && !/^\d+$/.test(t[k]) && !ONES[t[k]]) return null;
  const x = t[k + a[1]] || '', y = t[k + a[1] + 1] || ''; if (/^ע[אב]$/.test(x)) am = x[1]; else if (x === 'עמוד') am = /^(א|ראשון|1)$/.test(y) ? 'א' : /^(ב|שני|2)$/.test(y) ? 'ב' : '';
  const q = b.secs[0], n = a[0]; if (n < q.s || n >= q.s + q.n) return { b, bad: `אין ${b.unit} ${gem(n)} ב${b.he}.` };
  return { b, i: n - q.s, unit: u, am, ref: b.unit === 'דף' ? am ? `${q.t} ${n}${am === 'א' ? 'a' : 'b'}` : `${q.t}.${n}a-${n}b` : `${q.t}.${n}`, n: `${b.he}, ${b.unit} ${gem(n)}${am ? ' ע״' + am : ''}` };
}
/** מראה מקום מלא מתוך ניסוח חופשי, דרך ספריא. ספר בלי מקום אינו מספיק */
export async function refOf(q) { try { const j = await api('name/' + encodeURIComponent(q.replace(/עמוד א'?(?= |$)/, 'ע"א').replace(/עמוד ב'?(?= |$)/, 'ע"ב')) + '?limit=1'); return j.is_ref && !j.is_book && j.ref && (j.sections?.length || j.is_node) ? j.ref : '' } catch { return '' } }

// ---------- קובץ יומן ----------
const icsT = (k, hm) => k + 'T' + hm.replace(':', '') + '00';
const fold = l => { const o = []; let c = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(c); c = ' '; n = 1 } c += ch; n += b } o.push(c); return o.join('\r\n') };
const ie = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
export function ics(name, evs, stamp = new Date()) {
  const dt = stamp.toISOString().replace(/[-:]|\.\d+/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sidrei Limud//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + ie(name), 'X-WR-TIMEZONE:Asia/Jerusalem',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Jerusalem', 'BEGIN:STANDARD', 'DTSTART:19701025T020000', 'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0200', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:19700327T020000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0300', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'BYSETPOS', 'END:DAYLIGHT', 'END:VTIMEZONE'].filter(x => x !== 'BYSETPOS');
  // בישראל שעון קיץ מתחיל ביום שישי שלפני יום ראשון האחרון של מרץ
  const di = L.findIndex(x => x.startsWith('RRULE:FREQ=YEARLY;BYMONTH=3')); L[di] = 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=FR;BYMONTHDAY=23,24,25,26,27,28,29';
  for (const e of evs) {
    L.push('BEGIN:VEVENT', 'UID:' + e.id + '@sidrei-limud', 'DTSTAMP:' + dt);
    if (e.time) { L.push('DTSTART;TZID=Asia/Jerusalem:' + icsT(e.day, e.time), 'DURATION:PT' + (e.mins || 15) + 'M') } else L.push('DTSTART;VALUE=DATE:' + e.day, 'DTEND;VALUE=DATE:' + dkey(addDays(kdate(e.day), 1)), 'TRANSP:TRANSPARENT');
    if (e.rule) L.push('RRULE:' + e.rule); if (e.ex?.length) L.push('EXDATE;TZID=Asia/Jerusalem:' + e.ex.map(k => icsT(k, e.time)).join(','));
    L.push('SUMMARY:' + ie(e.t)); if (e.d) L.push('DESCRIPTION:' + ie(e.d)); if (e.loc) L.push('LOCATION:' + ie(e.loc));
    if (e.time) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(e.t), 'TRIGGER:PT0M', 'END:VALARM');
    L.push('END:VEVENT');
  } L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
}
const holy = h => h.getDay() === 6 || (HebrewCalendar.getHolidaysOnDate(h, true) || []).some(e => e.getFlags() & flags.CHAG);
/** תזכורות שמו״ת: ערב שישי, סוף כל חודש עברי, ולקראת שמחת תורה */
export function smtReminders(hy, { from = 0, time = '20:30', week = true, month = true } = {}) {
  const c = cycle(hy), out = [], push = (h, id, t, d) => { while (holy(h) || holy(h.next()) && time > '15:00') h = h.prev(); if (h.abs() >= from) out.push({ id, day: dkey(h.greg()), time, t, d }) };
  if (week) for (const p of c) if (p.names[0] !== 'Vezot Haberakhah') push(new HDate(p.abs - 2), 'w-' + p.id, 'שניים מקרא ואחד תרגום: ' + p.he, 'מצווה מן המובחר להשלים קודם הסעודה בשבת (שו״ע או״ח רפ״ה, ד)');
  if (month) {
    let h = new HDate(1, months.CHESHVAN, hy);
    for (let g = 0; g < 14 && h.abs() + h.daysInMonth() < c[c.length - 1].abs; g++) {
      const last = new HDate(h.daysInMonth(), h.getMonth(), h.getFullYear()), list = c.filter(p => p.abs >= h.abs() - (g ? 0 : 31) && p.abs <= last.abs()).map(p => p.he);
      push(last, 'm-' + hy + '-' + g, 'השלמת שמו״ת לחודש ' + strip(h.render('he-x-NoNikud').replace(/^\S+ /, '').replace(/,? ?\d+$/, '')), 'פרשיות החודש: ' + list.join(', '));
      h = last.next();
    }
    push(new HDate(20, months.TISHREI, hy + 1), 'st-' + hy, 'שמו״ת: להשלים הכול עד שמחת תורה', 'וי״א עד שמיני עצרת, דהיינו בשמחת תורה, שאז משלימים הציבור (שו״ע או״ח רפ״ה, ד)');
  } return out;
}

// ---------- מפרשים ----------
const GRP = { Commentary: 'מפרשים', 'Quoting Commentary': 'מפרשים', Targum: 'תרגומים', Midrash: 'מדרש', Halakhah: 'הלכה', Musar: 'מוסר', Kabbalah: 'קבלה', Chasidut: 'חסידות', 'Jewish Thought': 'מחשבה', Responsa: 'שו״ת', Talmud: 'תלמוד', Mishnah: 'משנה', Tosefta: 'משנה', Tanakh: 'תנ״ך' };
const FIRST = ['רש"י', 'ביאור שטיינזלץ', 'תוספות', 'תרגום אונקלוס', 'רמב"ן', 'אבן עזרא', 'רשב"ם', 'ספורנו', 'אור החיים', 'כלי יקר', 'שפתי חכמים', 'ברטנורא', 'תוספות יום טוב', 'עיקר תוספות יום טוב', 'מצודת דוד', 'מצודת ציון', 'רדק', 'מלבי"ם', 'ריטב"א', 'מהרש"א - חידושי אגדות', 'מהרש"א - חידושי הלכות'];
const qn = s => s.replace(/[״“”]/g, '"').replace(/[׳’]/g, "'");
export async function links(ref) {
  const j = await api('links/' + enc(ref) + '?with_text=0'), m = new Map();
  for (const x of Array.isArray(j) ? j : []) {
    const g = /Commentary/.test(x.category) && x.type && x.type !== 'commentary' ? 'מביאים את הקטע' : GRP[x.category] || 'עוד', n = (x.collectiveTitle?.he || x.sourceHeRef || x.index_title || '').trim(); if (!n || !x.ref) continue;
    const k = g + '|' + n; (m.get(k) || m.set(k, { g, n, refs: [] }).get(k)).refs.push({ r: x.ref, h: x.sourceHeRef || n });
  }
  const pr = x => { const i = FIRST.indexOf(qn(x.n)); return i < 0 ? 99 : i }, go = [...Object.values(GRP), 'מביאים את הקטע', 'עוד'];
  return [...m.values()].sort((a, b) => go.indexOf(a.g) - go.indexOf(b.g) || pr(a) - pr(b) || a.n.localeCompare(b.n, 'he'));
}
/** מראה המקום של קטע בתוך טקסט שנטען. p הוא הנתיב שבונה flatText */
export function segRef(t, p) {
  const a = p.split('_').map(Number), b = t.ref.replace(/ \d+[ab]?(?::\d+)*(?:-[\d:ab]+)?$/, '');
  if (t.addr[0] === 'Talmud') a[0] = Math.ceil(a[0] / 2) + (a[0] % 2 ? 'a' : 'b');
  return a.length ? b + ' ' + a.join(':') : b;
}
/** שכבות שאפשר להציג מתחת לכל שורה, לפי סוג הספר */
export function layers(t) {
  const b = t.ref.replace(/ \d+[ab]?(?::\d+)*(?:-[\d:ab]+)?$/, ''), c = t.cat;
  if (c[0] === 'Talmud' && c[1] === 'Bavli' && c.length <= 3) return [['Steinsaltz on ' + b, 'ביאור שטיינזלץ', 'stz'], ['Rashi on ' + b, 'רש״י', 'rashi'], ['Tosafot on ' + b, 'תוספות', 'tos']];
  if (c[0] === 'Mishnah' && /^(Mishnah|Pirkei)/.test(b)) return [['Bartenura on ' + b, 'ברטנורא', 'bart'], ['Ikar Tosafot Yom Tov on ' + b, 'עיקר תוספות יום טוב', 'ityt']];
  if (c[0] === 'Tanakh' && ['Torah', 'Prophets', 'Writings'].includes(c[1]) && c.length <= 3) return [['Rashi on ' + b, 'רש״י', 'rashi'], ['Metzudat David on ' + b, 'מצודת דוד', 'mdavid'], ['Metzudat Zion on ' + b, 'מצודת ציון', 'mzion']].slice(0, c[1] === 'Torah' ? 1 : 3);
  return [];
}
/** ניקוי טקסט עם הדגשות: הכול כטקסט, רק הדגשה נשמרת בסימנים \u0001 ו־\u0002 */
export const plainB = s => plain(String(s ?? '').replace(/<(b|strong)\b[^>]*>/g, '\u0001').replace(/<\/(b|strong)>/g, '\u0002'));
