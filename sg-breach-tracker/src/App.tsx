import { useEffect, useRef, useState, type ReactNode } from 'react';
import { breaches, slugify, updated } from './breaches';
import { Home } from './components/Home';
import { About, Industries, Industry, NotFound, Organisation, Organisations } from './components/pages';
import { CodeRed } from './components/CodeRed';
import { formatDate } from './components/shared';

const siteName = 'Singapore Breach Tracker';
const links = [['code-red', 'Code Red'], ['', 'Home'], ['organisations', 'Organisations'], ['industries', 'Industries'], ['about', 'About']];

function resolve(section: string, slug?: string): { page: ReactNode; title?: string } {
  if (section === '') return { page: <Home /> };
  if (section === 'code-red' && !slug) return { page: <CodeRed />, title: 'Code Red' };
  if (section === 'about' && !slug) return { page: <About />, title: 'About' };
  if (section === 'organisations') {
    if (!slug) return { page: <Organisations />, title: 'Organisations' };
    const breach = breaches.find((b) => b.slug === slug);
    if (breach) return { page: <Organisation breach={breach} />, title: `${breach.name} data breach` };
  }
  if (section === 'industries') {
    if (!slug) return { page: <Industries />, title: 'Industries' };
    const industry = breaches.find((b) => slugify(b.industry) === slug)?.industry;
    if (industry) return { page: <Industry industry={industry} />, title: `${industry} data breaches` };
  }
  return { page: <NotFound />, title: 'Page not found' };
}

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const [section, slug] = hash.replace(/^#?\/?/, '').split('/');
  const { page, title } = resolve(section, slug);

  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    document.title = `${title ? `${title} · ` : ''}${siteName} · Perception`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash, title]);

  return (
    <>
      <button className="skip" onClick={() => main.current?.focus()} type="button">Skip to content</button>
      <header className="site-header">
        <div className="wrap">
          <a className="brand" href="#/"><span aria-hidden="true" className="brand-bar" />{siteName}</a>
          <nav aria-label="Main">
            {links.map(([path, label]) => (
              <a aria-current={section === path ? 'page' : undefined} className={path || undefined} href={`#/${path}`} key={path}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      <main key={hash} ref={main} tabIndex={-1}>{page}</main>
      <footer className="site-footer">
        <div className="wrap">
          <p>Data last updated {formatDate(updated)}. Every entry links to its source. The jokes are ours; the breaches are not.</p>
          <p>No accounts or forms. We hold nothing about you, which currently puts us ahead.</p>
        </div>
      </footer>
    </>
  );
}
