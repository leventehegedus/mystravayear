import { hu } from '../i18n/hu';
import { nf, T } from '../lib/format';
import { sportTotals } from '../lib/stats';
import { SANS, COL, type ChartFn } from './common';

const P = hu.posters.c5;
const PALETTE = [COL.red, COL.olive, COL.orange, COL.teal, COL.navy, COL.pink];

/** 5 · Training time per sport: circle area ∝ hours. */
export const c5: ChartFn = (m, K) => {
  const d = sportTotals(m);
  if (!d.length) return null;
  // running is always red; others take the remaining palette in rank order
  const rest = PALETTE.filter((c) => c !== COL.red);
  let ri = 0;
  const col = d.map((o) =>
    o.key === 'run' ? COL.red : d.some((x) => x.key === 'run') ? rest[ri++] : PALETTE[ri++],
  );
  const tot = d.reduce((a, o) => a + o.hours, 0);
  const pos = (i: number): [number, number] => {
    if (d.length === 1) return [180, 150];
    if (i === 0) return [100, 118];
    if (i === 1) return [268, 108];
    const n = d.length - 2,
      xs = n === 1 ? [180] : n === 2 ? [110, 250] : n === 3 ? [70, 180, 290] : [45, 135, 225, 315];
    return [xs[i - 2], 262];
  };
  let s = '';
  d.forEach((o, i) => {
    const R = Math.max(5, 82 * Math.sqrt(o.hours / d[0].hours)),
      [cx, cy] = pos(i),
      name = hu.sports[o.key] ?? o.key,
      c = col[i];
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${c}" ${c === COL.pink || c === K.bg ? `stroke="${K.ink}" stroke-width="1.5"` : ''} ${T(P.tip(name, nf(o.hours, 1), o.n, nf(o.load)))}/>`;
    if (R >= 44)
      s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="16" fill="${c === COL.pink ? COL.inkD : COL.inkL}">${name}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="lb" style="fill:${c === COL.pink ? COL.inkD : COL.inkL}">${P.hours(nf(o.hours))}</text>`;
    else
      s += `<text x="${cx}" y="${cy + R + 15}" text-anchor="middle" class="lb b">${name}</text><text x="${cx}" y="${cy + R + 28}" text-anchor="middle" class="lb">${P.hours(nf(o.hours, 1))}</text>`;
  });
  const top = d[0];
  return {
    svg: `<svg viewBox="0 0 360 336" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(
      (hu.sports[top.key] ?? top.key).toLowerCase(),
      nf((top.hours / tot) * 100),
      nf(top.hours),
      nf(tot),
    ),
    table: { h: P.th, r: d.map((o) => [hu.sports[o.key] ?? o.key, nf(o.hours, 1), o.n]) },
  };
};
