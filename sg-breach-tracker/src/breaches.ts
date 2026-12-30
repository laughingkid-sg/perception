import source from '../data/breaches.json' with { type: 'json' };

export const causes = {
  vendor: 'A supplier was breached',
  flaw: 'Flaw or exposed system',
  credentials: 'Stolen login',
  ransomware: 'Ransomware',
  human: 'Human error',
  unknown: 'Not stated',
} as const;

export const dataTypes = {
  name: 'Name',
  contact: 'Email or phone',
  nric: 'NRIC, FIN or other ID',
  passport: 'Passport details',
  dob: 'Date of birth',
  address: 'Home address',
  financial: 'Financial details',
  health: 'Health-related details',
  orders: 'Orders and purchases',
  travel: 'Travel bookings',
  vehicle: 'Vehicle details',
  credentials: 'Encrypted passwords',
  work: 'HR and payroll records',
} as const;

export interface Source {
  name: string;
  url: string;
}

export interface Breach {
  slug: string;
  name: string;
  /** When the breach was disclosed, not when it happened. */
  date: string;
  discovered: string | null;
  industry: string;
  /** null when no overall figure was given. */
  count: number | null;
  unit: string | null;
  cause: keyof typeof causes;
  vendor: string | null;
  data: (keyof typeof dataTypes)[];
  summary: string;
  quip: string | null;
  /** A linked source quotes the organisation saying it takes this seriously. */
  seriously: boolean;
  sources: Source[];
}

/** What was done after the attackers got in, worst first. */
export const levels = {
  money: { rank: 4, name: 'Money taken', test: 'Money or something worth money left people’s accounts.' },
  system: { rank: 3, name: 'System misused', test: 'Attackers used the system itself, or locked its owner out of it.' },
  data: { rank: 2, name: 'Data misused', test: 'Stolen data was published or used to target people.' },
} as const;
export type Level = keyof typeof levels;

interface CriticalEntry {
  level: Level;
  /** Slug of the matching breach, or null when personal data exposure is unconfirmed. */
  breach: string | null;
  name?: string;
  date?: string;
  /** In S$. Only for the money level; null when the value was not given. */
  loss?: number | null;
  headline: string;
  summary: string;
  status: string;
  quip?: string;
  sources?: Source[];
}

export type SortKey = 'date' | 'count' | 'name';

const sorters: Record<SortKey, (a: Breach, b: Breach) => number> = {
  date: (a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name),
  count: (a, b) => (b.count ?? -1) - (a.count ?? -1) || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
};

export const breaches = (source.breaches as Breach[]).toSorted(sorters.date);
export const { fines, updated, watchlist } = source;

export const critical = (source.critical as CriticalEntry[])
  .map((entry) => {
    const breach = breaches.find((b) => b.slug === entry.breach);
    const { name, date, sources } = { ...breach, ...entry };
    if (!name || !date || !sources) throw new Error(`Incomplete critical entry: ${entry.headline}`);
    return { ...entry, name, date, sources };
  })
  .toSorted((a, b) => b.date.localeCompare(a.date));
export type Critical = (typeof critical)[number];
export const criticalFor = (breach: Breach) => critical.find((entry) => entry.breach === breach.slug);

/** Days since the epoch at midnight Singapore time. */
const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00+08:00`) / 864e5;
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
export const daysSince = (iso: string, now = Date.now()) =>
  Math.max(0, Math.floor(now / 864e5 - dayNumber(iso)));

/** The longest run of consecutive days with a disclosure. Ties go to the latest run. */
export function backToBack(list: Breach[]) {
  let best = { days: 0, from: '', to: '' };
  let run = best;
  for (const date of [...new Set(list.map((b) => b.date))].sort()) {
    run = run.days && daysBetween(run.to, date) === 1
      ? { days: run.days + 1, from: run.from, to: date }
      : { days: 1, from: date, to: date };
    if (run.days >= best.days) best = run;
  }
  return best;
}

export const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const totalExposed = (list: Breach[]) =>
  list.reduce((total, breach) => total + (breach.count ?? 0), 0);

export function filterBreaches(list: Breach[], search: string, industry: string, sort: SortKey) {
  const term = search.trim().toLowerCase();
  return list
    .filter((b) => b.name.toLowerCase().includes(term) && (!industry || b.industry === industry))
    .toSorted(sorters[sort]);
}

export function groupBreaches<K extends string>(list: Breach[], keys: (breach: Breach) => K[]) {
  const groups = new Map<K, Breach[]>();
  for (const breach of list) {
    for (const key of keys(breach)) groups.set(key, [...(groups.get(key) ?? []), breach]);
  }
  return [...groups].sort(
    ([a, x], [b, y]) => y.length - x.length || totalExposed(y) - totalExposed(x) || a.localeCompare(b),
  );
}

export function longestStreak(list: Breach[]) {
  const dates = [...new Set(list.map((b) => b.date))].sort();
  return Math.max(0, ...dates.slice(1).map((date, index) => daysBetween(dates[index], date)));
}
