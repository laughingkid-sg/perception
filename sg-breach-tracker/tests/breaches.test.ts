import assert from 'node:assert/strict';
import test from 'node:test';
import {
  backToBack, breaches, causes, critical, dataTypes, daysBetween, daysSince, filterBreaches, longestStreak, updated, watchlist,
} from '../src/breaches.ts';

test('every breach is complete and sourced', () => {
  assert.equal(new Set(breaches.map((b) => b.slug)).size, breaches.length);
  for (const b of breaches) {
    assert.match(b.date, /^2026-\d\d-\d\d$/, b.name);
    assert.ok(b.date <= updated, `${b.name} is dated after the last update`);
    assert.ok(!b.discovered || b.discovered <= b.date, `${b.name} was disclosed before discovery`);
    assert.ok(b.count === null ? b.unit === null : b.count > 0 && b.unit, b.name);
    assert.ok(b.cause in causes, `${b.name}: ${b.cause}`);
    assert.equal(b.cause === 'vendor', b.vendor !== null, b.name);
    for (const type of b.data) assert.ok(type in dataTypes, `${b.name}: ${type}`);
    assert.ok(b.sources.length > 0, b.name);
    for (const source of b.sources) assert.match(source.url, /^https:\/\//, b.name);
  }
});

test('watchlist entries are not counted as breaches', () => {
  const names = new Set(breaches.map((b) => b.name));
  for (const item of watchlist) assert.ok(!names.has(item.name), item.name);
});

test('days roll over at midnight Singapore time', () => {
  assert.equal(daysBetween('2026-05-26', '2026-12-14'), 202);
  assert.equal(daysSince('2026-12-24', Date.parse('2026-12-24T23:59:00+08:00')), 0);
  assert.equal(daysSince('2026-12-24', Date.parse('2026-12-25T00:00:00+08:00')), 1);
  assert.equal(longestStreak([]), 0);
});

test('counts consecutive days with a disclosure', () => {
  const on = (...dates: string[]) => backToBack(dates.map((date) => ({ ...breaches[0], date })));
  assert.equal(on().days, 0);
  assert.deepEqual(on('2026-11-30', '2026-12-01', '2026-12-01', '2026-12-02', '2026-12-04'), {
    days: 3, from: '2026-11-30', to: '2026-12-02',
  });
  assert.equal(on('2026-01-01', '2026-01-02', '2026-03-01', '2026-03-02').to, '2026-03-02');
});

test('filters by name and industry, and sorts undisclosed counts last', () => {
  assert.deepEqual(filterBreaches(breaches, ' KOUFU ', '', 'date').map((b) => b.slug), ['koufu']);
  assert.ok(filterBreaches(breaches, '', 'Finance', 'name').every((b) => b.industry === 'Finance'));
  const byCount = filterBreaches(breaches, '', '', 'count');
  assert.equal(byCount[0].slug, 'changi-airport');
  assert.equal(byCount.at(-1)?.count, null);
});

test('critical entries match a tracked breach or carry their own source', () => {
  for (const entry of critical) {
    if (entry.breach === null) {
      assert.ok(!breaches.some((b) => b.name === entry.name), `${entry.name} should link to its breach`);
    } else {
      assert.ok(breaches.some((b) => b.slug === entry.breach), entry.breach);
    }
    assert.equal(entry.level === 'money', entry.loss !== undefined, `${entry.name}: loss is for money only`);
    assert.ok(entry.date <= updated, entry.name);
    assert.ok(entry.sources.length > 0, entry.name);
  }
  assert.equal(new Set(critical.map((entry) => entry.name)).size, critical.length);
});
