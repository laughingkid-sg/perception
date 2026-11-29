import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Bell } from 'lucide-react';
import { isReminderKilometre, type GelReminder } from './gel-reminders';
import { maxDistanceKm } from './stations';

interface RemindersProps {
  distanceKm: number;
  reminders: GelReminder[];
  onAdd: (km: number) => void;
  onRemove: (km: number) => void;
}

export function Reminders({ distanceKm, reminders, onAdd, onRemove }: RemindersProps) {
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');

  function addReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const km = Number(entry);
    if (!entry.trim() || !isReminderKilometre(km)) {
      setError(`Enter a whole kilometre from 0 to ${maxDistanceKm}.`);
      return;
    }
    if (km < distanceKm) {
      setError('Choose your current kilometre or one farther along.');
      return;
    }
    if (reminders.some((reminder) => reminder.km === km)) {
      setError('You already have a reminder at this kilometre.');
      return;
    }
    onAdd(km);
    setEntry('');
    setError('');
  }

  return (
    <section aria-labelledby="reminders-heading">
      <h2 id="reminders-heading">Reminders</h2>
      <p className="reminders-intro">Set when to take your own gel. Update your current distance to trigger reminders.</p>
      <form className="reminder-form" onSubmit={addReminder} noValidate>
        <label htmlFor="reminder-km">Gel reminder (km)</label>
        <div className="reminder-form-fields">
          <input
            id="reminder-km"
            type="number"
            inputMode="numeric"
            min={0}
            max={maxDistanceKm}
            step={1}
            required
            value={entry}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'reminder-error' : undefined}
            onChange={(event) => {
              setEntry(event.target.value);
              setError('');
            }}
          />
          <button type="submit" className="primary-button">Add reminder</button>
        </div>
        {error && <p id="reminder-error" role="alert">{error}</p>}
      </form>

      {reminders.length === 0 ? (
        <p className="reminders-empty">No gel reminders yet.</p>
      ) : (
        <ul className="fuel-stops" role="list" aria-label="Gel reminders">
          {reminders.map(({ km, status }) => (
            <li key={km} className="fuel-stop reminder-row">
              <div>
                <h3>{km} km</h3>
                <p>{status === 'acknowledged' ? 'Reminded' : 'Scheduled'}</p>
              </div>
              <button type="button" aria-label={`Remove reminder at ${km} km`} onClick={() => onRemove(km)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function GelReminderDialog({ reminder, onDismiss }: { reminder?: GelReminder; onDismiss: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    if (reminder && !dialog.open) dialog.showModal();
    if (!reminder && dialog.open) dialog.close();
  }, [reminder]);

  return (
    <dialog
      className="share-dialog gel-dialog"
      aria-labelledby="gel-reminder-title"
      aria-describedby="gel-reminder-distance"
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <Bell size={28} aria-hidden="true" />
      <h2 id="gel-reminder-title">Time to take a gel</h2>
      <p id="gel-reminder-distance">You reached {reminder?.km} km.</p>
      <button type="button" className="primary-button" onClick={onDismiss}>Got it</button>
    </dialog>
  );
}
