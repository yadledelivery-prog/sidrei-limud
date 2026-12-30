// ספרים מקובצי PDF. הקובץ נשמר רק במכשיר (IndexedDB) ולא עולה לשום מקום. הספרייה pdf.js נטענת רק כשפותחים קובץ
const DIR = new URL('pdf-4.10.38/', document.baseURI).href; let lib, db, cur = null;
const load = () => lib ??= import(DIR + 'pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = DIR + 'pdf.worker.min.mjs'; return m }).catch(e => { lib = null; throw Error('כדי לפתוח PDF בפעם הראשונה צריך חיבור לאינטרנט.') });
const base = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('sl-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error) } });
async function tx(mode, fn) { const d = await base(); return new Promise((ok, no) => { const t = d.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || r.error) }) }
export async function save(id, file) {
  navigator.storage?.persist?.().catch(() => { });
  try { await tx('readwrite', s => s.put({ b: new Blob([file], { type: 'application/pdf' }), at: Date.now() }, id)) } catch (e) { throw Error(e?.name === 'QuotaExceededError' ? 'אין מספיק מקום פנוי בטלפון לקובץ הזה.' : 'הקובץ לא נשמר. אפשר לנסות שוב.') }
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
let task = null;
/** ציור עמוד לתוך canvas, ברוחב נתון בפיקסלים של המסך */
export async function draw(d, n, cv, w) {
  const p = await d.getPage(n), v1 = p.getViewport({ scale: 1 }), dpr = Math.min(devicePixelRatio || 1, 3); let s = w / v1.width * dpr; const area = v1.width * v1.height * s * s; if (area > 14e6) s *= Math.sqrt(14e6 / area);
  const v = p.getViewport({ scale: s }); task?.cancel(); cv.width = Math.round(v.width); cv.height = Math.round(v.height); cv.style.width = w + 'px'; cv.style.height = Math.round(w * v1.height / v1.width) + 'px';
  task = p.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: v }); try { await task.promise; return true } catch (e) { if (e.name === 'RenderingCancelledException') return false; throw e } finally { p.cleanup() }
}
/** תמונת העמוד בשביל העוזר */
export function shot(cv) { const k = Math.min(1, 1500 / Math.max(cv.width, cv.height)), c = document.createElement('canvas'); c.width = cv.width * k; c.height = cv.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8).split(',')[1] }
