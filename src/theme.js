// עיצובים: כל ערך הוא [בהיר, כהה]
export const COL = {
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
export function vars(c, b) { const t = COL[c] || COL.wine, g = (BG[b] || BG.plain).bg; return Object.entries({ bg: g, wine: t.wine, acc: t.acc, fill: t.fill, tint: t.tint, line: t.line, arc: t.arc, arcl: t.arcl }).map(([k, v]) => `--${k}:${ld(v)}`).join(';') }
export const head = (c, dark) => (COL[c] || COL.wine).wine[dark ? 1 : 0];
