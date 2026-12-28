type StorageLike = Pick<Storage, 'getItem' | 'removeItem' | 'setItem'>;
type AppData = Record<string, string>;

const compoundSavesKey = 'compound-interest-planner:saves:v1';

/** Every browser storage key that holds someone's work, by application slug. */
export const storedKeys: Record<string, string[]> = {
  'compound-interest-calculator': ['compound-interest-planner:v1', compoundSavesKey],
  'housing-affordability-calculator': ['sg-housing-feasibility-v1'],
  'sg-electricity-savings-calculator': [
    'perception:electricity-savings:v2',
    'perception:electricity-savings:v1',
  ],
  'trading-course': [
    'us-markets-trading-lab-v1-reviewed',
    'us-markets-trading-lab-v1-last-lesson',
  ],
  'us-compensation-compare': ['sg-us-package-planner:v2'],
};

export interface Restore {
  /** A null value removes the key. */
  changes: [key: string, value: string | null][];
  exportedAt: string | null;
  /** Saved plans to add. Null when the backup replaces whole applications. */
  addedPlans: number | null;
  slugs: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}

function readApp(storage: StorageLike, slug: string): AppData {
  const data: AppData = {};
  for (const key of storedKeys[slug]) {
    const value = storage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return data;
}

export const appsWithData = (storage: StorageLike) =>
  Object.keys(storedKeys).filter((slug) => Object.keys(readApp(storage, slug)).length > 0);

export function createBackup(
  storage: StorageLike,
  slugs: string[],
  exportedAt = new Date().toISOString(),
) {
  const apps = Object.fromEntries(slugs.map((slug) => [slug, readApp(storage, slug)]));
  return JSON.stringify({ kind: 'perception-backup', version: 1, exportedAt, apps }, null, 2);
}

/** Reads the compound planner's own export and adds its plans to those already saved. */
function readPlanExport(file: Record<string, unknown>, storage: StorageLike): Restore | null {
  if (file.version !== 1 || !Array.isArray(file.records)) return null;
  const isPlan = (plan: unknown) =>
    isRecord(plan) &&
    isRecord(plan.data) &&
    ['id', 'name', 'createdAt', 'updatedAt'].every((field) => typeof plan[field] === 'string');
  if (file.records.length === 0 || !file.records.every(isPlan)) return null;

  const saved = parseJson(storage.getItem(compoundSavesKey));
  const current = isRecord(saved) ? saved.data : saved;
  const plans = Array.isArray(current) ? current : [];
  const ids = new Set(plans.map((plan) => plan?.id));
  const added = file.records.filter((plan) => !ids.has(plan.id));
  const value = { version: 1, savedAt: new Date().toISOString(), data: [...plans, ...added] };
  return {
    addedPlans: added.length,
    changes: added.length > 0 ? [[compoundSavesKey, JSON.stringify(value)]] : [],
    exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : null,
    slugs: ['compound-interest-calculator'],
  };
}

/** Returns null when the file is not a usable backup. Nothing is written. */
export function readBackup(text: string, storage: StorageLike): Restore | null {
  const file = parseJson(text);
  if (!isRecord(file)) return null;
  if (file.kind === 'compound-interest-planner-saves') return readPlanExport(file, storage);
  if (file.kind !== 'perception-backup' || file.version !== 1 || !isRecord(file.apps)) return null;

  const changes: Restore['changes'] = [];
  const slugs: string[] = [];
  for (const [slug, data] of Object.entries(file.apps)) {
    if (!Object.hasOwn(storedKeys, slug) || !isRecord(data)) continue;
    const keys = storedKeys[slug];
    if (!keys.some((key) => typeof data[key] === 'string')) continue;
    slugs.push(slug);
    for (const key of keys) {
      const value = data[key];
      changes.push([key, typeof value === 'string' ? value : null]);
    }
  }
  if (slugs.length === 0) return null;
  return {
    addedPlans: null,
    changes,
    exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : null,
    slugs,
  };
}

/** Writes every change, or puts the old values back and throws. */
export function applyRestore(storage: StorageLike, changes: Restore['changes']) {
  const previous = changes.map(([key]) => [key, storage.getItem(key)] as const);
  const write = (key: string, value: string | null) =>
    value === null ? storage.removeItem(key) : storage.setItem(key, value);
  try {
    for (const [key, value] of changes) write(key, value);
  } catch (error) {
    for (const [key] of previous) storage.removeItem(key);
    for (const [key, value] of previous) write(key, value);
    throw error;
  }
}
