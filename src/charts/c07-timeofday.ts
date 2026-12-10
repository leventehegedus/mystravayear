import { hu } from '../i18n/hu';
import { nf, T, tm } from '../lib/format';
import { peakHour, shareOfBins, timeOfDayBins } from '../lib/stats';
import { SANS, type ChartFn } from './common';

const P = hu.posters.c7;

/** 7 · Ring of 48 half-hour bins; center shows the busiest clock hour. */
export const c7: ChartFn = (m, K) => {
  const runs = m.runs.filter((r) => r.secs > 0);
  if (!runs.length || !(m.totalKm > 0)) return null;
  const bk = timeOfDayBins(runs),
    NB = bk.length;
  const max = Math.max(...bk.map((o) => o.km)),
    pk = peakHour(bk),
    cx = 180,
    cy = 165,
    Rr = 104;
  let s = `<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  bk.forEach((o, b) => {
    const a = ((b + 0.5) / NB) * 2 * Math.PI - Math.PI / 2,
      x = cx + Rr * Math.cos(a),
      y = cy + Rr * Math.sin(a);
    s += o.km
      ? `<circle cx="${x}" cy="${y}" r="${Math.max(2, Math.sqrt(o.km / max) * 13)}" fill="${K.mark}" stroke="${K.bg}" stroke-width="1.5" ${T(P.tip(tm(b * 30), tm(b * 30 + 30), nf(o.km), o.n))}/>`
      : `<circle cx="${x}" cy="${y}" r="1.4" fill="currentColor" opacity=".4"/>`;
  });
  for (let h = 0; h < 24; h += 3) {
    const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
    s += `<text x="${cx + (Rr + 30) * Math.cos(a)}" y="${cy + (Rr + 30) * Math.sin(a) + 4}" text-anchor="middle" class="lb b">${h}</text>`;
  }
  const from = tm(pk.hour * 60),
    to = tm(pk.hour * 60 + 60);
  s += `<text x="${cx}" y="${cy - 6}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="21" fill="currentColor">${from}–${to}</text><text x="${cx}" y="${cy + 14}" text-anchor="middle" class="lb">${P.peakLbl}</text><text x="${cx}" y="${cy + 32}" text-anchor="middle" class="lb b">${P.share(nf(pk.share * 100))}</text>`;
  const mor = shareOfBins(bk, 10, 22),
    eve = shareOfBins(bk, 32, 44);
  return {
    svg: `<svg viewBox="0 0 360 330" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(from, to, nf(pk.share * 100), nf(mor * 100), nf(eve * 100)),
    table: {
      h: P.th,
      r: bk
        .map((o, b) => [tm(b * 30) + '–' + tm(b * 30 + 30), nf(o.km, 1), o.n])
        .filter((r) => (r[2] as number) > 0),
    },
  };
};
