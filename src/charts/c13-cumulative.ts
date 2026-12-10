import { hu } from '../i18n/hu';
import { dshort, nf, T } from '../lib/format';
import { cumulativeKm, dateOf, milestoneStep } from '../lib/stats';
import type { ChartFn } from './common';

const P = hu.posters.c13;

/** 13 · Cumulative km with a milestone circle every 1000 km (smaller steps for short years). */
export const c13: ChartFn = (m, K) => {
  if (m.runDays.length < 2 || !(m.totalKm > 0)) return null;
  const cum = cumulativeKm(m),
    t = cum[cum.length - 1],
    END = Math.max(1, m.endDoy);
  const step = milestoneStep(t);
  const x0 = 38,
    x1 = 336,
    yb = 270,
    yt = 24,
    grid = step,
    ymax = Math.max(grid, Math.ceil(t / grid) * grid);
  const X = (i: number) => x0 + (i / END) * (x1 - x0),
    Yy = (v: number) => yb - (v / ymax) * (yb - yt);
  let s = '';
  const gStep = ymax / grid > 6 ? grid * 2 : grid;
  for (let v = 0; v <= ymax; v += gStep)
    s += `<line x1="${x0}" x2="${x1}" y1="${Yy(v)}" y2="${Yy(v)}" class="grd"/><text x="${x0 - 6}" y="${Yy(v) + 4}" text-anchor="end" class="sm">${nf(v)}</text>`;
  for (let mo = 0; mo <= m.lastDt.getUTCMonth(); mo++)
    s += `<text x="${X(Math.round((Date.UTC(m.year, mo, 1) - Date.UTC(m.year, 0, 1)) / 864e5))}" y="288" text-anchor="middle" class="sm">${hu.monthsInitial[mo]}</text>`;
  s += `<path d="${cum.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Yy(v).toFixed(1)).join('')}" fill="none" stroke="${K.mark}" stroke-width="3.5" stroke-linejoin="round"/>`;
  for (let i = 0; i <= m.endDoy; i += 3)
    s += `<circle cx="${X(i)}" cy="${Yy(cum[i])}" r="6" fill="transparent" ${T(P.tip(dshort(dateOf(m.year, i)), nf(cum[i])))}/>`;
  const ms: [number, number][] = [];
  for (let v = step; v <= t + 1e-9; v += step) {
    const i = cum.findIndex((c) => c >= v - 1e-9);
    ms.push([v, i]);
    const left = X(i) > 110;
    const lx = left ? X(i) - 15 : X(i) + 12,
      anchor = left ? 'end' : 'start';
    s += `<circle cx="${X(i)}" cy="${Yy(v)}" r="6" fill="${K.mark}" stroke="${K.bg}" stroke-width="2.5"/><text x="${lx}" y="${Yy(v) - 4}" text-anchor="${anchor}" class="lb b">${nf(v)} km</text><text x="${lx}" y="${Yy(v) + 9}" text-anchor="${anchor}" class="sm">${dshort(dateOf(m.year, i))}</text>`;
  }
  s += `<text x="${x1}" y="${Yy(t) - 10}" text-anchor="end" class="lb b halo">${nf(t)} km</text><text x="38" y="12" class="lb">${P.lbl}</text>`;
  return {
    svg: `<svg viewBox="0 0 360 304" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(
      nf(t),
      m.endDoy + 1,
      nf(t / (m.endDoy + 1), 1),
      ms.slice(0, 3).map(([v, i]) => [v, dshort(dateOf(m.year, i))]),
    ),
    table: { h: P.th, r: ms.map(([v, i]) => [nf(v) + ' km', dshort(dateOf(m.year, i))]) },
  };
};
