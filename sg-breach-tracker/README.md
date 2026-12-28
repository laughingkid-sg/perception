# Singapore Breach Tracker

A deadpan tracker of data breaches disclosed in Singapore in 2026. Inspired by [layoffsg.com](https://layoffsg.com/).

## Adding a breach

Add an entry to `breaches` in `data/breaches.json`, update `updated`, then run `npm test --workspace=sg-breach-tracker`.

- `count` and `unit` are `null` when no overall figure was given. The app shows a redaction bar.
- `date` is when the breach was disclosed. `discovered` can be `null`.
- `cause` and `data` use the keys in `src/breaches.ts`.
- `vendor` is required when `cause` is `vendor`, and `null` otherwise.
- `seriously` is `true` only if a linked source quotes the organisation saying it takes security or privacy seriously.
- `quip` can be `null`. Leave it out where the people affected are vulnerable.
- Incidents with no confirmed personal data exposure go in `watchlist`.

Inner pages use hash links, such as `#/organisations/koufu`, so the app stays a single `index.html` for the shared launcher.
