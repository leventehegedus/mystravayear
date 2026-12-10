import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { hu } from '../i18n/hu';

export function Brand() {
  return (
    <Link to="/" className="brand">
      <i aria-hidden="true" />
      {hu.app.name}
    </Link>
  );
}

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="top">
      <div className="wrap">
        <Brand />
        {children}
      </div>
    </header>
  );
}

/** Strava API terms: "Powered by Strava" on every page. */
export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <a href="https://www.strava.com" target="_blank" rel="noopener noreferrer" className="sp">
          <img
            src="/strava/api_logo_pwrdBy_strava_horiz_white.svg"
            alt={hu.app.poweredBy}
            width={178}
            height={18}
          />
        </a>
        <Link to="/adatkezeles">{hu.app.privacy}</Link>
        <span>
          © {new Date().getFullYear()} {hu.app.name}
        </span>
      </div>
    </footer>
  );
}

export function Page({ header, children }: { header?: ReactNode; children: ReactNode }) {
  return (
    <div className="page">
      {header ?? <Header />}
      <main>{children}</main>
      <Footer />
    </div>
  );
}

/** Official "Connect with Strava" button asset (orange). */
export function StravaConnect() {
  return (
    <a className="strava-btn" href="/api/auth/login">
      <img src="/strava/btn_strava_connect_with_orange.svg" alt={hu.app.connect} width={237} height={48} />
    </a>
  );
}
