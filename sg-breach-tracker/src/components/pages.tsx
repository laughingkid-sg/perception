import {
  breaches, causes, criticalFor, dataTypes, daysBetween, filterBreaches, groupBreaches, totalExposed, watchlist,
  type Breach,
} from '../breaches';
import {
  breachHref, BreachTable, Exposed, External, formatDate, formatNumber, industryHref, IndustryTag,
  LevelBadge, plural, SourceLink,
} from './shared';

const Breadcrumb = ({ here, href, label }: { here: string; href: string; label: string }) => (
  <nav aria-label="Breadcrumb" className="crumbs">
    <a href="#/">Home</a> / <a href={href}>{label}</a> / <span aria-current="page">{here}</span>
  </nav>
);

export const Organisations = () => (
  <section className="wrap narrow">
    <h1>Organisations</h1>
    <p className="lede">In alphabetical order, to be fair to everyone.</p>
    <ul className="directory">
      {filterBreaches(breaches, '', '', 'name').map((breach) => (
        <li key={breach.slug}>
          <a href={breachHref(breach)}>
            <span>
              <strong>{breach.name}</strong>
              <small>{breach.industry}, {formatDate(breach.date)}</small>
            </span>
            <span className="figure"><Exposed value={breach.count} /></span>
          </a>
        </li>
      ))}
    </ul>
  </section>
);

export function Organisation({ breach }: { breach: Breach }) {
  const lag = breach.discovered === null ? null : daysBetween(breach.discovered, breach.date);
  const incident = criticalFor(breach);
  const related = breaches.filter((b) => b !== breach && b.industry === breach.industry).slice(0, 5);
  return (
    <article className="wrap narrow">
      <Breadcrumb here={breach.name} href="#/organisations" label="Organisations" />
      <h1>{breach.name}</h1>
      {breach.quip && <p className="quip">{breach.quip}</p>}
      <p className="summary">{breach.summary}</p>
      {incident && (
        <aside className={`escalated level-${incident.level}`}>
          <LevelBadge level={incident.level} />
          <p>{incident.summary}</p>
        </aside>
      )}
      <dl className="facts">
        <div>
          <dt>Exposed</dt>
          <dd className="figure"><Exposed value={breach.count} />{breach.unit && <small> {breach.unit}</small>}</dd>
        </div>
        <div><dt>Disclosed</dt><dd>{formatDate(breach.date)}</dd></div>
        <div>
          <dt>Time from discovery to disclosure</dt>
          <dd>{lag === null ? 'Not clear' : lag === 0 ? 'Same day' : plural(lag, 'day')}</dd>
        </div>
        <div>
          <dt>How they got in</dt>
          <dd>{causes[breach.cause]}{breach.vendor && ` (${breach.vendor})`}</dd>
        </div>
        <div><dt>Industry</dt><dd><IndustryTag industry={breach.industry} /></dd></div>
        <div>
          <dt>Takes security seriously</dt>
          <dd>{breach.seriously ? 'Yes, they said so' : 'No such claim in our sources'}</dd>
        </div>
      </dl>
      <h2>What was or may have been exposed</h2>
      {breach.data.length > 0
        ? <ul className="chips">{breach.data.map((type) => <li key={type}>{dataTypes[type]}</li>)}</ul>
        : <p>Not specified.</p>}
      <h2>Sources</h2>
      <ul className="sources">
        {breach.sources.map((source) => <li key={source.url}><SourceLink source={source} /></li>)}
      </ul>
      <h2>If this is you</h2>
      <p>
        Read the organisation’s own notice. Change any password you reused. Treat callers who know
        your details as strangers who know your details. If unsure, call the ScamShield helpline
        on <a href="tel:1799">1799</a>.
      </p>
      {related.length > 0 && (
        <>
          <h2>Also in {breach.industry}</h2>
          <BreachTable list={related} showIndustry={false} showQuips={false} />
        </>
      )}
    </article>
  );
}

