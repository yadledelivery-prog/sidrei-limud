// מונה שימוש: מספר מכשיר אקראי, סוג מכשיר וגרסה. שם נשלח רק אם המשתמש כתב אותו לצורך זה. בלי נתוני לימוד
export const URL_ = 'https://script.google.com/macros/s/AKfycbxE6RnY939vlBUNp7Szjp-FzZvOAmbKHa0HAHUdd77aNn0P2OR6mXkPi9St7Pa69E0/exec'; // כתובת הסקריפט count.gs. ריק: המונה כבוי. פעיל רק באתר החי, לא בבדיקות
export const VER = 'v28';
const L = localStorage, url = () => window.__cnt || (location.hostname.endsWith('.github.io') ? URL_ : ''), g = k => { try { return L.getItem(k) } catch { return null } }, s = (k, v) => { try { L.setItem(k, v) } catch { } };
export const can = () => !!url(), on = () => can() && g('sl-c0') !== '1', name = () => g('sl-cn') || '';
const alone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, dev = () => /android/i.test(navigator.userAgent) ? 'a' : /iphone|ipad/i.test(navigator.userAgent) ? 'i' : 'c';
const id = () => { let i = g('sl-ci'); if (!i) s('sl-ci', i = [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join('')); return i };
function send(e, o = {}) { if (!on()) return Promise.resolve(); return fetch(url(), { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ i: id(), e, d: dev(), v: VER, ...(alone() ? { s: 1 } : {}), ...o }) }) }
export const setOn = v => s('sl-c0', v ? '0' : '1');
export function setName(n) { n = n.trim().slice(0, 40); if (n === name()) return; s('sl-cn', n); return send('name', { n }).catch(() => s('sl-cn!', '1')) }
export async function open() { // פעם ביום
  if (!on()) return; const t = new Date().toDateString(), first = !g('sl-cd'); if (g('sl-cd') === t) return; try { await send(first ? 'first' : 'open', g('sl-cn!') ? { n: name() } : {}); s('sl-cd', t); s('sl-cn!', '') } catch { }
}
let errs = 0;
if (can()) { addEventListener('appinstalled', () => send('install').catch(() => { })); addEventListener('error', e => { if (errs++ < 2 && e.filename?.startsWith(location.origin)) send('error', { x: String(e.message).slice(0, 120) + ' @' + e.lineno }).catch(() => { }) }) }
