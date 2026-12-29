// הבנת בקשות על פגישות לימוד: קביעה, דחייה, ביטול ושיחה מרחוק
import { minutes, numAt } from './core.js';
const E = '(?=\\s|$)', HW = { אחת: 1, שתיים: 2, שתים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10, 'אחת עשרה': 11, 'שתים עשרה': 12, 'שתיים עשרה': 12 };
const HR = Object.keys(HW).sort((a, b) => b.length - a.length).join('|'), DW = { ראשון: 0, שני: 1, שלישי: 2, רביעי: 3, חמישי: 4, שישי: 5, שבת: 6, א: 0, ב: 1, ג: 2, ד: 3, ה: 4, ו: 5 }, DN = 'ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת';
const MO = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const AMT = `(?:חצי שעה|רבע שעה|שלושת רבעי שעה|שעתיים וחצי|שעתיים|שעה וחצי|שעה ורבע|(?:\\d+|[א-ת]+(?: ו?[א-ת]+)?) (?:דקות|שעות)|שעה(?! ?(?:\\d|(?:${HR})(?:\\s|$))))`;
const STOP = new RegExp(`\\s(?=(?:ב|ל)?יום${E}|(?:כל|ל?מחר|ל?מחרתיים|היום|הערב|הלילה|בשעה|לשעה|על|ללמוד|לומדים|מרחוק|פנים|בזום|בוויד|בוויד|בויד|בטלפון|בשיחה|למשך|בעוד|בבית|בכולל|בישיבה|אחרי|אחר|בבוקר|בערב|בלילה|בצהריים|קבוע|בקביעות|ה?שבוע|בשבוע|לשבוע|במוצ|למוצ|בימי|לימי|פעם|בבקשה|כי|שיהיה|\\d\\S*)|[בל] ?\\d|[בל](?:חצי|רבע|שעה|שעתיים|${HR}|${DN})${E}|ברבע)`);
export const clean = r => String(r).replace(/[\u0591-\u05C7]/g, '').replace(/["״'׳]/g, '').replace(/[־–]/g, '-').replace(/(^|\s)([בל])-?(?=\d)/g, '$1$2 ').replace(/-/g, ' ').replace(/[,!?]|\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const W = (l, s) => new RegExp(`(?:^|\\s)(?:${l})${E}`).test(s);
function clock(s) {
  let h, m = 0, x; const half = { וחצי: 30, ורבע: 15, ועשרים: 20, ועשר: 10, וארבעים: 40, 'וחמישים': 50 };
  if (x = s.match(/(?:^|\s)(\d{1,2}):(\d\d)(?!\d)/)) { h = +x[1]; m = +x[2] }
  else if (x = s.match(new RegExp(`רבע ל ?(\\d{1,2}|${HR})${E}`))) { h = (HW[x[1]] || +x[1]) - 1; m = 45 }
  else if (x = s.match(new RegExp(`(?:^|\\s)(?:בשעה|לשעה|[בל]) ?(\\d{1,2}|${HR})(?: (וחצי|ורבע|ועשרים|ועשר|וארבעים|וחמישים))?(?!\\d|[./]\\d| ?(?:דק|שעות|ימים|שבועות|(?:ב|ל)?(?:${MO.join('|')})))${E}`))) { h = HW[x[1]] || +x[1]; m = half[x[2]] || 0 }
  if (h == null || h > 23 || m > 59) return null;
  const eve = W('בערב|הערב|בלילה|הלילה|(?:ב|ל)?מוצאי שבת|(?:ב|ל)?מוצש', s), aft = W('אחרי הצהריים|אחר הצהריים|אחהצ|בצהריים', s), morn = W('בבוקר|לפנות בוקר|מחר בבוקר', s); let amb = false, nx = 0;
  if (eve && h === 12) { h = 0; nx = 1 } else if ((eve || aft) && h < 12) h += 12; else if (!morn && !x[0].includes(':0') && h >= 1 && h <= 6) h += 12; else if (!morn && h >= 7 && h <= 11) amb = true;
  return { h, m, amb, nx };
}
function day(s, now) { // [הפרש ימים, האם נאמר יום בשבוע]
  let x; const t = now.getDay();
  if (W('ל?מחרתיים', s)) return 2; if (W('ל?מחר', s)) return 1; if (W('היום|הערב|הלילה', s)) return 0;
  if (x = s.match(/(?:^|\s)[בל]? ?(\d{1,2})[./](\d{1,2})(?!\d|:)/)) return date(+x[1], +x[2], now);
  if (x = s.match(new RegExp(`(\\d{1,2}) [בל]?(${MO.join('|')})`))) return date(+x[1], MO.indexOf(x[2]) + 1, now);
  if (W('(?:ב|ל)?מוצאי שבת|(?:ב|ל)?מוצש', s)) return { w: 6 };
  if (x = s.match(new RegExp(`(?:^|\\s)(?:[בל]?יום (${DN}|[א-ו])|[בל](${DN}))${E}( הבא)?`))) { const w = DW[x[1] || x[2]]; return { w, nx: !!x[3] && w === t } }
  if (W('(?:ל|ב)?שבוע הבא|לשבוע הבא|בשבוע', s)) return 7;
  return null;
}
const date = (d, m, now) => { if (m < 1 || m > 12 || d < 1 || d > 31) return null; let y = now.getFullYear(), a = new Date(now.getFullYear(), now.getMonth(), now.getDate()), z = new Date(y, m - 1, d); if (z.getDate() !== d) return null; if (z < a) z = new Date(y + 1, m - 1, d); return Math.round((z - a) / 864e5) };
export function parse(raw, now = new Date()) {
  const s = clean(raw), meet = /חברות|פגישה|פגישת|לימוד|ללמוד|שיעור/.test(s); let x;
  const op = W('תבטלי?|בטלי?|לבטל|מבטלים|מבטל|ביטול', s) ? 'cancel' : W('תדחי?ה?|דחה|לדחות|תדחו|דוחים|תזיזי?|להזיז|תעבירי?|להעביר|תקדים|תקדימי|להקדים|דחייה', s) ? 'move' : W('תקבעי?|קבעי?|לקבוע|תזמני?|לתזמן|תתאמי?|לתאם|קבענו|קבעתי|נקבעה?', s) ? 'new' : W('תתקשרי?|להתקשר|(?:תפתחי?|תתחילי?|לפתוח|להתחיל) שיחה|שיחה|שיחת וידאו', s) && /(?:^|\s)(?:עם|ל[א-ת])/.test(s) ? 'call' : '';
  if (!op) return null; const w0 = (x = s.match(/(?:^|\s)עם (.+)$/)) ? (' ' + x[1]).split(STOP).map(y => y.trim()).filter(Boolean)[0] || '' : op === 'call' && (x = s.match(/(?:תתקשרי?|להתקשר|שיחה) ל([א-ת].*)$/)) ? x[1].split(STOP)[0].trim() : '';
  const who = w0.split(/\s(?:ו(?!ייס|יצמן|יזל|ולף|ינ|יינ)(?=[א-ת]{2})|ועם )/).map(n => n.trim().slice(0, 60)).filter(n => n && !/^\d/.test(n)); if (!meet && !who.length) return null;
  const o = { op, who, meet, s }, d = day(s, now), c = clock(s); let days = [];
  if (op === 'new') {
    if (W('כל|בימי|ימי|קבוע|קבועה|בקביעות', s) && !/כל הפרק|כל הספר/.test(s)) { days = [...s.matchAll(new RegExp(`(?:^|\\s)(?:ו|ב|ול)?(${DN})${E}`, 'g'))].map(y => DW[y[1]]); if (!days.length) { if (d?.w != null) days = [d.w]; else if (/כל יום/.test(s)) days = [0, 1, 2, 3, 4, 5]; else if (/כל ערב/.test(s)) days = [0, 1, 2, 3, 4] } days = [...new Set(days)].sort() }
    const du = s.match(new RegExp(`(?:^|\\s)(?:למשך|במשך|של|ל) ?(${AMT})`)); o.m = du ? Math.max(5, Math.min(480, minutes(du[1]) || 60)) : 60; o.days = days;
    o.w = /מרחוק|בזום|בוו?יד|בטלפון|בשיחה/.test(s) ? 'meet' : 'phys'; o.l = (x = s.match(new RegExp(`(?:^|\\s)ב((?:בית (?:ה?מדרש|ה?כנסת)|כולל|ישיבה)(?: [א-ת]+)?)`))) ? x[1].replace(/ (?:ביום|יום|מחר|היום|בשעה|כל|עם|על|למשך|בבוקר|בערב|לשעה)$/, '') : ''; o.on = (x = s.match(/(?:^|\s)(?:על|ללמוד|לומדים|נלמד) (?!עם)(?:את )?(?:מסכת |ספר )?(.+)$/)) ? x[1].split(new RegExp(STOP.source + '|\\sעם ')).filter(Boolean)[0].trim() : '';
  }
  if (x = s.match(new RegExp(`(?:^|\\s)(בעוד|ב) ?(${AMT}|שבוע|יומיים|(?:\\d+|[א-ת]+) ימים)${E}`))) { const y = x[2], n = /ימים$/.test(y) ? numAt(y.split(' '), 0)?.[0] : 0, mm = y === 'שבוע' ? 10080 : y === 'יומיים' ? 2880 : n ? n * 1440 : minutes(y); if (mm && (op === 'move' || x[1] === 'בעוד') && !(c && op === 'move' && mm < 1440)) o.delta = W('תקדים|תקדימי|להקדים', s) ? -mm : mm }
  o.d = d; o.c = c; return o;
}
/** הזמן שנאמר, במילישניות. old: הפגישה שמזיזים. null: חסר מידע */
export function when(o, now = new Date(), old) {
  const b = new Date(old ?? now); if (o.delta && !(o.d != null && o.c)) { if (old) { const t = new Date(old + o.delta * 6e4); if (o.delta % 1440 === 0) return +new Date(b.getFullYear(), b.getMonth(), b.getDate() + o.delta / 1440, o.c?.h ?? b.getHours(), o.c?.m ?? b.getMinutes()); return +t } const t = +now + o.delta * 6e4; if (o.delta < 1440) return Math.ceil(t / 3e5) * 3e5; if (!o.c) return null; const q = new Date(t); return +new Date(q.getFullYear(), q.getMonth(), q.getDate(), o.c.h, o.c.m) }
  if (o.d == null && !o.c || !old && !o.c) return null; let { h, m, nx = 0 } = o.c || { h: b.getHours(), m: b.getMinutes() };
  const at = n => { const q = o.d == null && old ? b : now; return +new Date(q.getFullYear(), q.getMonth(), q.getDate() + n + nx, h, m) };
  if (o.d == null) { const t = at(0); return t > now || old ? t : at(1) } if (typeof o.d === 'number') return at(o.d);
  const n = (o.d.w - now.getDay() + 7) % 7, t = at(n); return t <= now || o.d.nx ? at(n + 7) : t;
}
