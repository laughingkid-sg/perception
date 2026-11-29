import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceGelReminders, isReminderKilometre, loadGelReminders } from '../src/gel-reminders.ts';

test('only new reminders crossed on a forward distance change become due', () => {
  const reminders = [
    { km: 2, status: 'acknowledged' },
    { km: 3, status: 'scheduled' },
    { km: 4, status: 'scheduled' },
  ] as const;
  assert.deepEqual(advanceGelReminders([...reminders], 2, 3), [
    reminders[0], { km: 3, status: 'due' }, reminders[2],
  ]);
  assert.deepEqual(advanceGelReminders([...reminders], 3, 2), reminders);
  assert.deepEqual(advanceGelReminders([...reminders], 1, 2), reminders);
});

test('restores due reminders while rejecting invalid and duplicate saved entries', () => {
  assert.deepEqual(loadGelReminders(undefined), []);
  assert.deepEqual(loadGelReminders([
    { km: 42, status: 'scheduled' },
    { km: 4, status: 'due' },
    { km: 4, status: 'scheduled' },
    { km: 43, status: 'scheduled' },
    { km: 2, status: 'unknown' },
  ]), [
    { km: 4, status: 'due' },
    { km: 42, status: 'scheduled' },
  ]);
  assert.equal(isReminderKilometre(0), true);
  assert.equal(isReminderKilometre(2.5), false);
});
