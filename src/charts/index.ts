import { hu } from '../i18n/hu';
import type { Model } from '../lib/stats';
import { c1 } from './c01-title';
import { c2 } from './c02-monthly';
import { c3 } from './c03-weekly';
import { c4 } from './c04-load';
import { c5 } from './c05-sports';
import { c6 } from './c06-weekday';
import { c7 } from './c07-timeofday';
import { c8 } from './c08-pace-hr';
import { c9 } from './c09-day-distance';
import { c10 } from './c10-longest';
import { c11 } from './c11-calendar';
import { c13 } from './c13-cumulative';
import { c14 } from './c14-weekdays-count';
import { c15 } from './c15-pace-dist';
import { c16 } from './c16-easy-pace';
import { c17 } from './c17-hardest-days';
import { COL, type ChartFn, type PosterSpec, type Theme } from './common';

export type TileDef = Theme & {
  n: number;
  /** panorama: second slide number */
  n2?: number;
  group: 'basic' | 'bonus';
  wide?: boolean;
  f: ChartFn;
};

/** Instagram order: 1–10, 11–12 (panorama), 13–17. Colors exactly as in the reference. */
export const TILES: TileDef[] = [
  { n: 1, group: 'basic', bg: COL.orange, ink: COL.inkD, mark: COL.olive, f: c1 },
  { n: 2, group: 'basic', bg: COL.olive, ink: COL.inkL, mark: COL.mustard, f: c2 },
  { n: 3, group: 'basic', bg: COL.pink, ink: COL.inkD, mark: COL.navy, f: c3 },
  { n: 4, group: 'basic', bg: COL.teal, ink: COL.inkL, mark: COL.cream, f: c4 },
  { n: 5, group: 'basic', bg: COL.cream, ink: COL.inkD, mark: COL.red, f: c5 },
  { n: 6, group: 'basic', bg: COL.mustard, ink: COL.inkD, mark: COL.navy, f: c6 },
  { n: 7, group: 'basic', bg: COL.red, ink: COL.inkL, mark: COL.cream, f: c7 },
  { n: 8, group: 'basic', bg: COL.navy, ink: COL.inkL, mark: COL.pink, f: c8 },
  { n: 9, group: 'basic', bg: COL.pink, ink: COL.inkD, mark: COL.navy, f: c9 },
  { n: 10, group: 'basic', bg: COL.teal, ink: COL.inkL, mark: COL.cream, f: c10 },
  { n: 11, n2: 12, group: 'basic', bg: COL.olive, ink: COL.inkL, mark: COL.mustard, f: c11, wide: true },
  { n: 13, group: 'bonus', bg: COL.navy, ink: COL.inkL, mark: COL.orange, f: c13 },
  { n: 14, group: 'bonus', bg: COL.orange, ink: COL.inkD, mark: COL.navy, f: c14 },
  { n: 15, group: 'bonus', bg: COL.teal, ink: COL.inkL, mark: COL.cream, f: c15 },
  { n: 16, group: 'bonus', bg: COL.cream, ink: COL.inkD, mark: COL.red, f: c16 },
  { n: 17, group: 'bonus', bg: COL.mustard, ink: COL.inkD, mark: COL.navy, f: c17 },
];

export type BuiltPoster = { def: TileDef; title: string; num: string; spec: PosterSpec | null };

export function titleOf(def: TileDef, year: number): string {
  const t = hu.posters.titles[def.n];
  return typeof t === 'function' ? t(year) : t;
}

/** Builds every poster; a chart that throws is treated as "not enough data" instead of crashing the page. */
export function buildPosters(m: Model): BuiltPoster[] {
  return TILES.map((def) => {
    let spec: PosterSpec | null = null;
    try {
      spec = def.f(m, def);
    } catch (err) {
      console.error(`poster ${def.n} failed`, err);
    }
    return {
      def,
      title: titleOf(def, m.year),
      num: def.n2 ? `${def.n}–${def.n2}` : String(def.n).padStart(2, '0'),
      spec,
    };
  });
}

export { COL };
