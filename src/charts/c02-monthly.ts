import { hu } from '../i18n/hu';
import { nf, T } from '../lib/format';
import { completeMonths, monthly } from '../lib/stats';
import { SANS, COL, onMark, type ChartFn } from './common';

const P = hu.posters.c2;

/** 2 · Monthly km: one circle per month, area ∝ km, the number inside. */
export const c2: ChartFn = (m, K) => {
  if (!(m.totalKm > 0)) return null;
  const mk = monthly(m);
  const max = Math.max(...mk.map((o) => o.km));
  const bi = mk.findIndex((o) => o.km === max);
  const cur = m.lastDt.getUTCMonth();
  let s = '';
  mk.forEach((o, i) => {
    const cx = 45 + (i % 4) * 90,
      cy = 46 + Math.floor(i / 4) * 118;
    if (!o.km) {
      const future = m.ongoing && i > cur;
      s += `<circle cx="${cx}" cy="${cy}" r="12" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="3 3" ${T(hu.months[i] + ': ' + (future ? P.noDataYet : P.noRun))}/>`;
    } else {
      const r = Math.sqrt(o.km / max) * 40;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${K.mark}" ${T(P.tip(hu.months[i], nf(o.km), o.days, nf(o.secs / 3600, 1), m.ongoing && i === cur))}/>`;
      s +=
        r >= 17
          ? `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="17" fill="${K.mark === COL.mustard ? COL.inkD : onMark(K.mark)}" pointer-events="none">${nf(o.km)}</text>`
          : `<text x="${cx}" y="${cy - r - 5}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="14" fill="currentColor" pointer-events="none">${nf(o.km)}</text>`;
    }
    s += `<text x="${cx}" y="${cy + 58}" text-anchor="middle" class="lb b">${hu.monthsShort[i]}</text>`;
  });
  const cm = completeMonths(m);
  const avg = cm > 0 ? mk.slice(0, cm).reduce((a, o) => a + o.km, 0) / cm : null;
  return {
    svg: `<svg viewBox="0 0 360 356" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(hu.months[bi], nf(max), avg == null ? null : nf(avg), m.ongoing),
    table: { h: P.th, r: mk.map((o, i) => [hu.months[i], nf(o.km, 1), o.days, nf(o.secs / 3600, 1)]) },
  };
};
