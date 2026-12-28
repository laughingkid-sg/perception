import { breaches, critical, levels, type Critical, type Level } from '../breaches';
import { breachHref, External, formatDate, formatNumber, Redacted, SourceLink } from './shared';

const order = Object.keys(levels) as Level[];
const escalated = critical.filter((entry) => entry.breach !== null).length;
const totalLoss = critical.reduce((sum, entry) => sum + (entry.loss ?? 0), 0);

function Incident({ entry }: { entry: Critical }) {
  const breach = breaches.find((b) => b.slug === entry.breach);
  return (
    <article className="incident">
      <p className="incident-meta">{entry.name}, {formatDate(entry.date)}</p>
      <h3>{entry.headline}</h3>
      {entry.loss === null && <p className="loss"><Redacted /><small>value not disclosed</small></p>}
      <p>{entry.summary}</p>
      {entry.quip && <p className="incident-quip">{entry.quip}</p>}
      <p className="incident-status"><strong>Where it stands:</strong> {entry.status}</p>
      <p className="incident-links">
        {breach && <a href={breachHref(breach)}>What data was exposed</a>}
        {entry.sources.map((source) => <SourceLink key={source.url} source={source} />)}
      </p>
    </article>
  );
}

export const CodeRed = () => (
  <>
    <section className="red-hero">
      <div className="wrap">
        <div>
          <h1>Code Red</h1>
          <p className="lede">
            Losing your data is the usual. This page is for when they did something with it, or went
            straight for the money.
          </p>
        </div>
        <div>
          <p className="red-total">S${formatNumber(totalLoss)}</p>
          <p>confirmed taken in 2026, not counting vouchers nobody has put a price on.</p>
        </div>
      </div>
    </section>
    <section className="band">
      <div className="wrap">
        <h2>How bad is bad</h2>
        <p className="sub">Each incident sits at the highest level a source confirms.</p>
        <ol className="ladder" reversed>
          {order.map((level) => (
            <li className={`level-${level}`} key={level}>
              <span className="rung">{levels[level].rank}</span>
              <span><strong>{levels[level].name}</strong> {levels[level].test}</span>
              <span className="rung-count">{critical.filter((entry) => entry.level === level).length}</span>
            </li>
          ))}
          <li>
            <span className="rung">1</span>
            <span><strong>Data exposed</strong> Someone who should not have it may have it. See the <a href="#/">main tracker</a>.</span>
            <span className="rung-count">{breaches.length - escalated}</span>
          </li>
        </ol>
      </div>
    </section>
    {order.map((level) => (
      <section className={`level-section level-${level}`} key={level}>
        <div className="wrap">
          <h2><span className="rung">{levels[level].rank}</span>{levels[level].name}</h2>
          <div className="incidents">
            {critical.filter((entry) => entry.level === level)
              .map((entry) => <Incident entry={entry} key={entry.name} />)}
          </div>
        </div>
      </section>
    ))}
    <section className="band">
      <div className="wrap prose">
        <h2>What does not count</h2>
        <ul>
          <li><strong>Services taken offline as a precaution.</strong> That is the system working, slowly.</li>
          <li><strong>Claims made only by hackers.</strong></li>
          <li><strong>Scams with no hack behind them.</strong> Those would need a much bigger website.</li>
        </ul>
        <p className="note">
          Maybank has not said whether personal data was exposed, so it is not in the main
          tracker’s totals. Singapore raised its national cyber threat alert level to{' '}
          <External href="https://www.theedgesingapore.com/digitaledge/cybersecurity/singapore-step-data-protection-enforcement-it-raises-national-cyber-threat">heightened</External>{' '}
          in December. If money has left your account, call your bank first. The ScamShield helpline
          is <a href="tel:1799">1799</a>.
        </p>
      </div>
    </section>
  </>
);
