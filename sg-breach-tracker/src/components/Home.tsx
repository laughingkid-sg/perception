import { useRef, useState } from 'react';
import {
  breaches, causes, critical, dataTypes, daysSince, filterBreaches, fines, groupBreaches, backToBack, longestStreak,
  totalExposed, type SortKey,
} from '../breaches';
import {
  Bars, BreachTable, breachHref, External, formatDate, formatNumber, industryHref, plural,
} from './shared';
import { Select } from './Select';

const previewSize = 15;
const alert = critical.find((entry) => entry.level === 'money');
const industries = groupBreaches(breaches, (b) => [b.industry]);
const silent = breaches.filter((b) => b.count === null).length;
const serious = breaches.filter((b) => b.seriously).length;
const atSupplier = breaches.filter((b) => b.cause === 'vendor').length;
const atYotpo = breaches.filter((b) => b.vendor === 'Yotpo').length;
const total = totalExposed(breaches);
const latestDate = breaches[0].date;
const latest = breaches.filter((b) => b.date === latestDate);
const streak = longestStreak(breaches);
const run = backToBack(breaches);
const months = Array.from({ length: 12 }, (_, index) => {
  const list = breaches.filter((b) => Number(b.date.slice(5, 7)) === index + 1);
  const exposed = totalExposed(list);
  const undisclosed = list.filter((b) => b.count === null).length;
  const month = new Date(2026, index);
  return {
    count: list.length,
    name: month.toLocaleString('en-GB', { month: 'long' }),
    short: month.toLocaleString('en-US', { month: 'short' }),
    tip: list.length
      ? `${plural(list.length, 'breach', 'breaches')}. ${exposed ? `${formatNumber(exposed)} exposed` : 'No figures given'}${exposed && undisclosed ? `, plus ${undisclosed} undisclosed` : ''}.`
      : 'None tracked.',
  };
});
const peak = months.reduce((best, month) => (month.count > best.count ? month : best));
const sortOptions: { label: string; value: SortKey }[] = [
  { label: 'Newest', value: 'date' },
  { label: 'Most exposed', value: 'count' },
  { label: 'Name', value: 'name' },
];
const industryOptions = [
  { label: 'All industries', value: '' },
  ...industries.map(([industry]) => ({ label: industry, value: industry as string }))
    .sort((a, b) => a.label.localeCompare(b.label)),
];

function AllBreaches() {
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('');
  const [sort, setSort] = useState<SortKey>('date');
  const [expanded, setExpanded] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  const matches = filterBreaches(breaches, search, industry, sort);
  const shown = expanded || search.trim() || industry ? matches : matches.slice(0, previewSize);
  const clear = () => {
    setSearch('');
    setIndustry('');
    searchInput.current?.focus();
  };

  return (
    <>
      <div className="filters">
        <label>
          <span className="field-label">Search</span>
          <input autoComplete="off" className="field" onChange={(event) => setSearch(event.target.value)}
            placeholder="Organisation" ref={searchInput} type="search" value={search} />
        </label>
        <Select label="Industry" onChange={setIndustry} options={industryOptions} value={industry} />
        <Select label="Sort by" onChange={setSort} options={sortOptions} value={sort} />
      </div>
      <p className="result" role="status">Showing {shown.length} of {matches.length}</p>
      {matches.length > 0 ? <BreachTable list={shown} /> : (
        <p className="empty">
          Nothing found. Either they are safe or they have not told anyone.{' '}
          <button className="btn" onClick={clear} type="button">Clear filters</button>
        </p>
      )}
      {shown.length < matches.length && (
        <button className="btn more" onClick={() => setExpanded(true)} type="button">
          Show all {matches.length}
        </button>
      )}
    </>
  );
}

