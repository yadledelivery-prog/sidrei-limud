/** סדרי לימוד: מונה שימוש. מקבל מספר מכשיר אקראי, סוג מכשיר, גרסה, ושם רק אם המשתמש בחר לכתוב אותו.
 * התקנה: גיליון חדש > תוספים > Apps Script > הדבקה > פריסה > אפליקציית אינטרנט > הפעלה בתור: אני > גישה: כל אחד.
 * @OnlyCurrentDoc */
const U = 'משתמשים', L = 'יומן', S = 'סיכום', M = 'הצעות והערות', MH = ['זמן', 'ההודעה', 'לתשובה', 'שם', 'סוג', 'גרסה', 'מכשיר', 'קוד'], EV = { open: 'פתיחה', first: 'פעם ראשונה', install: 'התקנה', name: 'כתב שם', error: 'תקלה' }, DEV = { a: 'אנדרואיד', i: 'אייפון', c: 'מחשב' };
function sh(n, h, i) { const ss = SpreadsheetApp.getActive(); let s = ss.getSheetByName(n); if (!s) { s = ss.insertSheet(n, i); s.setRightToLeft(true); if (h) { s.getRange(1, 1, s.getMaxRows(), h.length).setNumberFormat('@'); s.appendRow(h); s.setFrozenRows(1); s.getRange(1, 1, 1, h.length).setFontWeight('bold') } } return s }
function clean(x, n) { return String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').replace(/^[=+\-@\s]+/, '').slice(0, n) }
/** הודעה מגיעה בחלקים ממוספרים, מהסוף להתחלה. מחברים אותם לשורה אחת בלשונית משלהם */
function msg(t, who, name, dev, ver, x) {
  const p = /^הודעה (\w{2,3}) \d+\/\d+: ([\s\S]*)$/.exec(x); if (!p) return false;
  const s = sh(M, MH, 0), n = Math.min(30, s.getLastRow() - 1), old = n > 0 ? s.getRange(2, 1, n, 8).getValues().map(r => r.map(String)) : [], k = old.findIndex(r => r[7] === p[1] && r[6] === who);
  const all = p[2] + (k < 0 ? '' : old[k][1] + (old[k][2] ? ' | לתשובה: ' + old[k][2] : '')), c = all.split(' | לתשובה: '), safe = v => String(v).replace(/^[=+\-@]+/, '').slice(0, 1100), row = [t, safe(c[0]), safe(c.slice(1).join(' ')), name, dev, ver, who, p[1]];
  if (k < 0) s.insertRowBefore(2); s.getRange(k < 0 ? 2 : k + 2, 1, 1, 8).setNumberFormat('@').setFontWeight('normal').setValues([row]); if (k < 0) { s.setColumnWidth(2, 460); s.getRange(2, 2).setWrap(true) } return true;
}
/** פעם אחת: העברת הודעות ישנות מהיומן */
function moveOld(lg) { const n = lg.getLastRow() - 1; if (n < 1) return; const a = lg.getRange(2, 1, n, 7).getValues().map(r => r.map(String)); for (let i = n - 1; i >= 0; i--) msg(a[i][0], a[i][1], a[i][2], a[i][4], a[i][5], a[i][6]); for (let i = n - 1; i >= 0; i--) if (/^הודעה \w{2,3} \d+\/\d+: /.test(a[i][6])) lg.deleteRow(i + 2) }
function doGet() { return ContentService.createTextOutput('ok') }
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e.postData || e.postData.length > 1500) return doGet(); const q = JSON.parse(e.postData.contents);
    if (!/^[a-z0-9]{8,40}$/.test(q.i) || !EV[q.e]) return doGet(); lock.waitLock(20000);
    const us = sh(U, ['מכשיר', 'שם', 'פעם ראשונה', 'פעם אחרונה', 'ימים פעילים', 'הותקן', 'סוג', 'גרסה'], 0), lg = sh(L, ['זמן', 'מכשיר', 'שם', 'מה קרה', 'סוג', 'גרסה', 'פרטים'], 1);
    const now = new Date(), f = d => Utilities.formatDate(d, 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm'), t = f(now), day = t.slice(0, 10), n = us.getLastRow() - 1, all = n > 0 ? us.getRange(2, 1, n, 8).getValues().map(r => r.map(String)) : [];
    let k = all.findIndex(r => r[0] === q.i); if (k < 0) { if (all.length >= 20000) return doGet(); all.push([q.i, '', t, '', '0', '', '', '']); k = all.length - 1 }
    const r = all[k]; if (r[3].slice(0, 10) !== day) r[4] = String(Number(r[4]) + 1); r[3] = t; if ('n' in q) r[1] = clean(q.n, 40); if (q.s || q.e === 'install') r[5] = r[5] || day; r[6] = DEV[q.d] || ''; r[7] = clean(q.v, 12);
    us.getRange(k + 2, 1, 1, 8).setValues([r]);
    if (!SpreadsheetApp.getActive().getSheetByName(M)) { sh(M, MH, 0); moveOld(lg) }
    if (!(q.e === 'error' && msg(t, q.i.slice(0, 6), r[1], r[6], r[7], clean(q.x, 160)))) { lg.insertRowBefore(2); lg.getRange(2, 1, 1, 7).setNumberFormat('@').setFontWeight('normal').setValues([[t, q.i.slice(0, 6), r[1], EV[q.e], r[6], r[7], clean(q.x, 160)]]); if (lg.getLastRow() > 5000) lg.deleteRows(4501, lg.getLastRow() - 4500) }
    const ago = x => f(new Date(now - x * 864e5)).slice(0, 10), act = x => all.filter(r => r[3].slice(0, 10) >= ago(x)).length, sm = sh(S, null, 0);
    sm.getRange(1, 1, 9, 2).setValues([['סיכום שימוש', ''], ['מכשירים שפתחו את האפליקציה', all.length], ['התקינו במסך הבית', all.filter(r => r[5]).length], ['כתבו את שמם', all.filter(r => r[1]).length], ['פעילים היום', act(0)], ['פעילים ב־7 ימים', act(6)], ['פעילים ב־30 יום', act(29)], ['חזרו ביותר מיום אחד', all.filter(r => Number(r[4]) > 1).length], ['עודכן', t]]);
  } catch (x) { console.error(x) } finally { lock.releaseLock() }
  return doGet();
}
