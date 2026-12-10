import { hu } from '../i18n/hu';
import { nf, T } from '../lib/format';
import { fasterThanShare, kmByPace, paceRuns } from '../lib/stats';
import type { ChartFn } from './common';

const P = hu.posters.c15;

/** 15 · km by pace band (runs ≥ 10 min). Both "faster than" shares are computed directly from runs. */
export const c15: ChartFn = (m, K) => {
  const R = paceRuns(m, 600);
  if (R.length < 3) return null;
  const kb = kmByPace(R),
    tot = kb.reduce((a, x) => a + x, 0),
    max = Math.max(...kb);
  let s = '';
  kb.forEach((v, i) => {
    const y = 34 + i * 40,
      L = (v / max) * 170;
    s += `<text x="0" y="${y + 4}" class="lb">${P.names[i]}</text><rect x="118" y="${y - 10}" width="${Math.max(L, 3)}" height="20" rx="10" fill="${K.mark}" ${T(P.tip(P.names[i], nf(v), nf((v / tot) * 100)))}/><text x="${118 + Math.max(L, 3) + 8}" y="${y + 4}" class="lb b">${nf(v)} km</text>`;
  });
  s += `<text x="0" y="12" class="lb">${P.lbl}</text>`;
  const bi = kb.indexOf(max);
  const f500 = fasterThanShare(R, 300),
    f430 = fasterThanShare(R, 270);
  return {
    svg: `<svg viewBox="0 0 360 320" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(nf((kb[bi] / tot) * 100), P.names[bi], nf(f500 * 100), nf(f430 * 100)),
    table: { h: P.th, r: P.names.map((n, i) => [n, nf(kb[i], 1), nf((kb[i] / tot) * 100)]) },
  };
};
