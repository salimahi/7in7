// Regression: the late-entry window is 7pm ET on the 7th -> 7pm ET on the 14th,
// not the whole calendar days. (Dec 2026 is EST, UTC-5.)
const test = require('node:test');
const assert = require('node:assert');
const { resolveStart } = require('../lib/plans');

const at = (iso) => resolveStart(new Date(iso), 'current');

test('before the 7th: current month, no late window', () => {
  const r = at('2026-12-06T12:00:00Z');
  assert.strictEqual(r.lateWindow, false);
  assert.strictEqual(r.start.month, 12);
});

test('7th before 7pm ET is NOT late entry (prompt has not dropped)', () => {
  for (const t of ['2026-12-07T05:00:00Z', '2026-12-07T20:44:00Z', '2026-12-07T23:59:00Z']) {
    const r = at(t);
    assert.strictEqual(r.lateWindow, false, t);
    assert.strictEqual(r.lateCurrent, false, t);
    assert.strictEqual(r.start.month, 12, t);
  }
});

test('7th from 7pm ET through 14th before 7pm ET is the late window', () => {
  for (const t of ['2026-12-08T00:00:00Z', '2026-12-10T15:00:00Z', '2026-12-14T23:59:00Z']) {
    const r = at(t);
    assert.strictEqual(r.lateWindow, true, t);
    assert.strictEqual(r.lateCurrent, true, t);
  }
});

test('14th from 7pm ET onward the cycle is closed: next month, no late entry', () => {
  for (const t of ['2026-12-15T00:00:00Z', '2026-12-20T12:00:00Z']) {
    const r = at(t);
    assert.strictEqual(r.lateWindow, false, t);
    assert.strictEqual(r.start.year, 2027, t);
    assert.strictEqual(r.start.month, 1, t);
  }
});

test('daylight time: drop is 23:00Z in July', () => {
  assert.strictEqual(at('2026-07-07T22:59:00Z').lateWindow, false);
  assert.strictEqual(at('2026-07-07T23:00:00Z').lateWindow, true);
});
