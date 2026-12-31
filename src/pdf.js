// ספרים מקובצי PDF. הקובץ נשמר רק במכשיר (IndexedDB) ולא עולה לשום מקום. הספרייה pdf.js נטענת רק כשפותחים קובץ
const DIR = new URL('pdf-4.10.38/', document.baseURI).href; let lib, db, cur = null;
const load = () => lib ??= import(DIR + 'pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = DIR + 'pdf.worker.min.mjs'; return m }).catch(e => { lib = null; throw Error('כדי לפתוח PDF בפעם הראשונה צריך חיבור לאינטרנט.') });
const base = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('sl-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error) } });
async function tx(mode, fn) { const d = await base(); return new Promise((ok, no) => { const t = d.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || r.error) }) }
export async function save(id, file, cover) {
  navigator.storage?.persist?.().catch(() => { });
  try { await tx('readwrite', s => s.put({ b: new Blob([file], { type: 'application/pdf' }), at: Date.now(), ...(cover ? { c: cover } : {}) }, id)) } catch (e) { throw Error(e?.name === 'QuotaExceededError' ? 'אין מספיק מקום פנוי בטלפון לקובץ הזה.' : 'הקובץ לא נשמר. אפשר לנסות שוב.') }
}
export const file = id => tx('readonly', s => s.get(id)).then(x => x?.b).catch(() => null);
/** מחיקת קבצים של ספרים שהוסרו. קובץ מהיממה האחרונה נשאר, למקרה של ביטול */
export async function sweep(keep) { try { const k = await tx('readonly', s => s.getAllKeys()); for (const id of k) if (!keep.has(id)) { const x = await tx('readonly', s => s.get(id)); if (x.at < Date.now() - 864e5) await tx('readwrite', s => s.delete(id)) } } catch { } }
/** פתיחה בקריאת חלקים מהקובץ, כדי שגם ספר סרוק גדול לא ימלא את הזיכרון */
export async function read(f) {
  const m = await load(), t = new m.PDFDataRangeTransport(f.size, null); t.requestDataRange = (a, b) => f.slice(a, b).arrayBuffer().then(x => t.onDataRange(a, new Uint8Array(x)));
  try { return await m.getDocument({ range: t, disableAutoFetch: true, disableStream: true, isEvalSupported: false, standardFontDataUrl: DIR + 'fonts/', cMapUrl: DIR + 'cmaps/', cMapPacked: true }).promise } catch (e) { throw Error(e.name === 'PasswordException' ? 'הקובץ נעול בסיסמה. צריך גרסה בלי סיסמה.' : 'זה לא קובץ PDF תקין.') }
}
export async function doc(id) { if (cur?.id === id) return cur.d; const f = await file(id); if (!f) return null; const d = await read(f); cur?.d.destroy(); cur = { id, d }; return d }
/** עמוד מוכן לתצוגה: נכנס כולו לתוך W על H, ומצויר ברזולוציה של הגדלה q */
export async function page(d, n, W, H, q = 1) {
  const p = await d.getPage(n), v1 = p.getViewport({ scale: 1 }), k = Math.min(W / v1.width, H / v1.height), w = Math.round(v1.width * k), h = Math.round(v1.height * k); let s = k * Math.min(devicePixelRatio || 1, 3) * q; const area = v1.width * v1.height * s * s; if (area > 14e6) s *= Math.sqrt(14e6 / area);
  const v = p.getViewport({ scale: s }), cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height); cv.style.cssText = 'width:100%;height:100%'; await p.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: v }).promise; return { cv, w, h };
}
async function small(d, n, w) { const p = await d.getPage(n), v = p.getViewport({ scale: w / p.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = w; c.height = Math.min(Math.round(v.height), w * 3); await p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: v }).promise; const u = c.toDataURL('image/jpeg', .75); c.width = 0; return u }
/** תמונות קטנות, אחת בכל פעם. הבקשה האחרונה קודמת, כי היא מה שנמצא עכשיו על המסך */
const TH = new Map(), Q = []; let tdoc, busy = 0;
export function thumb(d, n) { if (tdoc !== d) { tdoc = d; TH.clear(); Q.length = 0 } let t = TH.get(n); if (!t) { t = {}; t.p = new Promise((ok, no) => { t.ok = ok; t.no = no }); TH.set(n, t); t.p.catch(() => TH.delete(n)); Q.push([d, n, t]); pump() } else { const i = Q.findIndex(q => q[2] === t); if (i >= 0) Q.push(...Q.splice(i, 1)) } return t.p }
async function pump() { if (busy) return; busy = 1; while (Q.length) { const [d, n, t] = Q.pop(); try { t.ok(await small(d, n, 150)) } catch (e) { t.no(e) } } busy = 0 }
/** כריכה: העמוד הראשון של הקובץ. נשמרת לצד הקובץ */
export const front = d => small(d, 1, 260).catch(() => '');
export async function cover(id) { const x = await tx('readonly', s => s.get(id)).catch(() => null); if (!x) return ''; if (x.c) return x.c; const d = await read(x.b), c = await front(d); d.destroy(); if (c) await tx('readwrite', s => s.put({ ...x, c }, id)).catch(() => { }); return c }
/** תוכן העניינים שבתוך הקובץ, אם יש: [שם, עמוד בקובץ, עומק] */
export async function toc(d) {
  const o = [], walk = async (l, k) => { for (const x of l || []) { if (o.length >= 400) return; try { const t = typeof x.dest === 'string' ? await d.getDestination(x.dest) : x.dest; if (t?.[0] != null) o.push([String(x.title || '').trim() || '…', (typeof t[0] === 'object' ? await d.getPageIndex(t[0]) : t[0]) + 1, k]) } catch { } if (k < 2) await walk(x.items, k + 1) } };
  await walk(await d.getOutline().catch(() => null), 0); return o;
}
/** תמונת העמוד בשביל העוזר */
export function shot(cv) { const k = Math.min(1, 1500 / Math.max(cv.width, cv.height)), c = document.createElement('canvas'); c.width = cv.width * k; c.height = cv.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8).split(',')[1] }
