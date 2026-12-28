import { Download, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { applications, type PerceptionApplication } from './apps';
import { applyRestore, appsWithData, createBackup, readBackup, type Restore } from './backup';

const listNames = (slugs: string[]) =>
  new Intl.ListFormat('en').format(
    slugs.map((slug) => applications.find((app) => app.slug === slug)?.name ?? slug),
  );

function formatDate(value: string | null) {
  const date = new Date(value ?? NaN);
  return Number.isNaN(date.getTime())
    ? 'an unknown date'
    : date.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
}

function readSavedApps() {
  try {
    return appsWithData(window.localStorage);
  } catch {
    return [];
  }
}

function download(name: string, slugs: string[]) {
  const contents = createBackup(window.localStorage, slugs);
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}-${new Date().toLocaleDateString('en-CA')}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupDialog({
  application,
  onClose,
}: {
  application: PerceptionApplication;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [savedApps] = useState(readSavedApps);
  const [restore, setRestore] = useState<Restore | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => dialog.current?.showModal(), []);

  const chooseFile = async (file: File | undefined) => {
    if (!file) return;
    setRestore(null);
    setMessage('');
    try {
      const result = readBackup(await file.text(), window.localStorage);
      if (!result) setMessage('That file is not a Perception backup. Nothing was changed.');
      else if (result.addedPlans === 0) setMessage('You already have every plan in that file.');
      else setRestore(result);
    } catch {
      setMessage('That file could not be read. Nothing was changed.');
    }
  };

  const confirmRestore = () => {
    if (!restore) return;
    try {
      applyRestore(window.localStorage, restore.changes);
      window.location.reload();
    } catch {
      setRestore(null);
      setMessage('The browser would not save the backup. Your existing data was kept.');
    }
  };

  return (
    <dialog
      aria-labelledby="backup-title"
      className="backup"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onClose={onClose}
      ref={dialog}
    >
      <div className="backup-body">
        <div className="backup-heading">
          <h2 id="backup-title">Back up your data</h2>
          <button aria-label="Close" className="collapse-button" onClick={() => dialog.current?.close()} type="button">
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <p>Your data is saved only in this browser, and browsers sometimes clear it. Keep a copy.</p>
        <div className="backup-actions">
          <button
            className="backup-button primary"
            disabled={!savedApps.includes(application.slug)}
            onClick={() => download(application.slug, [application.slug])}
            type="button"
          >
            <Download aria-hidden="true" size={16} /> Export {application.name}
          </button>
          <button
            className="backup-button"
            disabled={savedApps.length === 0}
            onClick={() => download('perception-all-apps', savedApps)}
            type="button"
          >
            <Download aria-hidden="true" size={16} /> Export all apps
          </button>
        </div>
        <p className="backup-note">
          {savedApps.length > 0 ? `Saved in this browser: ${listNames(savedApps)}.` : 'Nothing is saved in this browser yet.'}
        </p>

        <h3>Restore from a file</h3>
        {restore ? (
          <div className="backup-confirm" role="alert">
            <p>
              {restore.addedPlans === null
                ? `This replaces what is saved here for ${listNames(restore.slugs)} with the backup from ${formatDate(restore.exportedAt)}.`
                : `This adds ${restore.addedPlans} saved ${restore.addedPlans === 1 ? 'plan' : 'plans'} to ${listNames(restore.slugs)}. Your existing plans stay.`}
            </p>
            <div className="backup-actions">
              <button className="backup-button primary" onClick={confirmRestore} type="button">
                {restore.addedPlans === null ? 'Replace my data' : 'Add plans'}
              </button>
              <button className="backup-button" onClick={() => setRestore(null)} type="button">Cancel</button>
            </div>
          </div>
        ) : (
          <button className="backup-button" onClick={() => fileInput.current?.click()} type="button">
            <Upload aria-hidden="true" size={16} /> Choose a backup file
          </button>
        )}
        <input
          accept=".json,application/json"
          aria-label="Backup file"
          hidden
          onChange={(event) => {
            void chooseFile(event.target.files?.[0]);
            event.target.value = '';
          }}
          ref={fileInput}
          type="file"
        />
        {message && <p className="backup-message" role="alert">{message}</p>}
      </div>
    </dialog>
  );
}
