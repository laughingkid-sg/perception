import type { ReactNode } from 'react';
import { criticalFor, levels, slugify, type Breach, type Level, type Source } from '../breaches';

export const formatNumber = (value: number) => value.toLocaleString('en-SG');
export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00+08:00`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Singapore',
  });
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;
export const breachHref = (breach: Breach) => `#/organisations/${breach.slug}`;
export const industryHref = (industry: string) => `#/industries/${slugify(industry)}`;

export const Redacted = () => (
  <span className="redacted" title="They did not say"><span className="sr">Not disclosed</span></span>
);
export const Exposed = ({ value }: { value: number | null }) =>
  value === null ? <Redacted /> : <>{formatNumber(value)}</>;

export const External = ({ children, href }: { children: ReactNode; href: string }) => (
  <a href={href} rel="noopener noreferrer" target="_blank">
    {children}<span className="sr"> (opens in a new tab)</span>
  </a>
);
export const SourceLink = ({ source }: { source: Source }) => (
  <External href={source.url}>{source.name}<span aria-hidden="true"> ↗</span></External>
);
export const IndustryTag = ({ industry }: { industry: string }) => (
  <a className="tag" href={industryHref(industry)}>{industry}</a>
);

export const LevelBadge = ({ level }: { level: Level }) => (
  <a className={`level level-${level}`} href="#/code-red">{levels[level].name}</a>
);

export function BreachTable({ list, showIndustry = true, showQuips = true }: {
  list: Breach[];
  showIndustry?: boolean;
  showQuips?: boolean;
}) {
  return (
    <div className="table-wrap">
      <table className="breaches">
        <thead>
          <tr>
            <th scope="col">Organisation</th>
            <th scope="col">Disclosed</th>
            <th className="n" scope="col">Exposed</th>
            {showIndustry && <th scope="col">Industry</th>}
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {list.map((breach) => {
            const incident = criticalFor(breach);
            return (
            <tr key={breach.slug}>
              <th scope="row">
                <a href={breachHref(breach)}>{breach.name}</a>
                {incident && <> <LevelBadge level={incident.level} /></>}
                {showQuips && breach.quip && <span className="aside">{breach.quip}</span>}
              </th>
              <td className="date">{formatDate(breach.date)}</td>
              <td className="n">
                <span className="figure"><Exposed value={breach.count} /></span>
                {breach.unit && breach.unit !== 'people' && <small>{breach.unit}</small>}
              </td>
              {showIndustry && <td className="industry"><IndustryTag industry={breach.industry} /></td>}
              <td className="src"><SourceLink source={breach.sources[0]} /></td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Bars({ rows }: { rows: { href?: string; label: string; value: number }[] }) {
  const max = Math.max(...rows.map((row) => row.value));
  return (
    <ul className="bars">
      {rows.map((row) => (
        <li key={row.label}>
          <span>{row.href ? <a href={row.href}>{row.label}</a> : row.label}</span>
          <span aria-hidden="true" className="bar-track">
            <span style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="bar-value">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}
