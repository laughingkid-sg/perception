import { maxDistanceKm } from './stations.ts';

export interface GelReminder {
  km: number;
  status: 'scheduled' | 'due' | 'acknowledged';
}

export function isReminderKilometre(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= maxDistanceKm;
}

export function loadGelReminders(value: unknown): GelReminder[] {
  if (!Array.isArray(value)) return [];

  const reminders = new Map<number, GelReminder>();
  for (const entry of value) {
    if (!entry || !isReminderKilometre(entry.km) || reminders.has(entry.km)) continue;
    const { km, status } = entry;
    if (status === 'scheduled' || status === 'due' || status === 'acknowledged') {
      reminders.set(km, { km, status });
    }
  }
  return [...reminders.values()].sort((first, second) => first.km - second.km);
}

export function advanceGelReminders(reminders: GelReminder[], previousKm: number, nextKm: number): GelReminder[] {
  if (nextKm <= previousKm) return reminders;
  return reminders.map((reminder) => (
    reminder.status === 'scheduled' && reminder.km > previousKm && reminder.km <= nextKm
      ? { ...reminder, status: 'due' }
      : reminder
  ));
}
