// עיצובים: כל ערך הוא [בהיר, כהה]
export const DEF = 'wine', NEW = 'bm'; // DEF: מי שלא בחר. NEW: מה שמסומן בהתקנה ראשונה
export const COL = {
  // ערכות נושא מלאות. הכללים שלהן ב־style.css. sh: רדיוס הסמלים בתצוגה
  bm: { n: 'בית מדרש', skin: 1, sh: [8, 8], bg: ['#faf3e5', '#211916'], wine: ['#571b29', '#39131e'], acc: ['#742b36', '#f0ce8a'], fill: ['#702535', '#793042'], tint: ['#eee1ca', '#30241f'], line: ['#d8c29d', '#594333'], arc: ['#8a4b4c', '#8a4b4c'], arcl: ['#f5d99c', '#f5d99c'] },
  emerald: { art: 1, n: 'אמרלד וזהב', skin: 1, sh: [7, 7], bg: ['#faf3e5', '#211916'], wine: ['#124b43', '#092e2b'], acc: ['#1b5b4d', '#f0ce8a'], fill: ['#14594d', '#246e5d'], tint: ['#eee1ca', '#30241f'], line: ['#d8c29d', '#594333'], arc: ['#38796c', '#38796c'], arcl: ['#f5d99c', '#f5d99c'] },
  sapphire: { art: 1, n: 'ספיר וזהב', skin: 1, sh: [6, 5], bg: ['#faf3e5', '#211916'], wine: ['#163a63', '#101f3d'], acc: ['#24517c', '#f0ce8a'], fill: ['#214d7b', '#315d8e'], tint: ['#eee1ca', '#30241f'], line: ['#d8c29d', '#594333'], arc: ['#466d97', '#466d97'], arcl: ['#f5d99c', '#f5d99c'] },
  olive: { art: 1, n: 'אבן ירושלמית', skin: 1, sh: [4, 4], bg: ['#f7eddb', '#242319'], wine: ['#4b492b', '#302e1c'], acc: ['#555328', '#f0ce8a'], fill: ['#56552b', '#686235'], tint: ['#e9ddbf', '#302d21'], line: ['#d4c4a5', '#5b5036'], arc: ['#77754a', '#77754a'], arcl: ['#f5d99c', '#f5d99c'] },
  wine: { n: 'בורדו', wine: ['#6b1a2c', '#4c1220'], acc: ['#7a1f33', '#f09aa9'], fill: ['#7a1f33', '#a33a50'], tint: ['#f6e9e6', '#26191a'], line: ['#e2d0cb', '#43302f'], arc: ['#8c3347', '#8c3347'], arcl: ['#f0c3bd', '#f0c3bd'] },
  navy: { n: 'כחול', wine: ['#1c3557', '#12233d'], acc: ['#1d4a80', '#9cc4f0'], fill: ['#1f4e86', '#2c5f9e'], tint: ['#e8eef6', '#172131'], line: ['#c9d5e4', '#2e3f57'], arc: ['#3a659a', '#2f5688'], arcl: ['#bcd4ef', '#a6c4e6'] },
  forest: { n: 'ירוק', wine: ['#1f4a36', '#123024'], acc: ['#1f5a40', '#9ad6b4'], fill: ['#23694a', '#2b7050'], tint: ['#e7f1ea', '#16231c'], line: ['#c6dccd', '#2c4537'], arc: ['#3d7d5f', '#336b50'], arcl: ['#bfe3cf', '#a5d3ba'] },
  gold: { n: 'חום זהב', wine: ['#5a3d12', '#38260b'], acc: ['#70490c', '#ecc67e'], fill: ['#7a5010', '#80561a'], tint: ['#f5eddd', '#251d10'], line: ['#e0d0b2', '#463920'], arc: ['#93702f', '#7c5d26'], arcl: ['#f0d9a6', '#e6cb92'] },
  purple: { n: 'סגול', wine: ['#43245c', '#2a163b'], acc: ['#5b2f80', '#d3b1f0'], fill: ['#633590', '#6c3f97'], tint: ['#f1eaf6', '#211829'], line: ['#dccce6', '#41304f'], arc: ['#7b4f9f', '#66408a'], arcl: ['#dcc3ef', '#ccb0e2'] },
  slate: { n: 'אפור', wine: ['#2f3640', '#1c2128'], acc: ['#3a4656', '#bcc8d8'], fill: ['#46566a', '#4f6077'], tint: ['#edf0f3', '#1e232a'], line: ['#d0d6dd', '#3a424d'], arc: ['#5d6c80', '#4d5b6e'], arcl: ['#cdd8e6', '#b6c3d4'] },
};
export const BG = { plain: { n: 'חלק', bg: ['#ffffff', '#141113'] }, parch: { n: 'קלף', bg: ['#fbf5e6', '#1c1710'] }, cool: { n: 'קריר', bg: ['#f3f6fa', '#10151c'] }, deep: { n: 'שחור מלא', bg: ['#ffffff', '#000000'] } };
export const MODE = { auto: 'לפי הטלפון', light: 'בהיר', dark: 'כהה' };
const ld = v => `light-dark(${v[0]},${v[1]})`;
export function vars(c, b) { const t = COL[c] || COL[DEF], g = t.bg || (BG[b] || BG.plain).bg; return Object.entries({ bg: g, wine: t.wine, acc: t.acc, fill: t.fill, tint: t.tint, line: t.line, arc: t.arc, arcl: t.arcl }).map(([k, v]) => `--${k}:${ld(v)}`).join(';') }
export const head = (c, dark) => (COL[c] || COL[DEF]).wine[dark ? 1 : 0];
export const skin = c => !!(COL[c] || COL[DEF]).skin;
const pick = f => Object.fromEntries(Object.entries(COL).filter(([, v]) => !!v.skin === f));
export const SKINS = pick(true), PLAIN = pick(false);
// תצוגה קטנה של ערכה: כותרת, קשת היום ועיגולים
export function mini(k) {
  const c = COL[k], [rx, ry] = c.sh, a = c.art, sat = (x, y) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="${rx}" ry="${ry}" fill="${a ? '#fbecca' : c.tint[0]}" stroke="${a ? '#d6af69' : '#ac8244'}"${a ? ' stroke-width="1.5"' : ''}/>`;
  return `<svg viewBox="0 0 120 92" aria-hidden="true"><rect width="120" height="92" fill="${a ? c.wine[0] : c.bg[0]}"/><rect width="120" height="34" fill="${c.wine[0]}"/><path d="M34 ${a ? 18 : 28}Q60 ${a ? 0 : 2} 86 ${a ? 18 : 28}Z" fill="${c.arc[0]}"/><path d="M34 ${a ? 18 : 28}Q60 ${a ? 0 : 2} 86 ${a ? 18 : 28}" fill="none" stroke="${c.arcl[0]}" stroke-width="1.5"/><circle cx="68" cy="${a ? 10 : 16}" r="3" fill="#ffd36b"/>${a ? `<image href="art-${k}.jpg" y="22" width="120" height="17" preserveAspectRatio="xMidYMid slice"/><path d="M0 22H120" stroke="#b68b4f"/>` : ''}<path d="M0 ${a ? 39 : 34}H120" stroke="#b68b4f" stroke-width="1.5"/>${[[24, 53], [24, 77], [96, 53], [96, 77]].map(q => sat(...q)).join('')}<circle cx="60" cy="65" r="19" fill="${c.fill[0]}" stroke="#d2a75b" stroke-width="2"/><path d="M50 62H70M54 69H66" stroke="#ffe0a0" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}