export function Home() {
  const all = useRef<HTMLElement>(null);
  return (
    <>
      {alert && (
        <a className="alert" href="#/code-red">
          <span className="wrap">
            <span className="alert-label">Code Red</span>
            <strong>{alert.headline}</strong>
            <span className="alert-more">{formatDate(alert.date)}. See what happened <span aria-hidden="true">→</span></span>
          </span>
        </a>
      )}
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Singapore’s data breaches, in one place.</h1>
            <p className="lede">
              Unlike your data, which is now in several. Every breach here was disclosed in 2026 and
              links to a published source.
            </p>
            <p className="actions">
              <button className="btn primary" onClick={() => all.current?.scrollIntoView()} type="button">
                See who lost it
              </button>
              <a className="btn" href="#/about">How we count</a>
            </p>
          </div>
          <div aria-label="Days since last tracked breach" className="sign" role="group">
            <p className="sign-title">Days since last breach</p>
            <p className="sign-number">{daysSince(latestDate)}</p>
            <p className="sign-foot">
              Last reset by{' '}
              {latest.map((breach, index) => (
                <span key={breach.slug}>
                  {index > 0 && (index === latest.length - 1 ? ' and ' : ', ')}<a href={breachHref(breach)}>{breach.name}</a>
                </span>
              ))}, {formatDate(latestDate)}.<br />
              Longest streak since our first entry: {streak} days.
            </p>
            <p className="sign-note">
              If this number looks impressive, we probably haven’t updated the site.
            </p>
          </div>
        </div>
        <div className="wrap">
          <dl className="stats">
            <div>
              <dt>people or records exposed, at minimum</dt>
              <dd>{(Math.floor(total / 1e4) / 100).toFixed(2)}m</dd>
            </div>
            <div><dt>breaches tracked</dt><dd>{breaches.length}</dd></div>
            <div><dt>gave no overall figure</dt><dd>{silent}</dd></div>
            <div><dt>said they take this seriously</dt><dd>{serious}</dd></div>
          </dl>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Breaches by month</h2>
          <p className="sub">Number disclosed in 2026. {peak.name} leads with {peak.count}.</p>
          <p className="record">
            <strong>Longest back-to-back run: {run.days} days in a row, {formatDate(run.from)} to {formatDate(run.to)}.</strong>
          </p>
          <div aria-label="Breaches disclosed per month in 2026" className="chart" role="list">
            {months.map((month) => (
              <div aria-label={`${month.name}: ${month.tip}`} className="col" data-tip={month.tip}
                key={month.name} role="listitem" tabIndex={0}>
                <span aria-hidden="true" className="col-n">{month.count || ''}</span>
                <span className="col-bar" style={{ height: `${(month.count / peak.count) * 100}%` }} />
                <span aria-hidden="true" className="col-l">{month.short}</span>
              </div>
            ))}
          </div>
          <p className="note">
            The Cyber Security Agency said in November that monthly reported incidents since September
            were running at{' '}
            <External href="https://www.csa.gov.sg/news-events/press-releases/media-statement-on-recent-reported-cyber-incidents/">
              three times the January to August average
            </External>
            . A quiet month here may only mean nobody said anything.
          </p>
        </div>
      </section>

      <section ref={all}>
        <div className="wrap">
          <h2>All breaches</h2>
          <p className="sub">
            <span aria-hidden="true" className="redacted demo" /> means they did not give an overall figure.
          </p>
          <AllBreaches />
        </div>
      </section>

      <section className="band">
        <div className="wrap two">
          <div>
            <h2>Which industries leaked most</h2>
            <p className="sub">Number of breaches disclosed in 2026.</p>
            <Bars rows={industries.map(([label, list]) => ({ href: industryHref(label), label, value: list.length }))} />
          </div>
          <div>
            <h2>What they know about you</h2>
            <p className="sub">Breaches in which each type of data was, or may have been, exposed.</p>
            <Bars rows={groupBreaches(breaches, (b) => b.data).map(([type, list]) => ({ label: dataTypes[type], value: list.length }))} />
          </div>
        </div>
      </section>

      <section>
        <div className="wrap two">
          <div>
            <h2>How they got in</h2>
            <p className="sub">As stated by the organisation or regulator. We do not guess.</p>
            <Bars rows={groupBreaches(breaches, (b) => [b.cause]).map(([cause, list]) => ({ label: causes[cause], value: list.length }))} />
            <p className="note">
              {atSupplier} of {breaches.length} breaches happened at a supplier. Yotpo alone accounts
              for {atYotpo}, which is a kind of loyalty programme.
            </p>
          </div>
          <div>
            <h2>The bill so far</h2>
            <p className="sub">Fines published by the PDPC in 2026 that we found, all for older breaches.</p>
            <p className="bill">S${formatNumber(fines.reduce((sum, fine) => sum + fine.amount, 0))}</p>
            <table className="plain">
              <thead>
                <tr><th scope="col">Organisation</th><th scope="col">Published</th><th className="n" scope="col">Fine</th></tr>
              </thead>
              <tbody>
                {fines.map((fine) => (
                  <tr key={fine.name}>
                    <th scope="row"><External href={fine.url}>{fine.name}</External></th>
                    <td>{formatDate(fine.date)}</td>
                    <td className="n">S${formatNumber(fine.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
