/** סדרי לימוד: סנכרון האפליקציה לגיליון.
 * התקנה: 1) הרצת הפונקציה "התקנה". 2) פריסה חדשה > אפליקציית אינטרנט > הפעלה בתור: אני > גישה: כל אחד.
 * הקוד בלשונית "הגדרות" משמש מפתח. מי שאין לו הקוד לא מקבל ולא משנה נתונים. */
const TYPES = ['books', 'logs', 'smt', 'marks', 'sets'], DB = 'מאגר';

function התקנה() {
  const ss = SpreadsheetApp.getActive(), p = PropertiesService.getScriptProperties();
  p.setProperty('SHEET', ss.getId());
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid().replace(/-/g, '').slice(0, 24));
  ss.getSheetByName('הגדרות').getRange('B2').setNumberFormat('@').setValue(p.getProperty('KEY'));
  let db = ss.getSheetByName(DB); if (!db) { db = ss.insertSheet(DB); db.appendRow(['סוג', 'מזהה', 'עודכן', 'נתונים']) } db.hideSheet();
}
function doGet() { return out({ ok: false, error: 'הכתובת פעילה. משתמשים בה מתוך האפליקציה.' }) }
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const p = PropertiesService.getScriptProperties(), q = JSON.parse(e.postData.contents);
    if (!p.getProperty('KEY') || q.key !== p.getProperty('KEY')) return out({ ok: false, error: 'קוד החיבור שגוי' });
    if (!Array.isArray(q.rows) || q.rows.length > 20000) return out({ ok: false, error: 'בקשה לא תקינה' });
    lock.waitLock(25000);
    const ss = SpreadsheetApp.openById(p.getProperty('SHEET')), db = ss.getSheetByName(DB), map = {};
    if (db.getLastRow() > 1) db.getRange(2, 1, db.getLastRow() - 1, 4).getValues().forEach(r => map[r[0] + '|' + r[1]] = r);
    let ch = false;
    q.rows.forEach(r => { if (TYPES.indexOf(r.t) < 0 || !/^[\w-]{1,80}$/.test(r.id) || String(r.j).length > 49000) return; const k = r.t + '|' + r.id; if (!map[k] || Number(map[k][2]) < Number(r.u)) { JSON.parse(r.j); map[k] = [r.t, r.id, Number(r.u), r.j]; ch = true } });
    const all = Object.keys(map).map(k => map[k]);
    if (ch) { const n = db.getMaxRows(); if (n < all.length + 1) db.insertRowsAfter(n, all.length + 1 - n); if (all.length) db.getRange(2, 1, all.length, 4).setValues(all); views(ss, all) }
    return out({ ok: true, rows: all.map(r => ({ t: r[0], id: r[1], u: r[2], j: r[3] })) });
  } catch (x) { return out({ ok: false, error: String(x.message || x) }) } finally { lock.releaseLock() }
}
function views(ss, all) {
  const of = t => all.filter(r => r[0] === t).map(r => JSON.parse(r[3])).filter(o => !o.del), day = k => k ? new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), 12) : '';
  const books = of('books'), name = {}; books.forEach(b => name[b.id] = b.he);
  put(ss, 'ספרים', books.map(b => { const n = Object.keys(b.done || {}).length, t = (b.secs || []).reduce((a, s) => a + s.n, 0); return [b.he, b.unit, n, t, t ? n / t : 0, day(b.added), day(b.fin)] }), 7);
  put(ss, 'יומן לימוד', of('logs').sort((a, b) => b.d.localeCompare(a.d) || b.at - a.at).map(l => [day(l.d), l.t, l.s ? 'שניים מקרא' : l.b ? (name[l.b] || 'ספר') : l.dy ? 'לימוד יומי' : 'כללי', l.n || 0, l.m || 0, l.note || '']), 6);
  put(ss, 'שניים מקרא', of('smt').map(p => [String(p.id).split('_')[0], p.he, (p.a || []).length, (p.a || []).length === 7 ? 'הושלם' : 'בלימוד', day(p.d)]), 5);
  put(ss, 'סימניות', of('marks').sort((a, b) => b.at - a.at).map(m => [m.t, m.note || '', m.r || '', new Date(m.at)]), 4);
}
const safe = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
function put(ss, n, rows, w) { const s = ss.getSheetByName(n); if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, w).clearContent(); if (!rows.length) return; const m = s.getMaxRows(); if (m < rows.length + 1) s.insertRowsAfter(m, rows.length + 1 - m); s.getRange(2, 1, rows.length, w).setValues(rows.map(r => r.map(safe))) }
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
