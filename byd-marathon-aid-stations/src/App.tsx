import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Banana, Bell, CupSoda, Droplet, FlaskConical, List, MapPin, Minus, Plus, Route, Share2, Snowflake, X, Zap,
} from 'lucide-react';
import shareQr from './assets/share-qr.png';
import { GelReminderDialog, Reminders } from './Reminders';
import { advanceGelReminders, type GelReminder } from './gel-reminders';
import { loadPreferences, savePreferences, type FuelFilter, type Preferences } from './storage';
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
const shareUrl = 'https://perception.nextstack.com.sg/byd-marathon-aid-stations/';
const nextstackUrl = 'https://nextstack.com.sg/?utm_source=perception&utm_medium=referral&utm_campaign=byd_marathon_2026';

function FuelLabel({ fuel }: { fuel: Fuel }) {
  const Icon = fuelIcons[fuel];
  return <><Icon size={19} aria-hidden="true" />{fuelLabels[fuel]}</>;
}

function fuelStopClassName(remainingTenths: number | undefined) {
  if (remainingTenths === undefined) return 'fuel-stop';
  if (remainingTenths < 0) return 'fuel-stop fuel-stop-passed';
  if (remainingTenths < 10) return 'fuel-stop fuel-stop-nearby';
  return 'fuel-stop';
}

function ShareGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <>
      <button
        className="share-button"
        type="button"
        aria-haspopup="dialog"
        ref={buttonRef}
        onClick={() => setIsOpen(true)}
      >
        <Share2 size={18} aria-hidden="true" /> Share
      </button>
      <dialog
        className="share-dialog"
        aria-labelledby="share-heading"
        aria-describedby="share-description"
        ref={dialogRef}
        onClose={() => {
          setIsOpen(false);
          buttonRef.current?.focus();
        }}
      >
        <div className="share-dialog-heading">
          <h2 id="share-heading">Share the race fuel guide</h2>
          <button type="button" aria-label="Close share dialog" onClick={() => setIsOpen(false)}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <p id="share-description">Scan the QR code to open the guide.</p>
        <img src={shareQr} alt="QR code for the BYD Marathon 2026 race fuel guide" className="share-qr" />
        <a className="share-url" href={shareUrl} target="_blank" rel="noopener">{shareUrl}</a>
      </dialog>
    </>
  );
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
      <div className="carousel-controls">
        <button type="button" onClick={() => moveTo(index - 1)} disabled={index === 0}>Previous</button>
        <p id="swipe-hint">Swipe to browse</p>
        <button type="button" onClick={() => moveTo(index + 1)} disabled={index === stations.length - 1}>Next</button>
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
    </section>
  );
}

interface DistanceProps {
  distanceKm: number;
  onAdjust: (step: number) => void;
}

function Distance({ distanceKm, onAdjust }: DistanceProps) {
  return (
    <div className="distance-panel" role="group" aria-labelledby="distance-label">
      <div className="stepper">
        <button
          type="button"
          aria-label="Decrease distance by 1 km"
          disabled={distanceKm === 0}
          onClick={() => onAdjust(-1)}
        >
          <Minus size={28} aria-hidden="true" />
        </button>
        <div className="stepper-reading">
          <span id="distance-label">Current distance</span>
          <output className="distance-value" aria-label="Current distance">
            {distanceKm} <small>km</small>
          </output>
        </div>
        <button
          type="button"
          aria-label="Increase distance by 1 km"
          disabled={distanceKm === maxDistanceKm}
          onClick={() => onAdjust(1)}
        >
          <Plus size={28} aria-hidden="true" />
        </button>
      </div>
      <progress aria-label="Course progress out of 42 km" value={distanceKm} max={maxDistanceKm} />
    </div>
  );
}

