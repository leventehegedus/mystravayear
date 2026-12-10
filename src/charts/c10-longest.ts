import { hu } from '../i18n/hu';
import { dshort, nf, pc, T } from '../lib/format';
import { longestRuns } from '../lib/stats';
import type { Cell, ChartFn } from './common';

const P = hu.posters.c10;

/** 10 · Ten longest runs as horizontal bars (race distances snapped, see settings). */
export const c10: ChartFn = (m, K) => {
  const top = longestRuns(m, 10).filter((r) => r.shown > 0);
  if (!top.length) return null;
  const max = Math.max(...top.map((r) => r.shown));
  let s = '';
  top.forEach((r, i) => {
    const y = 22 + i * 31,
      L = (r.shown / max) * 195;
    const tip = P.tip(
      dshort(r.dt),
      nf(r.shown, 1),
      r.race ? hu.races[r.race] : null,
      r.race ? nf(r.km, 1) : null,
      pc(r.pace),
      r.hr || null,
      Math.floor(r.secs / 3600),
      Math.round((r.secs % 3600) / 60),
    );
    s += `<text x="0" y="${y + 4}" class="lb">${dshort(r.dt)}</text><rect x="76" y="${y - 4}" width="${L}" height="8" rx="4" fill="${K.mark}" ${T(tip)}/><circle cx="${76 + L}" cy="${y}" r="7" fill="${K.mark}" stroke="${K.bg}" stroke-width="2" ${T(tip)}/><text x="${76 + L + 14}" y="${y + 4}" class="lb b">${nf(r.shown, 1)} km</text>`;
  });
  const mars = top.filter((r) => r.race === 'marathon').sort((a, b) => a.doy - b.doy);
  const nm = top.find((r) => r.race !== 'marathon');
  return {
    svg: `<svg viewBox="0 0 360 330" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: mars.length
      ? P.takeMarathon(
          mars.length,
          mars.map((r) => dshort(r.dt)),
          nm ? nf(nm.shown, 1) : null,
          nm ? dshort(nm.dt) : null,
        )
      : P.take(
          nf(top[0].shown, 1),
          dshort(top[0].dt),
          top.length,
          nf(top.reduce((a, r) => a + r.shown, 0) / top.length, 1),
        ),
    table: {
      h: m.source === 'strava' ? [...P.th, ''] : P.th,
      r: top.map((r) => {
        const row: Cell[] = [
          dshort(r.dt),
          nf(r.shown, 1),
          r.race ? nf(r.km, 1) : '',
          pc(r.pace),
          r.hr || '–',
        ];
        if (m.source === 'strava')
          row.push({ href: `https://www.strava.com/activities/${r.id}`, text: P.viewOnStrava });
        return row;
      }),
    },
  };
};
