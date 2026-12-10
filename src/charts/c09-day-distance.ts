import { hu } from '../i18n/hu';
import { nf, T } from '../lib/format';
import { dayKmHistogram, median } from '../lib/stats';
import type { ChartFn } from './common';

const P = hu.posters.c9;
const STEP = 2,
  MAX = 20;

/** 9 · Histogram of run days by daily km (2 km bins), built of dots. */
export const c9: ChartFn = (m, K) => {
  if (m.runDays.length < 3 || !(m.totalKm > 0)) return null;
  const cnt = dayKmHistogram(m.runDays, STEP, MAX),
    nb = cnt.length,
    max = Math.max(...cnt);
  const names = cnt.map((_, i) => (i === nb - 1 ? `${MAX}+` : `${i * STEP}–${(i + 1) * STEP}`));
  const unit = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 25, 50].find((u) => max / u <= 17) ?? 50,
    base = 280,
    x0 = 36,
    bw = (348 - x0) / nb;
  let s = '';
  cnt.forEach((c, i) => {
    const cx = x0 + i * bw + bw / 2,
      full = Math.floor(c / unit),
      fr = c / unit - full,
      tip = T(P.tip(names[i], c));
    for (let k = 0; k < full; k++)
      s += `<circle cx="${cx}" cy="${base - 8 - k * 14}" r="5.5" fill="${K.mark}" ${tip}/>`;
    if (fr > 0)
      s += `<circle cx="${cx}" cy="${base - 8 - full * 14}" r="${5.5 * Math.sqrt(fr)}" fill="${K.mark}" ${tip}/>`;
    if (c)
      s += `<text x="${cx}" y="${base - 14 * (full + (fr > 0 ? 1 : 0)) - 6}" text-anchor="middle" class="lb b halo">${c}</text>`;
    s += `<text x="${cx}" y="298" text-anchor="middle" class="sm">${i === nb - 1 ? `${MAX}+` : i * STEP}</text>`;
  });
  s += `<line x1="${x0}" x2="348" y1="${base}" y2="${base}" stroke="currentColor" stroke-width="1.5"/><text x="190" y="316" text-anchor="middle" class="lb">${P.xLbl}</text><text x="${x0}" y="12" class="lb">${P.unit(unit)}</text>`;
  const med = median(m.runDays.map((o) => o.km)),
    bi = cnt.indexOf(max);
  return {
    svg: `<svg viewBox="0 0 360 324" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(names[bi], nf((max / m.runDays.length) * 100), nf(med, 1)),
    table: { h: P.th, r: names.map((n, i) => [n, cnt[i]]) },
  };
};
