import { hu } from '../i18n/hu';
import { dlong, dshort, esc, nf, T, wdIdx } from '../lib/format';
import { dateOf, panoramaSplit, rangeStats, weekIdx, weekStartDoy, type HalfStats } from '../lib/stats';
import type { ChartFn, PosterSpec } from './common';

const P = hu.posters.c11;

/**
 * Panorama geometry. The tile is 2160×1350 px with 2.6cqw (= 56.16 px) padding; the two stat
 * columns below have a 5.2cqw (= 112.32 px) gap centered on the seam at x = 1080.
 * The SVG uses a 720-unit viewBox stretched over the 2047.68 px content box, and each half of the
 * calendar lives inside its own 967.68 px column, so nothing ever crosses the seam.
 */
export const PANO = (() => {
  const TILE = 2160,
    PAD = TILE * 0.026,
    GAP = TILE * 0.052,
    CONTENT = TILE - 2 * PAD,
    HALF = (CONTENT - GAP) / 2,
    VW = 720,
    k = CONTENT / VW;
  return { TILE, PAD, GAP, CONTENT, HALF, VW, k, halfU: HALF / k, rightU: (HALF + GAP) / k, labelU: 24 };
})();

/** x (viewBox units) of the center of week column `c`, given split column S. */
export function columnX(c: number, S: number): number {
  const cw = (PANO.halfU - PANO.labelU) / S;
  const hx = c < S ? 0 : PANO.rightU,
    cc = c < S ? c : c - S;
  return hx + PANO.labelU + (cc + 0.5) * cw;
}

export const c11: ChartFn = (m, K) => {
  if (!(m.totalKm > 0)) return null;
  const W = m.W,
    S = panoramaSplit(W),
    cw = (PANO.halfU - PANO.labelU) / S,
    rh = 26;
  const maxD = Math.max(...m.runDays.map((o) => o.km)),
    rMax = Math.min(cw * 0.46, rh * 0.46);
  let s = '';
  for (let mo = 0; mo <= m.lastDt.getUTCMonth(); mo++) {
    const c = weekIdx(m, Math.round((Date.UTC(m.year, mo, 1) - Date.UTC(m.year, 0, 1)) / 864e5));
    s += `<text x="${columnX(c, S) - cw / 2}" y="14" class="sm">${hu.monthsShort[mo]}</text>`;
  }
  for (const hx of [0, PANO.rightU])
    hu.weekdaysShort.forEach((w, i) => (s += `<text x="${hx}" y="${42 + i * rh}" class="sm">${w}</text>`));
  for (let i = 0; i <= m.endDoy; i++) {
    const dt = dateOf(m.year, i),
      o = m.days.get(i),
      has = !!o && o.runN > 0;
    const cx = columnX(weekIdx(m, i), S),
      cy = 38 + ((i + m.off) % 7) * rh;
    const day = `${dlong(dt)}, ${hu.weekdays[wdIdx(dt)]}`;
    if (has)
      s += `<circle cx="${cx}" cy="${cy}" r="${Math.max(2.4, Math.sqrt(o.km / maxD) * rMax)}" fill="${K.mark}" ${T(`${day}\n${nf(o.km, 1)} km`)}/>`;
    else if (o)
      s += `<circle cx="${cx}" cy="${cy}" r="${cw * 0.2}" fill="none" stroke="currentColor" stroke-width="1.2" ${T(`${day} · ${P.otherWorkout}`)}/>`;
    else
      s += `<circle cx="${cx}" cy="${cy}" r="1.3" fill="currentColor" opacity=".35" ${T(`${day} · ${P.rest}`)}/>`;
  }
  const ly = 38 + 7 * rh + 8;
  for (const hx of [0, PANO.rightU])
    s += `<g transform="translate(${hx},${ly})"><circle cx="4" cy="0" r="5" fill="${K.mark}"/><text x="14" y="4" class="lb">${P.legRun}</text><circle cx="154" cy="0" r="3.2" fill="none" stroke="currentColor" stroke-width="1.2"/><text x="164" y="4" class="lb">${P.legOther}</text><circle cx="254" cy="0" r="1.2" fill="currentColor" opacity=".5"/><text x="262" y="4" class="lb">${P.legRest}</text></g>`;

  const split = weekStartDoy(m, S);
  const halves: (HalfStats | null)[] = [
    rangeStats(m, 0, Math.min(m.endDoy, split - 1)),
    split <= m.endDoy ? rangeStats(m, split, m.endDoy) : null,
  ];
  const D = (i: number) => dateOf(m.year, i);
  const half = (q: HalfStats | null) =>
    q
      ? `<div><div class="stats"><div><b>${P.days(q.best)}</b><span>${esc(P.streak(q.best ? dshort(D(q.bEnd - q.best + 1)) : '–', q.best ? dshort(D(q.bEnd)) : '–'))}</span></div><div><b>${P.days(q.gap)}</b><span>${esc(P.gap(q.gap ? dshort(D(q.gEnd)) : '–'))}</span></div><div><b>${nf(q.nd ? (q.rd / q.nd) * 100 : 0)}%</b><span>${esc(P.share(q.rd, q.nd))}</span></div></div><p class="take">${esc(P.take(dshort(D(q.i0)), dshort(D(q.i1)), q.rd, nf(q.km), q.act - q.rd))}</p></div>`
      : `<div><p class="take">${esc(P.empty)}</p></div>`;
  const extra = `<div class="halves">${halves.map(half).join('')}</div>`;

  const mt = new Map<number, { rd: number; act: number; km: number }>();
  [...m.days.values()].forEach((o) => {
    const mo = o.dt.getUTCMonth(),
      x = mt.get(mo) ?? { rd: 0, act: 0, km: 0 };
    x.act++;
    if (o.runN) {
      x.rd++;
      x.km += o.km;
    }
    mt.set(mo, x);
  });
  const spec: PosterSpec = {
    svg: `<svg viewBox="0 0 ${PANO.VW} ${ly + 14}" role="img" aria-label="${P.aria}">${s}</svg>`,
    extra,
    take: P.summary(m.runDays.length, m.endDoy + 1, nf(m.totalKm)),
    table: {
      h: P.th,
      r: [...mt.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([mo, o]) => [hu.months[mo], o.rd, o.act, nf(o.km, 1)]),
    },
  };
  return spec;
};
