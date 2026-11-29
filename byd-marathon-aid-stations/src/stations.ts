export const fuelLabels = {
  water: 'Water',
  isotonic: 'Isotonic',
  sugarDrinks: 'Sugar drinks',
  banana: 'Banana',
  gels: 'Gels',
  iceChips: 'Ice chips',
} as const;

export type Fuel = keyof typeof fuelLabels;

const stationRows: readonly [number, string, ...Exclude<Fuel, 'water'>[]][] = [
  [23, 'Bus Stop, Opp Nicoll Highway Station'],
  [46, 'Bus Stop, OUE Bayfront Collyer Quay'],
  [57, 'Anson Road, International Plaza', 'isotonic'],
  [70, 'Bus Stop, Cantonment Station Exit 4', 'sugarDrinks'],
  [94, 'West Coast Highway, After U-turn'],
  [117, 'Keppel Road, Aft Keppel Station Exit 2', 'isotonic'],
  [129, 'Anson Road, M Hotel Lay By', 'banana'],
  [154, 'Bus Stop, Bef Marina Gardens Dr', 'gels'],
  [178, 'GBB, Bay East – Lay By Grass Patch', 'isotonic'],
  [196, 'Marina East Drive, Opp Fort Road Carpark', 'sugarDrinks'],
  [220, 'ECP, Near Road Safety Park', 'banana', 'iceChips'],
  [237, 'ECP, Area C4', 'gels'],
  [257, 'ECP Bus Stop, Raintree Cove', 'isotonic'],
  [270, 'ECP, Carpark C1 (Parkland Green)', 'sugarDrinks'],
  [294, 'ECP Fort Road Exit', 'isotonic'],
  [318, 'Rhu Cross, Under Sheares Bridge', 'banana'],
  [340, 'Marina Barrage, Central Courtyard', 'isotonic'],
  [353, 'GBB, Meadows Carpark'],
  [362, 'Sheares Link and Sheares Avenue Junction', 'isotonic', 'sugarDrinks', 'gels'],
  [382, 'Republic Avenue, Opp Duck Tour Ramp', 'isotonic', 'iceChips'],
  [400, 'Bus Stop, Natl Stadium'],
  [410, 'Bus Stop, Kallang Squash Ctr'],
];

export const stations = stationRows.map(([distanceTenths, location, ...extras]) => ({
  distanceTenths,
  location,
  fuels: ['water', ...extras] as Fuel[],
}));

export const maxDistanceKm = 42;

export function clampDistance(kilometres: number) {
  return Math.max(0, Math.min(maxDistanceKm, kilometres));
}

export function findNextStation(kilometres: number, fuel: Fuel) {
  const currentTenths = kilometres * 10;
  const station = stations.find(
    ({ distanceTenths, fuels }) => distanceTenths > currentTenths && fuels.includes(fuel),
  );

  if (station) {
    return { ...station, remainingTenths: station.distanceTenths - currentTenths };
  }
}

export function toKilometres(distanceTenths: number) {
  return distanceTenths / 10;
}
