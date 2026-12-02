// Adds one cycle to js/prompts-data.js (above the "Add future cycles" marker), touching nothing else.
// Usage: node tools/add-prompt.js <data.json> [prompts-data.js path]
// data.json: { month:'2026-12', monthLabel:'December 2026', cycleNumber:6, type, text, revealAt, deadline,
//   resultsRevealAt, formLink? }  (dates are UTC ISO strings, computed upstream for 7pm ET)
const fs = require('fs');
const path = require('path');

const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const file = process.argv[3] || path.join(__dirname, '..', 'js', 'prompts-data.js');
let src = fs.readFileSync(file, 'utf8');

if (!/^\d{4}-\d{2}$/.test(data.month)) throw new Error(`Bad month "${data.month}"`);
for (const k of ['revealAt', 'deadline', 'resultsRevealAt']) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/.test(data[k] || '')) throw new Error(`Bad ${k}: ${data[k]}`);
}
if (src.includes(`month:           ${q(data.monthLabel)}`) || src.includes(`'${data.monthLabel}',`)) {
  throw new Error(`A cycle for ${data.monthLabel} already exists in prompts-data.js`);
}
const marker = '  // Add future cycles below this line:';
const at = src.indexOf(marker);
if (at < 0) throw new Error('Could not find the "Add future cycles" marker');

const num = String(data.cycleNumber).padStart(2, '0');
const lines = [
  '  {',
  `    cycle:           ${q(`${data.monthLabel} | Cycle ${num}`)},`,
  `    month:           ${q(data.monthLabel)},`,
  `    revealAt:        ${q(data.revealAt)},   // ${data.revealLabel || '7th, 7pm ET'}`,
  `    deadline:        ${q(data.deadline)},   // 14th, 7pm ET`,
  `    resultsRevealAt: ${q(data.resultsRevealAt)},   // 22nd, 12pm ET`,
  `    text:            ${q(data.text)},`,
  `    type:            ${q(data.type)},`,
  `    image:           ${q(`img/prompts/${data.month}.jpg`)},`,
  `    winnerImage:     null,`,
];
if (data.formLink) lines.push(`    formLink:        ${q(data.formLink)},`);
lines.push('    winners: {', '      first:  null,', '      second: null,', '      third:  null,', '    },', '  },', '');
src = src.slice(0, at) + lines.join('\n') + '\n' + src.slice(at);
fs.writeFileSync(file, src);
console.log('Added', data.monthLabel, 'to', file);
