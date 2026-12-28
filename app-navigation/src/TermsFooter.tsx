import { getSiteRoot } from './site-root';

export function TermsFooter() {
  return (
    <footer className="terms">
      <span>A personal, AI-generated project. Use at your own risk.</span>
      <a href={new URL('terms/', getSiteRoot()).href}>Terms of use</a>
    </footer>
  );
}
