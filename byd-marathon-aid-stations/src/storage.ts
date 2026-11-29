import { clampDistance, fuelLabels, stations, type Fuel } from './stations';
import { loadGelReminders, type GelReminder } from './gel-reminders';

type View = 'stations' | 'distance' | 'details' | 'reminders';
export type FuelFilter = Fuel | 'all';

export interface Preferences {
  view: View;
  stationIndex: number;
  distanceKm: number;
  detailsFuel: FuelFilter;
  reminders: GelReminder[];
}

const storageKey = 'perception:byd-marathon-aid-stations:v1';

const defaults: Preferences = {
  view: 'stations',
  stationIndex: 0,
  distanceKm: 0,
  detailsFuel: 'water',
  reminders: [],
};

export function loadPreferences(): Preferences {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null');
    if (!saved) return defaults;

    return {
      view: saved.view === 'distance' || saved.view === 'details' || saved.view === 'reminders' ? saved.view : defaults.view,
      stationIndex: Number.isInteger(saved.stationIndex)
        && saved.stationIndex >= 0
        && saved.stationIndex < stations.length ? saved.stationIndex : defaults.stationIndex,
      distanceKm: Number.isInteger(saved.distanceKm) ? clampDistance(saved.distanceKm) : defaults.distanceKm,
      detailsFuel: saved.detailsFuel === 'all'
        || (typeof saved.detailsFuel === 'string' && Object.hasOwn(fuelLabels, saved.detailsFuel))
          ? saved.detailsFuel
          : defaults.detailsFuel,
      reminders: loadGelReminders(saved.reminders),
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(preferences: Preferences) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    // The guide still works in memory when browser storage is unavailable.
  }
}
