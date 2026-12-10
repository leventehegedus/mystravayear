import { hu } from '../i18n/hu';
import { nf, pc } from '../lib/format';
import { SANS, COL, type ChartFn } from './common';

const P = hu.posters.c1;

/** 1 · Title: one big circle with the year's run km. */
export const c1: ChartFn = (m, K) => {
  if (!m.runs.length || m.totalKm <= 0) return null;
  const { totalKm, totalSecs, runDays } = m;
  const stats: [number, string, string][] = [
    [60, nf(runDays.length), P.days],
    [180, nf(totalSecs / 3600), P.hours],
    [300, pc(totalKm ? totalSecs / totalKm : 0), P.pace],
  ];
  const svg = `<svg viewBox="0 0 360 340" role="img" aria-label="${P.aria}">
  <circle cx="180" cy="140" r="130" fill="${K.mark}"/>
  <text x="180" y="150" text-anchor="middle" class="big" fill="${COL.inkL}">${nf(totalKm)}</text>
  <text x="180" y="180" text-anchor="middle" class="mid" fill="${COL.inkL}">${P.kmRun}</text>
  ${stats
    .map(
      ([x, v, l]) =>
        `<text x="${x}" y="300" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="22" fill="currentColor">${v}</text><text x="${x}" y="320" text-anchor="middle" class="sm">${l}</text>`,
    )
    .join('')}
  </svg>`;
  return {
    svg,
    take: P.take(m.ongoing, nf(totalKm), runDays.length),
    table: {
      h: P.th,
      r: [
        [P.rows[0], nf(totalKm, 1)],
        [P.rows[1], runDays.length],
        [P.rows[2], nf(totalSecs / 3600, 1)],
        [P.rows[3], pc(totalKm ? totalSecs / totalKm : 0)],
      ],
    },
  };
};
