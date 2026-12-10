import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { buildPosters, type BuiltPoster } from '../charts';
import { Header, Page } from '../components/Chrome';
import { Lightbox } from '../components/Lightbox';
import { DESIGN_H, designW, Poster, ScaledFrame } from '../components/Poster';
import { hu } from '../i18n/hu';
import { ApiError, cachedYear, dropCachedYear, fetchYear, getMe } from '../lib/api';
import { demoDataset } from '../lib/demo';
import { canShareFiles, download, posterFiles, yieldToUi, zipFiles, type ExportFile } from '../lib/export';
import { useSettings } from '../lib/settings';
import { buildModel } from '../lib/stats';
import type { Dataset } from '../lib/types';

const A = hu.app;

function errorText(e: unknown): { text: string; relogin: boolean } {
  if (e instanceof ApiError) {
    if (e.status === 429) return { text: A.errors.rateLimit(Math.ceil(e.retryAfter / 60)), relogin: false };
    if (e.code === 'revoked') return { text: A.errors.revoked, relogin: true };
    if (e.status === 401) return { text: A.errors.unauthorized, relogin: true };
    if (e.code === 'network') return { text: A.errors.network, relogin: false };
  }
  return { text: A.errors.generic, relogin: false };
}

export function Posters() {
  const [sp, setSp] = useSearchParams();
  const demo = sp.get('demo') === '1';
  const qc = useQueryClient();
  const thisYear = new Date().getFullYear();

  const me = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    enabled: !demo,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const athlete = demo ? demoDataset().athlete! : me.data;

  const years = useMemo(() => {
    if (demo) return [2026];
    const from = Math.max(2009, Math.min(thisYear, me.data?.createdYear ?? thisYear - 9));
    return Array.from({ length: thisYear - from + 1 }, (_, i) => thisYear - i);
  }, [demo, me.data, thisYear]);
  const year = demo ? 2026 : Number(sp.get('year')) || thisYear;

  const [progress, setProgress] = useState(0);
  const data = useQuery<Dataset>({
    queryKey: ['year', demo ? 'demo' : athlete?.id, year],
    enabled: demo || !!athlete,
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }) => {
      if (demo) return demoDataset();
      setProgress(0);
      return (await cachedYear(athlete!.id, year)) ?? fetchYear(athlete!, year, setProgress, signal);
    },
  });

  const refresh = async () => {
    if (demo || !athlete) return;
    await dropCachedYear(athlete.id, year);
    await qc.resetQueries({ queryKey: ['year', athlete.id, year] });
  };

  const [settings, setSettings] = useSettings();
  const model = useMemo(() => (data.data ? buildModel(data.data, settings) : null), [data.data, settings]);
  const posters = useMemo(() => (model ? buildPosters(model) : []), [model]);
  const available = useMemo(() => posters.filter((p) => p.spec), [posters]);

  // export
  const els = useRef(new Map<number, HTMLElement>());
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState<string | null>(null);
  const filesOf = useCallback(
    async (list: BuiltPoster[]) => {
      const out: ExportFile[] = [];
      for (let i = 0; i < list.length; i++) {
        setBusy(A.exporting(i + 1, list.length));
        await yieldToUi();
        const p = list[i];
        out.push(...(await posterFiles(els.current.get(p.def.n)!, year, p.def.n, p.def.n2, scale)));
      }
      return out;
    },
    [year, scale],
  );
  const run = async (fn: () => Promise<void>) => {
    setExportErr(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setExportErr(A.errors.export);
    } finally {
      setBusy(null);
    }
  };
  const downloadOne = (p: BuiltPoster, which?: number | 'pano') =>
    run(async () => {
      const files = await filesOf([p]);
      const f = which === 'pano' ? files[2] : which === p.def.n2 ? files[1] : files[0];
      download(f.blob, f.name);
    });
  const downloadAll = () =>
    run(async () => {
      const files = await filesOf(available);
      setBusy(A.zipping);
      await yieldToUi();
      download(await zipFiles(files), `futas-${year}-poszterek.zip`);
    });
  const share = () =>
    run(async () => {
      const files = (await filesOf(available)).filter((f) => !f.name.includes('panorama'));
      await navigator.share({
        files: files.map((f) => new File([f.blob], f.name, { type: 'image/png' })),
        title: `${A.name} ${year}`,
      });
    });

  // headless export hook for `npm run export:demo`
  useEffect(() => {
    (window as unknown as { __posters?: unknown }).__posters = {
      ready: available.length > 0,
      count: available.length,
    };
  }, [available]);

  const [lb, setLb] = useState<number | null>(null);

  if (!demo && me.isSuccess && me.data === null) return <Navigate to="/" replace />;

  const header = (
    <Header>
      {demo && <span className="badge">{A.demoBadge}</span>}
      {athlete && (
        <span className="who">
          {athlete.avatar && <img src={athlete.avatar} alt="" />}
          {athlete.name}
        </span>
      )}
      <label className="sr-only" htmlFor="year">
        {A.year}
      </label>
      <select
        id="year"
        value={year}
        disabled={demo}
        onChange={(e) => setSp({ year: e.target.value }, { replace: true })}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      {!demo && (
        <button className="btn small" onClick={refresh} disabled={data.isFetching}>
          {A.refresh}
        </button>
      )}
      {demo ? (
        <Link className="btn small" to="/">
          {A.exitDemo}
        </Link>
      ) : (
        <a className="btn small" href="/api/auth/logout">
          {A.logout}
        </a>
      )}
    </Header>
  );

  let body;
  if ((!demo && me.isPending) || data.isPending || data.isFetching) {
    body = (
      <div className="box" role="status" aria-live="polite">
        {A.loading(progress)}
        <div className="progress">
          <i />
        </div>
      </div>
    );
  } else if (me.isError || data.isError) {
    const { text, relogin } = errorText(me.error ?? data.error);
    body = (
      <div className="box" role="alert">
        <p>{text}</p>
        {relogin ? (
          <a className="btn solid" href="/api/auth/login">
            {A.connect}
          </a>
        ) : (
          <button className="btn" onClick={() => (me.isError ? me.refetch() : data.refetch())}>
            {A.retry}
          </button>
        )}
      </div>
    );
  } else {
    const card = (p: BuiltPoster) => {
      const idx = available.indexOf(p);
      return (
        <div key={p.def.n} className={`card${p.def.wide ? ' wide' : ''}`}>
          <div style={{ position: 'relative' }}>
            <ScaledFrame w={designW(p)} h={DESIGN_H}>
              <Poster
                p={p}
                ref={(el) => {
                  if (el) els.current.set(p.def.n, el);
                  else els.current.delete(p.def.n);
                }}
              />
            </ScaledFrame>
            {p.spec && (
              <button
                className="btn small open"
                onClick={() => setLb(idx)}
                aria-label={`${A.open}: ${p.num}. ${p.title}`}
              >
                ⤢ {A.open}
              </button>
            )}
          </div>
          {p.spec && (
            <div className="card-actions">
              <span className="cap">
                {p.num}. {p.title}
              </span>
              {p.def.n2 ? (
                <>
                  <button className="btn small" disabled={!!busy} onClick={() => downloadOne(p, p.def.n)}>
                    {A.panoramaHalf(p.def.n)}
                  </button>
                  <button className="btn small" disabled={!!busy} onClick={() => downloadOne(p, p.def.n2)}>
                    {A.panoramaHalf(p.def.n2)}
                  </button>
                  <button className="btn small" disabled={!!busy} onClick={() => downloadOne(p, 'pano')}>
                    {A.panorama}
                  </button>
                </>
              ) : (
                <button className="btn small" disabled={!!busy} onClick={() => downloadOne(p)}>
                  {A.downloadPng}
                </button>
              )}
            </div>
          )}
        </div>
      );
    };
    const fetched = data.data?.fetchedAt ? new Date(data.data.fetchedAt).toLocaleString('hu-HU') : null;
    body = (
      <>
        <div className="toolbar">
          <button className="btn solid" onClick={downloadAll} disabled={!!busy || !available.length}>
            {A.downloadAll}
          </button>
          {canShareFiles() && (
            <button className="btn" onClick={share} disabled={!!busy || !available.length}>
              {A.share}
            </button>
          )}
          <span className="seg" role="group" aria-label={A.scale}>
            {[1, 2].map((s) => (
              <button key={s} aria-pressed={scale === s} onClick={() => setScale(s)}>
                {s}× · {1080 * s}×{1350 * s}
              </button>
            ))}
          </span>
          <span className="status" role="status" aria-live="polite">
            {busy ?? (fetched ? A.lastFetched(fetched) : '')}
          </span>
        </div>
        {exportErr && <div className="alert">{exportErr}</div>}
        <details className="settings">
          <summary>{A.settings}</summary>
          <div className="row">
            <label>
              <input
                type="checkbox"
                checked={settings.snapRaces}
                onChange={(e) => setSettings({ ...settings, snapRaces: e.target.checked })}
              />
              {A.snapRaces}
            </label>
            <span className="hint">{A.snapRacesHint}</span>
          </div>
          <div className="row">
            <label>
              {A.maxHr}
              <input
                type="number"
                min={120}
                max={230}
                value={settings.maxHr}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    maxHr: Math.max(120, Math.min(230, Number(e.target.value) || 190)),
                  })
                }
              />
            </label>
            <span className="hint">{A.maxHrHint}</span>
          </div>
        </details>
        <h2 className="sec eyebrow">{A.basic}</h2>
        <div className="grid">{posters.filter((p) => p.def.group === 'basic').map(card)}</div>
        <h2 className="sec eyebrow">{A.bonus}</h2>
        <div className="grid">{posters.filter((p) => p.def.group === 'bonus').map(card)}</div>
        {lb != null && <Lightbox items={available} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
      </>
    );
  }

  return (
    <Page header={header}>
      <div className="wrap">{body}</div>
    </Page>
  );
}
