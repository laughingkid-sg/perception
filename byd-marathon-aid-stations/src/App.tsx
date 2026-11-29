import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Banana, CupSoda, Droplet, FlaskConical, MapPin, Minus, Plus, Route, Snowflake, Zap,
} from 'lucide-react';
import { loadPreferences, savePreferences, type Preferences } from './storage';
import { clampDistance, findNextStation, fuelLabels, maxDistanceKm, stations, toKilometres, type Fuel } from './stations';

const fuelIcons = {
  water: Droplet,
  isotonic: Zap,
  sugarDrinks: CupSoda,
  banana: Banana,
  gels: FlaskConical,
  iceChips: Snowflake,
};

const fuelTypes = Object.keys(fuelLabels) as Fuel[];

function FuelLabel({ fuel }: { fuel: Fuel }) {
  const Icon = fuelIcons[fuel];
  return <><Icon size={19} aria-hidden="true" />{fuelLabels[fuel]}</>;
}

function Stations({ index, onChange }: { index: number; onChange: (index: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const initialIndex = useRef(index);

  useLayoutEffect(() => {
    const track = trackRef.current!;
    track.scrollLeft = initialIndex.current * track.clientWidth;
  }, []);

  function moveTo(next: number) {
    if (next < 0 || next >= stations.length) return;
    const track = trackRef.current!;
    track.scrollLeft = next * track.clientWidth;
    onChange(next);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const destination = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: stations.length - 1,
    }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    moveTo(destination);
  }

  return (
    <section aria-labelledby="stations-heading">
      <div className="section-heading">
        <h2 id="stations-heading">Aid stations</h2>
        <span className="station-count" aria-live="polite" aria-atomic="true">
          Stop {index + 1} of {stations.length}
        </span>
      </div>
      <div
        className="station-track"
        ref={trackRef}
        role="group"
        aria-label="Station cards"
        aria-describedby="swipe-hint"
        tabIndex={0}
        onKeyDown={handleKey}
        onScroll={(event) => {
          const track = event.currentTarget;
          const nearest = Math.round(track.scrollLeft / track.clientWidth);
          if (nearest >= 0 && nearest < stations.length && nearest !== index) onChange(nearest);
        }}
      >
        {stations.map(({ distanceTenths, location, fuels }, cardIndex) => (
          <article
            className="station-card"
            key={distanceTenths}
            aria-hidden={cardIndex !== index}
          >
            <div className="card-distance">
              <MapPin size={20} aria-hidden="true" />
              <span>{toKilometres(distanceTenths)} <small>km</small></span>
            </div>
            <h3>{location}</h3>
            <div className="card-fuel">
              <p>Available here</p>
              <ul>
                {fuels.map((fuel) => <li key={fuel}><FuelLabel fuel={fuel} /></li>)}
              </ul>
            </div>
          </article>
        ))}
      </div>
      <div className="carousel-controls">
        <button type="button" onClick={() => moveTo(index - 1)} disabled={index === 0}>Previous</button>
        <p id="swipe-hint">Swipe to browse</p>
        <button type="button" onClick={() => moveTo(index + 1)} disabled={index === stations.length - 1}>Next</button>
      </div>
    </section>
  );
}

interface DistanceProps {
  distanceKm: number;
  fuel: Fuel;
  onAdjust: (step: number) => void;
  onFuelChange: (fuel: Fuel) => void;
}

function Distance({ distanceKm, fuel, onAdjust, onFuelChange }: DistanceProps) {
  const next = findNextStation(distanceKm, fuel);

  return (
    <section aria-labelledby="distance-heading">
      <h2 id="distance-heading">Current distance</h2>
      <div className="distance-panel">
        <div className="stepper">
          <button
            type="button"
            aria-label="Decrease distance by 1 km"
            disabled={distanceKm === 0}
            onClick={() => onAdjust(-1)}
          >
            <Minus aria-hidden="true" />
          </button>
          <output className="distance-value" aria-label="Current distance">
            {distanceKm} <small>km</small>
          </output>
          <button
            type="button"
            aria-label="Increase distance by 1 km"
            disabled={distanceKm === maxDistanceKm}
            onClick={() => onAdjust(1)}
          >
            <Plus aria-hidden="true" />
          </button>
        </div>
        <progress aria-label="Course progress" value={distanceKm} max={maxDistanceKm} />
        <span className="progress-caption">of {maxDistanceKm} km</span>
      </div>

      <fieldset className="fuel-picker">
        <legend>Find next fuel stop</legend>
        <div className="fuel-options">
          {fuelTypes.map((type) => (
            <label key={type}>
              <input type="radio" name="fuel" checked={fuel === type} onChange={() => onFuelChange(type)} />
              <span><FuelLabel fuel={type} /></span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="next-stop" aria-live="polite" aria-atomic="true">
        {next ? (
          <>
            <p className="remaining">{toKilometres(next.remainingTenths)} <small>km to go</small></p>
            <h3>{next.location}</h3>
            <p className="next-meta"><MapPin size={16} aria-hidden="true" />At {toKilometres(next.distanceTenths)} km · {fuelLabels[fuel]}</p>
          </>
        ) : (
          <p className="no-stop">No more stations with {fuelLabels[fuel].toLowerCase()} ahead.</p>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const { view, stationIndex, distanceKm, fuel } = preferences;

  useEffect(() => savePreferences(preferences), [preferences]);

  function update(changes: Partial<Preferences>) {
    setPreferences((previous) => ({ ...previous, ...changes }));
  }

  return (
    <main className="guide">
      <header className="guide-header">
        <div className="brand-mark"><Route size={24} aria-hidden="true" /></div>
        <div>
          <p>BYD Marathon</p>
          <h1>Race fuel guide</h1>
        </div>
      </header>

      <nav className="view-nav" aria-label="Race fuel guide">
        <button type="button" aria-current={view === 'stations' ? 'page' : undefined} onClick={() => update({ view: 'stations' })}>
          <MapPin size={18} aria-hidden="true" /> Stations
        </button>
        <button type="button" aria-current={view === 'distance' ? 'page' : undefined} onClick={() => update({ view: 'distance' })}>
          <Route size={18} aria-hidden="true" /> Current distance
        </button>
      </nav>

      {view === 'stations' ? (
        <Stations index={stationIndex} onChange={(index) => update({ stationIndex: index })} />
      ) : (
        <Distance
          distanceKm={distanceKm}
          fuel={fuel}
          onAdjust={(step) => setPreferences((previous) => ({
            ...previous,
            distanceKm: clampDistance(previous.distanceKm + step),
          }))}
          onFuelChange={(type) => update({ fuel: type })}
        />
      )}
    </main>
  );
}
