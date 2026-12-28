export function getSiteRoot() {
  const configuredRoot = document
    .querySelector<HTMLScriptElement>('script[data-perception-navigation-script]')
    ?.getAttribute('data-site-root');
  if (configuredRoot) return new URL(configuredRoot, window.location.href);

  return new URL(/* @vite-ignore */ '../', import.meta.url);
}
