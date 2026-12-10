import { hu } from '../i18n/hu';
import { nf, T, wdIdx } from '../lib/format';
import type { ChartFn } from './common';

const P = hu.posters.c6;

/** 6 · Dot matrix: km per weekday (rows) and month (columns). */
export const c6: ChartFn = (m, K) => {
  if (!(m.totalKm > 0)) return null;
  const MC = m.lastDt.getUTCMonth() + 1;
  const km = Array.from({ length: 7 }, () => Array(MC).fill(0) as number[]),
    n = Array.from({ length: 7 }, () => Array(MC).fill(0) as number[]);
  m.runDays.forEach((o) => {
    const w = wdIdx(o.dt),
      mo = o.dt.getUTCMonth();
    km[w][mo] += o.km;
    n[w][mo]++;
  });
  const max = Math.max(...km.flat()),
    dx = MC > 1 ? Math.min(28, 306 / (MC - 1)) : 0;
  let s = '';
  for (let mo = 0; mo < MC; mo++)
    s += `<text x="${46 + mo * dx}" y="18" text-anchor="middle" class="sm">${hu.monthsInitial[mo]}</text>`;
  for (let w = 0; w < 7; w++) {
    s += `<text x="2" y="${44 + w * 36}" class="sm">${hu.weekdaysShort[w]}</text>`;
    for (let mo = 0; mo < MC; mo++) {
      const cx = 46 + mo * dx,
        cy = 40 + w * 36,
        v = km[w][mo];
      s += v
        ? `<circle cx="${cx}" cy="${cy}" r="${Math.max(2, Math.sqrt(v / max) * 13)}" fill="${K.mark}" ${T(P.tip(hu.weekdays[w], hu.months[mo], nf(v), n[w][mo]))}/>`
        : `<circle cx="${cx}" cy="${cy}" r="1.6" fill="currentColor" opacity=".35"/>`;
    }
  }
  const wt = km.map((a) => a.reduce((x, y) => x + y, 0)),
    bi = wt.indexOf(Math.max(...wt)),
    tot = wt.reduce((x, y) => x + y, 0),
    we = tot ? (wt[5] + wt[6]) / tot : 0;
  return {
    svg: `<svg viewBox="0 0 360 300" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(hu.weekdays[bi], nf(wt[bi]), nf(we * 100)),
    table: { h: P.th, r: hu.weekdays.map((w, i) => [w, nf(wt[i], 1), n[i].reduce((x, y) => x + y, 0)]) },
  };
};
