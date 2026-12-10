import { hu } from '../i18n/hu';
import { T } from '../lib/format';
import { runDaysPerWeek } from '../lib/stats';
import { SANS, onMark, type ChartFn } from './common';

const P = hu.posters.c14;

/** 14 · How many (full) weeks had 0…7 run days. */
export const c14: ChartFn = (m, K) => {
  const { counts: cnt, weeks } = runDaysPerWeek(m);
  if (weeks < 2 || !m.runs.length) return null;
  const max = Math.max(...cnt),
    mode = cnt.indexOf(max);
  let s = '';
  cnt.forEach((c, k) => {
    const cx = 45 + (k % 4) * 90,
      cy = 70 + Math.floor(k / 4) * 150;
    s += c
      ? `<circle cx="${cx}" cy="${cy}" r="${Math.max(9, Math.sqrt(c / max) * 40)}" fill="${K.mark}" ${T(P.tip(k, c))}/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="17" fill="${onMark(K.mark)}" pointer-events="none">${c}</text>`
      : `<circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="3 3"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" class="lb">0</text>`;
    s += `<text x="${cx}" y="${cy + 62}" text-anchor="middle" class="lb b">${P.days(k)}</text>`;
  });
  s += `<text x="0" y="12" class="lb">${P.lbl}</text>`;
  return {
    svg: `<svg viewBox="0 0 360 290" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(mode, max, weeks, cnt[5] + cnt[6] + cnt[7]),
    table: { h: P.th, r: cnt.map((c, k) => [k, c]) },
  };
};
