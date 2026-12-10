import { hu } from '../i18n/hu';
import { nf, pc, T } from '../lib/format';
import { easyRunsMonthly } from '../lib/stats';
import { SANS, type ChartFn } from './common';

const P = hu.posters.c16;

/** 16 · Easy runs (slower than the year's median pace): monthly average pace with trend arrow. */
export const c16: ChartFn = (m, K) => {
  const { medianPace, months: md, slope } = easyRunsMonthly(m);
  const ok = md
    .map((o, i) => ({ ...o, i }))
    .filter((o): o is { n: number; pace: number; i: number } => o.pace != null);
  if (ok.length < 2) return null;
  const MC = md.length;
  const mn = Math.min(...ok.map((o) => o.pace)),
    mx = Math.max(...ok.map((o) => o.pace));
  // four equal, round (multiple of 5 s) steps
  const step = Math.max(5, Math.ceil((mx - mn + 16) / 3 / 5) * 5),
    lo = Math.floor((mn - 8) / step) * step,
    hi = lo + 4 * step;
  const x0 = 40,
    x1 = 336,
    yt = 44,
    yb = 262;
  const X = (i: number) => x0 + ((i + 0.5) / MC) * (x1 - x0),
    Yy = (p: number) => yt + ((p - lo) / (hi - lo)) * (yb - yt);
  let s = '';
  for (let k = 0; k <= 4; k++) {
    const p = lo + ((hi - lo) * k) / 4;
    s += `<line x1="${x0}" x2="${x1}" y1="${Yy(p)}" y2="${Yy(p)}" class="grd"/><text x="${x0 - 6}" y="${Yy(p) + 4}" text-anchor="end" class="sm">${pc(p)}</text>`;
  }
  s += `<path d="${ok.map((o, j) => (j ? 'L' : 'M') + X(o.i).toFixed(1) + ' ' + Yy(o.pace).toFixed(1)).join('')}" fill="none" stroke="${K.mark}" stroke-width="2.5" stroke-linejoin="round"/>`;
  md.forEach((o, i) => {
    s += `<text x="${X(i)}" y="284" text-anchor="middle" class="sm">${hu.monthsInitial[i]}</text>`;
    if (o.pace != null)
      s += `<circle cx="${X(i)}" cy="${Yy(o.pace)}" r="${Math.min(11, Math.max(5, Math.sqrt(o.n) * 2.2))}" fill="${K.mark}" stroke="${K.bg}" stroke-width="2" ${T(P.tip(hu.months[i], pc(o.pace), o.n))}/><text x="${X(i)}" y="${Yy(o.pace) - 15}" text-anchor="middle" class="sm halo">${pc(o.pace)}</text>`;
    else s += `<circle cx="${X(i)}" cy="${yb}" r="3" fill="none" stroke="currentColor" stroke-opacity=".5"/>`;
  });
  // slope: s/km per month; negative = getting faster
  const trend = slope < -1 ? 'up' : slope > 1 ? 'down' : 'flat';
  s += `<text x="40" y="12" class="lb">${P.lbl}</text><text x="${x1}" y="30" text-anchor="end" font-family="${SANS}" font-weight="700" font-size="20" fill="currentColor">${P.arrow[trend]}</text>`;
  const a = ok[0],
    b = ok[ok.length - 1];
  return {
    svg: `<svg viewBox="0 0 360 300" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(
      pc(medianPace),
      hu.months[a.i],
      pc(a.pace),
      hu.months[b.i],
      pc(b.pace),
      b.pace - a.pace,
      nf(Math.abs(slope)),
    ),
    table: { h: P.th, r: md.map((o, i) => [hu.months[i], o.pace != null ? pc(o.pace) : '–', o.n]) },
  };
};
