import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import footerStyles from './footer.css?inline';
import styles from './styles.css?inline';
import { TermsFooter } from './TermsFooter';

const hostId = 'perception-app-navigation';

function createHost(id: string, css: string, render: (host: HTMLElement) => ReactNode) {
  const host = document.createElement('div');
  host.id = id;
  const shadowRoot = host.attachShadow({ mode: 'open' });
  const stylesheet = document.createElement('style');
  stylesheet.textContent = css;
  const root = document.createElement('div');
  shadowRoot.append(stylesheet, root);
  createRoot(root).render(render(host));
  return host;
}

function mount() {
  if (document.getElementById(hostId)) return;

  const navigation = createHost(hostId, styles, (host) => <App host={host} />);
  navigation.setAttribute('data-perception-navigation', '');
  document.body.prepend(navigation);
  document.body.append(createHost('perception-terms', footerStyles, () => <TermsFooter />));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
  mount();
}
