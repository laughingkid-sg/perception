import assert from 'node:assert/strict';
import test from 'node:test';
import { applyRestore, appsWithData, createBackup, readBackup } from '../src/backup.ts';

const housing = 'sg-housing-feasibility-v1';
const plans = 'compound-interest-planner:saves:v1';
const electricityV1 = 'perception:electricity-savings:v1';
const electricityV2 = 'perception:electricity-savings:v2';

function memoryStorage(initial: Record<string, string> = {}, failOn?: string) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    removeItem: (key: string) => void items.delete(key),
    setItem: (key: string, value: string) => {
      if (value === failOn) throw new Error('Quota exceeded');
      items.set(key, value);
    },
  };
}

const plan = (id: string) => ({ id, name: id, createdAt: 'a', updatedAt: 'b', data: {} });

test('a backup restores the same data into an empty browser', () => {
  const original = { [housing]: '{"settings":1}', 'us-markets-trading-lab-v1-last-lesson': 'lesson-04' };
  const source = memoryStorage({ ...original, 'something-else': 'private' });
  const backup = createBackup(source, appsWithData(source));
  assert.ok(!backup.includes('something-else'));

  const target = memoryStorage();
  const restore = readBackup(backup, target);
  assert.deepEqual(restore?.slugs, ['housing-affordability-calculator', 'trading-course']);
  applyRestore(target, restore!.changes);
  assert.deepEqual(Object.fromEntries(target.items), original);
});

test('restoring one app removes its newer keys and leaves other apps alone', () => {
  const backup = createBackup(memoryStorage({ [electricityV1]: 'old' }), ['sg-electricity-savings-calculator']);
  const target = memoryStorage({ [electricityV2]: 'new', [housing]: 'keep' });
  applyRestore(target, readBackup(backup, target)!.changes);
  assert.deepEqual(Object.fromEntries(target.items), { [electricityV1]: 'old', [housing]: 'keep' });
});

test('rejects files that are not backups and ignores unknown keys', () => {
  const storage = memoryStorage();
  for (const text of ['nope', '[]', '{}', '{"kind":"perception-backup","version":2,"apps":{}}']) {
    assert.equal(readBackup(text, storage), null);
  }
  const apps = { constructor: { a: 'b' }, 'trading-course': { evil: 'x' } };
  assert.equal(readBackup(JSON.stringify({ kind: 'perception-backup', version: 1, apps }), storage), null);
});

test('adds plans from a compound planner export without duplicates', () => {
  const storage = memoryStorage({ [plans]: JSON.stringify({ version: 1, savedAt: 'x', data: [plan('one')] }) });
  const file = { kind: 'compound-interest-planner-saves', version: 1, records: [plan('one'), plan('two')] };
  const restore = readBackup(JSON.stringify(file), storage)!;
  assert.equal(restore.addedPlans, 1);
  applyRestore(storage, restore.changes);
  const saved = JSON.parse(storage.getItem(plans)!);
  assert.deepEqual(saved.data.map((item: { id: string }) => item.id), ['one', 'two']);
});

test('puts the old data back when the browser refuses a write', () => {
  const storage = memoryStorage({ [housing]: 'old' }, 'too big');
  assert.throws(() => applyRestore(storage, [[housing, 'new'], [plans, 'too big']]));
  assert.deepEqual(Object.fromEntries(storage.items), { [housing]: 'old' });
});
