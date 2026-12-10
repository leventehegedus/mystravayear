import { hu } from '../i18n/hu';
import { dshort, nf, T, wdIdx } from '../lib/format';
import { topLoadDays } from '../lib/stats';
import { SANS, onMark, type ChartFn } from './common';

const P = hu.posters.c17;

/** 17 · The ten highest-load days (load model of poster 4). */
export const c17: ChartFn = (m, K) => {
  const days = topLoadDays(m, 10);
  if (days.length < 3) return null;
  const max = days[0].load;
  let s = '';
  days.forEach((o, i) => {
    const cx = 36 + (i % 5) * 72,
      cy = 56 + Math.floor(i / 5) * 150,
      r = Math.max(17, Math.sqrt(o.load / max) * 33);
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${K.mark}" ${T(P.tip(dshort(o.dt), hu.weekdays[wdIdx(o.dt)], o.load, nf(o.km, 1)))}/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="15" fill="${onMark(K.mark)}" pointer-events="none">${o.load}</text><text x="${cx}" y="${cy + 50}" text-anchor="middle" class="lb b">${dshort(o.dt)}</text><text x="${cx}" y="${cy + 64}" text-anchor="middle" class="sm">${o.km > 0 ? nf(o.km, 1) + ' km' : P.other}</text>`;
  });
  s += `<text x="0" y="12" class="lb">${P.lbl}</text>`;
  const we = days.filter((o) => wdIdx(o.dt) >= 5).length;
  return {
    svg: `<svg viewBox="0 0 360 330" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(dshort(days[0].dt), days[0].load, nf(days[0].km, 1), days.length, we),
    table: { h: P.th, r: days.map((o) => [dshort(o.dt), o.load, nf(o.km, 1)]) },
  };
};
