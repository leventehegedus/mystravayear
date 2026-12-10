import { hu } from '../i18n/hu';
import { dshort, nf, pc, T } from '../lib/format';
import { paceOf, paceRuns, pearson } from '../lib/stats';
import type { ChartFn } from './common';

const P = hu.posters.c8;

const quant = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))];
};

/** 8 · Pace vs heart rate scatter for runs ≥ 20 min with HR. */
export const c8: ChartFn = (m, K) => {
  const R = paceRuns(m, 1200)
    .filter((r) => r.hr > 0)
    .map((r) => ({ ...r, pace: paceOf(r) }));
  if (R.length < 5) return null;
  const ps = R.map((r) => r.pace),
    hs = R.map((r) => r.hr);
  const pLo = Math.floor((quant(ps, 0.02) - 5) / 30) * 30,
    pHi = Math.max(pLo + 60, Math.ceil((quant(ps, 0.98) + 5) / 30) * 30);
  const hLo = Math.floor((quant(hs, 0.02) - 3) / 10) * 10,
    hHi = Math.max(hLo + 20, Math.ceil((quant(hs, 0.98) + 3) / 10) * 10);
  const X = (p: number) => 36 + ((pHi - Math.min(pHi, Math.max(pLo, p))) / (pHi - pLo)) * 308,
    Yy = (h: number) => 270 - ((Math.min(hHi, Math.max(hLo, h)) - hLo) / (hHi - hLo)) * 254;
  let s = '';
  const hStep = hHi - hLo > 60 ? 20 : 10;
  for (let v = Math.ceil(hLo / hStep) * hStep; v <= hHi; v += hStep)
    s += `<line x1="36" x2="344" y1="${Yy(v)}" y2="${Yy(v)}" class="grd"/><text x="30" y="${Yy(v) + 4}" text-anchor="end" class="sm">${v}</text>`;
  const pStep = pHi - pLo > 240 ? 60 : 30;
  for (let p = pLo; p <= pHi; p += pStep)
    s += `<text x="${X(p)}" y="288" text-anchor="middle" class="sm">${pc(p)}</text>`;
  s += `<text x="36" y="12" class="lb">${P.yLbl}</text><text x="190" y="308" text-anchor="middle" class="lb">${P.xLbl}</text>`;
  [...R]
    .sort((a, b) => b.secs - a.secs)
    .forEach((r) => {
      s += `<circle cx="${X(r.pace)}" cy="${Yy(r.hr)}" r="${Math.min(8, Math.max(2.6, Math.sqrt(r.secs / 60) * 0.85))}" fill="${K.mark}" fill-opacity=".85" stroke="${K.bg}" stroke-width="1" ${T(P.tip(dshort(r.dt), nf(r.km, 1), pc(r.pace), r.hr))}/>`;
    });
  const rr = pearson(ps, hs);
  const km = R.reduce((a, r) => a + r.km, 0),
    secs = R.reduce((a, r) => a + r.secs, 0);
  const ap = secs / km,
    ah = R.reduce((a, r) => a + r.hr * r.secs, 0) / secs;
  return {
    svg: `<svg viewBox="0 0 360 320" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(R.length, pc(ap), nf(ah), Number.isFinite(rr) ? rr : 0),
    table: {
      h: P.th,
      r: [
        [P.rows[0], R.length],
        [P.rows[1], pc(ap) + '/km'],
        [P.rows[2], nf(ah)],
        [P.rows[3], Number.isFinite(rr) ? nf(Math.abs(rr), 2) : '–'],
      ],
    },
  };
};