function NextFuelStops({ distanceKm }: { distanceKm: number }) {
  return (
    <section aria-labelledby="fuel-stops-heading">
      <h2 id="fuel-stops-heading">Find next fuel stop</h2>
      <ul className="fuel-stops" role="list">
        {fuelTypes.map((fuel) => {
          const next = findNextStation(distanceKm, fuel);
          return (
            <li className={fuelStopClassName(next?.remainingTenths)} key={fuel}>
              <div className="fuel-stop-heading">
                <h3><FuelLabel fuel={fuel} /></h3>
                {next && <p className="remaining">{toKilometres(next.remainingTenths)} <small>km to go</small></p>}
              </div>
              {next ? (
                <p className="next-location">
                  {next.location} <span className="course-km">· At {toKilometres(next.distanceTenths)} km</span>
                </p>
              ) : (
                <p className="no-stop">No stations ahead</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface FuelDetailsProps {
  distanceKm: number;
  fuel: FuelFilter;
  onFuelChange: (fuel: FuelFilter) => void;
}

function FuelDetails({ distanceKm, fuel, onFuelChange }: FuelDetailsProps) {
  const matchingStations = stations
    .filter(({ fuels }) => fuel === 'all' || fuels.includes(fuel))
    .map((station) => ({ ...station, remaining: station.distanceTenths - distanceKm * 10 }));
  const upcomingStations = matchingStations.filter(({ remaining }) => remaining >= 0);
  const passedStations = matchingStations.filter(({ remaining }) => remaining < 0);

  return (
    <section aria-labelledby="fuel-details-heading">
      <h2 id="fuel-details-heading">Fuel station details</h2>
      <fieldset className="fuel-filter" aria-label="Fuel type">
        <div className="fuel-options">
          <label className="all-fuel-option">
            <input type="radio" name="detail-fuel" checked={fuel === 'all'} onChange={() => onFuelChange('all')} />
            <span><List size={19} aria-hidden="true" />All fuels</span>
          </label>
          {fuelTypes.map((type) => (
            <label key={type}>
              <input type="radio" name="detail-fuel" checked={fuel === type} onChange={() => onFuelChange(type)} />
              <span><FuelLabel fuel={type} /></span>
            </label>
          ))}
        </div>
      </fieldset>

      <ul className="fuel-stops" role="list" aria-label={fuel === 'all' ? 'All aid stations' : `${fuelLabels[fuel]} stations`}>
        {[...upcomingStations, ...passedStations].map(({ distanceTenths, location, fuels, remaining }) => {
          const passed = remaining < 0;

          return (
            <li className={fuelStopClassName(remaining)} key={distanceTenths}>
              <div className="fuel-stop-heading">
                <h3>{toKilometres(distanceTenths)} km</h3>
                <p className="remaining">
                  {remaining === 0 ? <small>At current distance</small> : (
                    <>{toKilometres(Math.abs(remaining))} <small>{passed ? 'km behind' : 'km to go'}</small></>
                  )}
                </p>
              </div>
              <p className="next-location">{location}</p>
              {fuel === 'all' && <p className="station-fuels">{fuels.map((type) => fuelLabels[type]).join(' · ')}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function App() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const { view, stationIndex, distanceKm, detailsFuel, reminders } = preferences;
  const dueReminder = reminders.find((reminder) => reminder.status === 'due');

  useEffect(() => savePreferences(preferences), [preferences]);

  function update(changes: Partial<Preferences>) {
    setPreferences((previous) => ({ ...previous, ...changes }));
  }

  function adjustDistance(step: number) {
    setPreferences((previous) => {
      const nextKm = clampDistance(previous.distanceKm + step);
      return {
        ...previous,
        distanceKm: nextKm,
        reminders: advanceGelReminders(previous.reminders, previous.distanceKm, nextKm),
      };
    });
  }

  function addReminder(km: number) {
    setPreferences((previous) => {
      if (km < previous.distanceKm || previous.reminders.some((reminder) => reminder.km === km)) return previous;
      const reminder: GelReminder = { km, status: km === previous.distanceKm ? 'due' : 'scheduled' };
      return { ...previous, reminders: [...previous.reminders, reminder].sort((first, second) => first.km - second.km) };
    });
  }

  function dismissReminder() {
    if (!dueReminder) return;
    setPreferences((previous) => ({
      ...previous,
      reminders: previous.reminders.map((reminder) => (
        reminder.km === dueReminder.km ? { ...reminder, status: 'acknowledged' } : reminder
      )),
    }));
  }

  return (
    <main className="guide">
      <header className="guide-header">
        <div className="brand-mark"><Route size={24} aria-hidden="true" /></div>
        <div className="guide-title">
          <h1>BYD Marathon 2026</h1>
          <p>Race fuel guide</p>
        </div>
        <ShareGuide />
      </header>

      <div className="guide-controls">
        <nav className="view-nav" aria-label="Race fuel guide">
          <button type="button" aria-current={view === 'stations' ? 'page' : undefined} onClick={() => update({ view: 'stations' })}>
            <MapPin size={18} aria-hidden="true" /> Stations
          </button>
          <button type="button" aria-current={view === 'distance' ? 'page' : undefined} onClick={() => update({ view: 'distance' })}>
            <Droplet size={18} aria-hidden="true" /> Next fuel
          </button>
          <button type="button" aria-current={view === 'details' ? 'page' : undefined} onClick={() => update({ view: 'details' })}>
            <List size={18} aria-hidden="true" /> Details
          </button>
          <button type="button" aria-current={view === 'reminders' ? 'page' : undefined} onClick={() => update({ view: 'reminders' })}>
            <Bell size={18} aria-hidden="true" /> Reminders
          </button>
        </nav>
        <Distance
          distanceKm={distanceKm}
          onAdjust={adjustDistance}
        />
      </div>

      {view === 'stations' && (
        <Stations index={stationIndex} onChange={(index) => update({ stationIndex: index })} />
      )}
      {view === 'distance' && <NextFuelStops distanceKm={distanceKm} />}
      {view === 'details' && (
        <FuelDetails distanceKm={distanceKm} fuel={detailsFuel} onFuelChange={(fuel) => update({ detailsFuel: fuel })} />
      )}
      {view === 'reminders' && (
        <Reminders
          distanceKm={distanceKm}
          reminders={reminders}
          onAdd={addReminder}
          onRemove={(km) => setPreferences((previous) => ({
            ...previous,
            reminders: previous.reminders.filter((reminder) => reminder.km !== km),
          }))}
        />
      )}
      <GelReminderDialog reminder={dueReminder} onDismiss={dismissReminder} />
      <footer className="guide-footer">
        <p>Built with love by <a href={nextstackUrl} target="_blank" rel="noopener">nextstack</a></p>
      </footer>
    </main>
  );
}