export const Industries = () => (
  <section className="wrap narrow">
    <h1>Industries</h1>
    <p className="lede">Diversification works.</p>
    <div className="table-wrap">
      <table className="plain">
        <thead>
          <tr>
            <th scope="col">Industry</th><th className="n" scope="col">Breaches</th>
            <th className="n" scope="col">No figure given</th><th className="n" scope="col">Exposed, at minimum</th>
          </tr>
        </thead>
        <tbody>
          {groupBreaches(breaches, (b) => [b.industry]).map(([industry, list]) => (
            <tr key={industry}>
              <th scope="row"><a href={industryHref(industry)}>{industry}</a></th>
              <td className="n">{list.length}</td>
              <td className="n">{list.filter((b) => b.count === null).length}</td>
              <td className="n figure"><Exposed value={totalExposed(list) || null} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

export function Industry({ industry }: { industry: string }) {
  const list = filterBreaches(breaches, '', industry, 'date');
  const total = totalExposed(list);
  return (
    <section className="wrap narrow">
      <Breadcrumb here={industry} href="#/industries" label="Industries" />
      <h1>{industry}</h1>
      <p className="lede">
        {plural(list.length, 'breach', 'breaches')} in 2026.{' '}
        {total ? `At least ${formatNumber(total)} people or records exposed.` : 'Nobody gave a number.'}
      </p>
      <BreachTable list={list} showIndustry={false} />
    </section>
  );
}

export const About = () => (
  <article className="wrap narrow prose">
    <h1>About</h1>
    <p className="lede">
      A fun project about a less fun year. Inspired by{' '}
      <External href="https://layoffsg.com/">layoffsg.com</External>, and not affiliated with it or
      with anyone listed here.
    </p>
    <h2>What gets in</h2>
    <p>
      An entry needs a statement from the organisation or a regulator, or a news report quoting one,
      saying that personal data in Singapore was or may have been exposed. Hacker claims alone do not
      count. Hackers are not known for their disclosure standards either.
    </p>
    <h2>How we count</h2>
    <ul>
      <li>
        <strong>The total is a floor.</strong> {breaches.filter((b) => b.count === null).length} of{' '}
        {breaches.length} entries give no overall figure, so they add nothing to it.
      </li>
      <li>
        <strong>It is not a count of unique people.</strong> It mixes people, records, bookings and
        parking sessions. If you flew, parked, ate and saw a doctor this year, you may be in there
        several times.
      </li>
      <li>
        <strong>Dates are when a breach was disclosed</strong>, not when it happened. For cases that
        surfaced through a PDPC decision, it is the date the PDPC published it.
      </li>
      <li><strong>Causes are only those stated</strong> by the organisation or a regulator.</li>
      <li>
        <strong>“Takes this seriously”</strong> means the organisation said so in a source we link to.
        It is a count of statements, not of security.
      </li>
    </ul>
    <h2>When it gets worse</h2>
    <p>
      Most entries are about data being exposed. If the data was then misused, the system was
      misused or money was taken, it also goes on the <a href="#/code-red">Code Red</a> page.
    </p>
    <h2>Watchlist</h2>
    <p>
      These incidents are confirmed, but the sources we read did not confirm that personal data was
      exposed. They are not in any total.
    </p>
    <div className="table-wrap">
      <table className="plain watch">
        <thead>
          <tr>
            <th scope="col">Organisation</th><th scope="col">Disclosed</th>
            <th scope="col">What is known</th><th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {watchlist.map((item) => (
            <tr key={item.name}>
              <th scope="row">{item.name}</th><td className="date">{formatDate(item.date)}</td>
              <td>{item.note}</td><td><SourceLink source={item.source} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <h2>What is missing</h2>
    <p>
      Probably plenty. Smaller cases get little coverage, and investigations change numbers. We
      cross-checked against the lists kept by{' '}
      <External href="https://pixel.sg/guides/data-breaches-singapore-2026/">Pixel</External>,{' '}
      <External href="https://www.cyberg7.com.sg/blog/singapore-data-breaches">CyberG7</External> and{' '}
      <External href="https://www.sgai.sg/en/blog/singapore-data-breaches-2026-how-they-happened">SGAI</External>,
      which are worth reading if you want more detail and fewer jokes.
    </p>
  </article>
);

export const NotFound = () => (
  <section className="wrap narrow">
    <h1>Page not found</h1>
    <p className="lede">One of the few things this year that did not turn up somewhere it shouldn’t.</p>
    <p className="actions"><a className="btn" href="#/">Back to the tracker</a></p>
  </section>
);
