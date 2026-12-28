import * as C from './src/core.js'; import { writeFileSync } from 'node:fs';
const t = new Date(), y = C.cycleYear(new C.HDate(t)); let ev = [], df = [];
for (let i = 0; i < 4; i++) ev.push(...C.smtReminders(y + i, { from: new C.HDate(t).abs() }));
writeFileSync('public/shnayim-mikra.ics', C.ics('שניים מקרא ואחד תרגום', ev));
console.log(ev.length, 'events');
