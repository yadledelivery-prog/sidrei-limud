// גיליון אישי לכל משתמש: כניסה עם Google, והרשאה רק לקובץ שהאפליקציה יוצרת (drive.file). אין שרת באמצע
export const CLIENT = '127815394798-ph3e5f7ej7v2rjd6504jd8cfmnjnrse5.apps.googleusercontent.com'; // מזהה ציבורי, לא סוד
const SCOPE = 'https://www.googleapis.com/auth/drive.file', DB = 'מאגר', SH = 'https://sheets.googleapis.com/v4/spreadsheets', DR = 'https://www.googleapis.com/drive/v3/files';
const TYPES = ['books', 'logs', 'smt', 'marks', 'sets'], TABS = [['ספרים', ['ספר', 'יחידה', 'נלמדו', 'סך הכול', 'נוסף', 'הסתיים']], ['יומן לימוד', ['תאריך', 'מה נלמד', 'יחידות', 'דקות', 'הערה']], ['שניים מקרא', ['שנה', 'פרשה', 'עליות שהושלמו', 'מצב', 'תאריך']], ['סימניות', ['מקום', 'הערה', 'מראה מקום', 'נשמר']], [DB, ['סוג', 'מזהה', 'עודכן', 'נתונים']]];
export const client = () => CLIENT || window.__gcid || '';
const K = 'sl-g', load = () => { try { return JSON.parse(localStorage.getItem(K)) || {} } catch { return {} } }; let G = load();
const keep = o => { G = { ...G, ...o }; localStorage.setItem(K, JSON.stringify(G)) };
export const on = () => !!(client() && G.on), live = () => on() && G.t && G.x > Date.now() + 60000, mail = () => G.mail || '', sheetUrl = () => G.id ? 'https://docs.google.com/spreadsheets/d/' + G.id : '';
let lib; export const ready = () => lib ||= window.google?.accounts?.oauth2 ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'https://accounts.google.com/gsi/client'; e.onload = ok; e.onerror = () => { lib = null; no(Error('אין חיבור ל־Google')) }; document.head.append(e) });
/** חייב לרוץ מתוך נגיעה, אחרת הדפדפן חוסם את חלון הכניסה */
export async function login() {
  await ready();
  const r = await new Promise((ok, no) => google.accounts.oauth2.initTokenClient({ client_id: client(), scope: SCOPE, prompt: G.on ? '' : 'select_account', ...(G.mail ? { login_hint: G.mail } : {}), callback: ok, error_callback: e => no(Error(e?.type === 'popup_failed_to_open' ? 'חלון הכניסה נחסם. צריך לאשר חלונות קופצים לאתר.' : 'הכניסה לא הושלמה')) }).requestAccessToken());
  if (r.error || !r.access_token) throw Error('הכניסה לא הושלמה'); if (!String(r.scope || '').includes('drive.file')) throw Error('כדי לשמור גיליון צריך לסמן את האישור לקבצים של האפליקציה');
  const t = r.access_token, x = Date.now() + (+r.expires_in || 3600) * 1000; let m = ''; try { m = (await (await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', { headers: { Authorization: 'Bearer ' + t } })).json()).user?.emailAddress || '' } catch { }
  keep({ on: 1, t, x, ...(m && G.mail && m !== G.mail ? { id: '' } : {}), mail: m || G.mail || '' });
}
export function logout() { const t = G.t; G = {}; localStorage.removeItem(K); if (t) ready().then(() => google.accounts.oauth2.revoke(t, () => { })).catch(() => { }) }
async function api(u, m, b) {
  const r = await fetch(u, { method: m || 'GET', headers: { Authorization: 'Bearer ' + G.t, ...(b ? { 'Content-Type': 'application/json' } : {}) }, ...(b ? { body: JSON.stringify(b) } : {}) });
  if (r.ok) return r.json(); if (r.status === 401) { keep({ t: '', x: 0 }); throw Error('הכניסה פגה') } const e = Error(r.status === 429 ? 'Google מבקשת להאט. ננסה שוב בעוד רגע.' : 'Google החזירה שגיאה ' + r.status); e.s = r.status; throw e;
}
async function file() {
  if (G.id) return G.id;
  const l = await api(DR + '?' + new URLSearchParams({ q: "appProperties has { key='sidreilimud' and value='1' } and trashed=false", orderBy: 'createdTime', fields: 'files(id)' })); if (l.files?.[0]) { keep({ id: l.files[0].id }); return G.id }
  const s = await api(SH, 'POST', { properties: { title: 'סדרי לימוד - הנתונים שלי', locale: 'iw', timeZone: 'Asia/Jerusalem' }, sheets: TABS.map(([title, h], i) => ({ properties: { sheetId: i + 1, title, rightToLeft: true, hidden: title === DB, gridProperties: { rowCount: 1000, columnCount: h.length, frozenRowCount: 1 } }, data: [{ rowData: [{ values: h.map(x => ({ userEnteredValue: { stringValue: x }, userEnteredFormat: { textFormat: { bold: true } } })) }] }] })) });
  await api(DR + '/' + s.spreadsheetId, 'PATCH', { appProperties: { sidreilimud: '1' } }); keep({ id: s.spreadsheetId }); return G.id;
}
const R = (n, a) => `'${n}'!${a}`;
/** מיזוג לפי הרשומה החדשה ביותר. merge מקבל את שורות הגיליון, rows מחזיר את המצב המקומי אחריו */
export async function sync({ merge, rows }) {
  let id = await file(), d; const read = () => api(`${SH}/${id}/values/${encodeURIComponent(R(DB, 'A2:D'))}?valueRenderOption=UNFORMATTED_VALUE`);
  try { d = await read(); if (G.chk !== today()) { const f = await api(DR + '/' + id + '?fields=trashed'); keep({ chk: today() }); if (f.trashed) throw Object.assign(Error(), { s: 404 }) } } catch (e) { if (e.s !== 404) throw e; keep({ id: '' }); id = await file(); d = await read() }
  const V = d.values || [], at = {}; V.forEach((r, i) => { const k = r[0] + '|' + r[1]; if (r[0] && (!at[k] || +V[at[k] - 2][2] < +r[2])) at[k] = i + 2 });
  const n = merge(V.filter(r => r[3]).map(r => ({ t: r[0], id: r[1], u: +r[2], j: String(r[3]) }))), L = rows().filter(r => TYPES.includes(r.t) && r.j.length < 49000), up = [], add = [];
  for (const r of L) { const i = at[r.t + '|' + r.id], v = [r.t, r.id, r.u, r.j]; if (!i) add.push(v); else if (+V[i - 2][2] < r.u) up.push({ range: R(DB, `A${i}:D${i}`), values: [v] }) }
  if (up.length) await api(`${SH}/${id}/values:batchUpdate`, 'POST', { valueInputOption: 'RAW', data: up });
  if (add.length) await api(`${SH}/${id}/values/${encodeURIComponent(R(DB, 'A1:D1'))}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, 'POST', { values: add });
  if (up.length || add.length || !G.vw) { const data = views(L); await api(`${SH}/${id}/values:batchClear`, 'POST', { ranges: data.map(x => R(x.n, 'A2:Z')) }); await api(`${SH}/${id}/values:batchUpdate`, 'POST', { valueInputOption: 'RAW', data: data.filter(x => x.v.length).map(x => ({ range: R(x.n, 'A2'), values: x.v })) }); keep({ vw: 1 }) }
  return n;
}
const today = () => new Date().toDateString(), day = k => k ? `${k.slice(6, 8)}/${k.slice(4, 6)}/${k.slice(0, 4)}` : '';
function views(L) {
  const of = t => L.filter(r => r.t === t).map(r => JSON.parse(r.j)).filter(o => !o.del);
  return [{ n: 'ספרים', v: of('books').map(b => [b.he, b.unit, Object.keys(b.done || {}).length, (b.secs || []).reduce((a, s) => a + s.n, 0), day(b.added), day(b.fin)]) },
    { n: 'יומן לימוד', v: of('logs').sort((a, b) => String(b.d).localeCompare(a.d) || b.at - a.at).map(l => [day(l.d), l.t || '', l.n || 0, l.m || 0, l.note || '']) },
    { n: 'שניים מקרא', v: of('smt').map(p => [String(p.id).split('_')[0], p.he || '', (p.a || []).length, (p.a || []).length === 7 ? 'הושלם' : 'בלימוד', day(p.d)]) },
    { n: 'סימניות', v: of('marks').sort((a, b) => b.at - a.at).map(m => [m.t || '', m.note || '', m.r || '', new Date(m.at).toLocaleDateString('he-IL')]) }];
}
