import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { buildPosters } from '../charts';
import { Page, StravaConnect } from '../components/Chrome';
import { DESIGN_H, Poster, ScaledFrame } from '../components/Poster';
import { hu } from '../i18n/hu';
import { getMe } from '../lib/api';
import { demoDataset } from '../lib/demo';
import { buildModel } from '../lib/stats';
import { DEFAULT_SETTINGS } from '../lib/types';

const A = hu.app;
const ERR: Record<string, string> = {
  state: A.errors.state,
  denied: A.errors.denied,
  scope: A.errors.denied,
  rate_limit: A.errors.rateLimit(0),
  generic: A.errors.generic,
  config: A.errors.config,
};

export function Landing() {
  const [sp] = useSearchParams();
  const me = useQuery({ queryKey: ['me'], queryFn: getMe, staleTime: 5 * 60_000, retry: false });
  const sample = useMemo(() => {
    const ps = buildPosters(buildModel(demoDataset(), DEFAULT_SETTINGS));
    return [1, 2, 7].map((n) => ps.find((p) => p.def.n === n)!);
  }, []);
  if (sp.get('demo') === '1') return <Navigate to="/posters?demo=1" replace />;
  const err = sp.get('error');

  return (
    <Page>
      <div className="wrap">
        <section className="hero">
          <div>
            <span className="eyebrow">Strava · 17 poszter · 1080×1350</span>
            <h1>
              A futóéved, <span>körökben</span>
            </h1>
            <p className="lead">{A.landingLead}</p>
            {err && (
              <div className="alert" role="alert">
                {ERR[err] ?? A.errors.generic}
              </div>
            )}
            <div className="cta">
              {me.data ? (
                <Link className="btn solid" to="/posters">
                  {A.name} →
                </Link>
              ) : (
                <StravaConnect />
              )}
              <Link className="btn" to="/posters?demo=1">
                {A.demo}
              </Link>
            </div>
            <p className="privacy">{A.privacyShort}</p>
            <ol className="steps">
              {A.landingSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          <div className="stack" aria-hidden="true" {...{ inert: '' }}>
            {sample.map((p) => (
              <ScaledFrame key={p.def.n} w={1080} h={DESIGN_H}>
                <Poster p={p} />
              </ScaledFrame>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
