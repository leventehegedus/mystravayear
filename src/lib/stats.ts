/**
 * All aggregation for the posters. Pure functions, no DOM, no `any`.
 * Dates are UTC-midnight `Date`s built from the activities' local wall-clock day,
 * so results never depend on the viewer's time zone.
 */
import { RUN_SPORTS, type Act, type Dataset, type Settings } from './types';

const DAY = 864e5;

export type Run = {
  id: number;
  doy: number;
  dt: Date;
  m: number;
  /** start, minutes after local midnight */
  st: number;
  km: number;
  secs: number;
  hr: number;
  /** m/s */
  spd: number;
  sport: string;
};

export type DayAgg = {
  doy: number;
  dt: Date;
  /** run km of the day */
  km: number;
  runN: number;
  /** run moving seconds */
  secs: number;
  load: number;
  runs: Run[];
};

export type LoadPoint = { doy: number; dt: Date; load: number; fitness: number; fatigue: number };

export type Model = {
  year: number;
  source: Dataset['source'];
  settings: Settings;
  /** asOf is before Dec 31 → the year is still running ("eddig" wording) */
  ongoing: boolean;
  /** day-of-year index of the last covered day (0 = Jan 1) */
  endDoy: number;
  lastDt: Date;
  /** Monday-based weekday index of Jan 1 (2026: Thursday = 3) */
  off: number;
  /** number of Monday-based week columns from the week of Jan 1 to the week of asOf */
  W: number;
  acts: { act: Act; doy: number; st: number }[];
  runs: Run[];
  /** every day with any activity */
  days: Map<number, DayAgg>;
  runDays: DayAgg[];
  totalKm: number;
  totalSecs: number;
  load: LoadPoint[];
};

export const isRun = (a: Act): boolean => RUN_SPORTS.has(a.sport);

export function parseLocal(s: string): { y: number; m: number; d: number; min: number } {
  const y = +s.slice(0, 4),
    m = +s.slice(5, 7) - 1,
    d = +s.slice(8, 10);
  const min = s.length >= 16 ? +s.slice(11, 13) * 60 + +s.slice(14, 16) : 0;
  return { y, m, d, min };
}

export const dateOf = (year: number, doy: number): Date => new Date(Date.UTC(year, 0, 1 + doy));
export const doyOf = (year: number, y: number, m: number, d: number): number =>
  Math.round((Date.UTC(y, m, d) - Date.UTC(year, 0, 1)) / DAY);

export function weekIdx(model: Pick<Model, 'off'>, doy: number): number {
  return Math.floor((doy + model.off) / 7);
}
/** day-of-year of the Monday starting week column `i` (may be negative for week 0) */
export const weekStartDoy = (model: Pick<Model, 'off'>, i: number): number => i * 7 - model.off;

/** Load of one activity: suffer score if present, otherwise moving minutes × IF². */
export function actLoad(a: Act, maxHr: number): number {
  if (a.sufferScore != null && a.sufferScore > 0) return a.sufferScore;
  const IF = a.avgHr ? Math.min(1.1, Math.max(0.5, a.avgHr / (maxHr || 190))) : 0.75;
  return (a.movingSec / 60) * IF * IF;
}

export function buildModel(ds: Dataset, settings: Settings): Model {
  const year = ds.year;
  const a = parseLocal(ds.asOf);
  const endDoy = Math.max(0, Math.min(doyOf(year, a.y, a.m, a.d), doyOf(year, year, 11, 31)));
  const off = (dateOf(year, 0).getUTCDay() + 6) % 7;

  const all = ds.acts
    .map((act) => {
      const p = parseLocal(act.startLocal);
      return { act, doy: doyOf(year, p.y, p.m, p.d), st: p.min };
    })
    .filter((x) => x.doy <= endDoy)
    .sort((x, y) => x.doy - y.doy || x.st - y.st);
  const acts = all.filter((x) => x.doy >= 0);

  const runs: Run[] = acts
    .filter((x) => isRun(x.act))
    .map(({ act, doy, st }) => {
      const dt = dateOf(year, doy);
      return {
        id: act.id,
        doy,
        dt,
        m: dt.getUTCMonth(),
        st,
        km: act.km,
        secs: act.movingSec,
        hr: act.avgHr ?? 0,
        spd: act.avgSpeed || (act.movingSec ? (act.km * 1000) / act.movingSec : 0),
        sport: act.sport,
      };
    });

  const days = new Map<number, DayAgg>();
  const dayOf = (doy: number): DayAgg => {
    let o = days.get(doy);
    if (!o) {
      o = { doy, dt: dateOf(year, doy), km: 0, runN: 0, secs: 0, load: 0, runs: [] };
      days.set(doy, o);
    }
    return o;
  };
  acts.forEach(({ act, doy }) => (dayOf(doy).load += actLoad(act, settings.maxHr)));
  runs.forEach((r) => {
    const o = dayOf(r.doy);
    o.km += r.km;
    o.runN++;
    o.secs += r.secs;
    o.runs.push(r);
  });
  const runDays = [...days.values()].filter((o) => o.runN > 0).sort((x, y) => x.doy - y.doy);

  return {
    year,
    source: ds.source,
    settings,
    ongoing: endDoy < doyOf(year, year, 11, 31),
    endDoy,
    lastDt: dateOf(year, endDoy),
    off,
    W: Math.floor((endDoy + off) / 7) + 1,
    acts,
    runs,
    days,
    runDays,
    totalKm: runs.reduce((s, r) => s + r.km, 0),
    totalSecs: runs.reduce((s, r) => s + r.secs, 0),
    load: loadSeries(all, year, endDoy, settings.maxHr, ds.loadSeed),
  };
}

/** Fitness = 42-day, fatigue = 7-day exponentially weighted average of daily load. */
export function loadSeries(
  all: { act: Act; doy: number }[],
  year: number,
  endDoy: number,
  maxHr: number,
  seed: { fitness: number; fatigue: number } = { fitness: 0, fatigue: 0 },
): LoadPoint[] {
  const first = Math.min(0, ...all.map((x) => x.doy));
  const daily = new Map<number, number>();
  all.forEach((x) => daily.set(x.doy, (daily.get(x.doy) ?? 0) + actLoad(x.act, maxHr)));
  const kF = 1 - Math.exp(-1 / 42),
    kA = 1 - Math.exp(-1 / 7);
  let f = seed.fitness,
    t = seed.fatigue;
  const out: LoadPoint[] = [];
  for (let d = first; d <= endDoy; d++) {
    const l = daily.get(d) ?? 0;
    f += (l - f) * kF;
    t += (l - t) * kA;
    if (d >= 0) out.push({ doy: d, dt: dateOf(year, d), load: l, fitness: f, fatigue: t });
  }
  return out;
}

// ---------- aggregations used by the posters ----------

export type MonthAgg = { km: number; days: number; secs: number };
export function monthly(m: Model): MonthAgg[] {
  const out = Array.from({ length: 12 }, () => ({ km: 0, days: 0, secs: 0 }));
  m.runDays.forEach((o) => {
    const x = out[o.dt.getUTCMonth()];
    x.km += o.km;
    x.secs += o.secs;
    x.days++;
  });
  return out;
}

/** Months that are complete (for averages): all 12 for a past year, else those before asOf's month. */
export const completeMonths = (m: Model): number => (m.ongoing ? m.lastDt.getUTCMonth() : 12);

export type WeekAgg = { i: number; startDoy: number; km: number; days: number; full: boolean };
export function weekly(m: Model): WeekAgg[] {
  const out: WeekAgg[] = Array.from({ length: m.W }, (_, i) => {
    const s = weekStartDoy(m, i);
    return { i, startDoy: s, km: 0, days: 0, full: s >= 0 && s + 6 <= m.endDoy };
  });
  m.runDays.forEach((o) => {
    const w = out[weekIdx(m, o.doy)];
    w.km += o.km;
    w.days++;
  });
  return out;
}

export type Bin = { km: number; n: number };
/** 48 half-hour bins; each run's km is spread over the bins its moving time covers. */
export function timeOfDayBins(runs: Run[]): Bin[] {
  const NB = 48,
    bk = Array.from({ length: NB }, () => ({ km: 0, n: 0 }));
  runs.forEach((r) => {
    const dur = r.secs / 60;
    if (dur <= 0) return;
    const s = r.st,
      e = s + dur;
    for (let b = Math.floor(s / 30); b * 30 < e; b++) {
      const lo = Math.max(s, b * 30),
        hi = Math.min(e, b * 30 + 30);
      if (hi <= lo) continue;
      const o = bk[((b % NB) + NB) % NB];
      o.km += (r.km * (hi - lo)) / dur;
      o.n++;
    }
  });
  return bk;
}

/** Busiest clock hour (two adjacent half-hour bins starting at a full hour). */
export function peakHour(bins: Bin[]): { hour: number; km: number; share: number } {
  const total = bins.reduce((s, b) => s + b.km, 0);
  const hs = Array.from({ length: 24 }, (_, i) => bins[2 * i].km + bins[2 * i + 1].km);
  const km = Math.max(...hs);
  return { hour: hs.indexOf(km), km, share: total ? km / total : 0 };
}

export const shareOfBins = (bins: Bin[], from: number, to: number): number => {
  const total = bins.reduce((s, b) => s + b.km, 0);
  return total ? bins.slice(from, to).reduce((s, b) => s + b.km, 0) / total : 0;
};

/** Runs usable for pace/HR statistics: ≥ 0.5 km (GPS noise), with speed. */
export const paceRuns = (m: Model, minSecs = 0): Run[] =>
  m.runs.filter((r) => r.km >= 0.5 && r.spd > 0 && r.secs >= minSecs);

export const paceOf = (r: Run): number => 1000 / r.spd;

/** Share of km run faster than the given pace thresholds (s/km), computed directly. */
export function fasterThanShare(runs: Run[], paceSec: number): number {
  const tot = runs.reduce((s, r) => s + r.km, 0);
  return tot ? runs.filter((r) => paceOf(r) < paceSec).reduce((s, r) => s + r.km, 0) / tot : 0;
}

export const PACE_EDGES = [0, 240, 270, 300, 330, 360, 390, Infinity];
export function kmByPace(runs: Run[], edges = PACE_EDGES): number[] {
  return edges.slice(0, -1).map((lo, i) =>
    runs
      .filter((r) => {
        const p = paceOf(r);
        return p >= lo && p < edges[i + 1];
      })
      .reduce((s, r) => s + r.km, 0),
  );
}

/** Histogram of run days by daily km in `step` km bins; last bin is open (`max+`). */
export function dayKmHistogram(runDays: DayAgg[], step = 2, max = 20): number[] {
  const n = Math.ceil(max / step) + 1,
    out = Array(n).fill(0) as number[];
  runDays.forEach((o) => out[Math.min(n - 1, Math.floor(o.km / step))]++);
  return out;
}

export function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b),
    h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}

export function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return NaN;
  let sx = 0,
    sy = 0,
    sxx = 0,
    syy = 0,
    sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
    sxx += xs[i] * xs[i];
    syy += ys[i] * ys[i];
    sxy += xs[i] * ys[i];
  }
  const den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  return den ? (n * sxy - sx * sy) / den : NaN;
}

export type Snap = { km: number; race?: 'marathon' | 'half' | '10k' | '5k' };
const RACES: [number, number, number, Snap['race']][] = [
  [42.0, 43.0, 42.195, 'marathon'],
  [20.9, 21.8, 21.0975, 'half'],
  [9.95, 10.3, 10, '10k'],
  [4.95, 5.2, 5, '5k'],
];
/** Race-distance snapping: a tracked 42.5 km marathon is shown as 42.195 km. */
export function snapRace(km: number, enabled: boolean): Snap {
  if (enabled) for (const [lo, hi, d, race] of RACES) if (km >= lo && km <= hi) return { km: d, race };
  return { km };
}

export type LongRun = Run & { shown: number; race?: Snap['race']; pace: number };
export function longestRuns(m: Model, n = 10): LongRun[] {
  return [...m.runs]
    .sort((a, b) => b.km - a.km)
    .slice(0, n)
    .map((r) => {
      const s = snapRace(r.km, m.settings.snapRaces);
      return { ...r, shown: s.km, race: s.race, pace: s.km > 0 ? r.secs / s.km : 0 };
    });
}

/** How many full weeks had k run days (k = 0…7). */
export function runDaysPerWeek(m: Model): { counts: number[]; weeks: number } {
  const full = weekly(m).filter((w) => w.full);
  const counts = Array(8).fill(0) as number[];
  full.forEach((w) => counts[w.days]++);
  return { counts, weeks: full.length };
}

export type SportAgg = { key: string; hours: number; n: number; load: number };
export const SPORT_GROUP: Record<string, string> = {
  Run: 'run',
  TrailRun: 'run',
  VirtualRun: 'run',
  Ride: 'ride',
  VirtualRide: 'ride',
  MountainBikeRide: 'ride',
  GravelRide: 'ride',
  EBikeRide: 'ride',
  EMountainBikeRide: 'ride',
  Velomobile: 'ride',
  Handcycle: 'ride',
  Walk: 'walk',
  Hike: 'hike',
  Swim: 'swim',
  Yoga: 'yoga',
  Pilates: 'yoga',
  NordicSki: 'ski',
  BackcountrySki: 'ski',
  AlpineSki: 'ski',
  WeightTraining: 'strength',
  Crossfit: 'strength',
  Workout: 'workout',
  HighIntensityIntervalTraining: 'workout',
  Elliptical: 'workout',
  StairStepper: 'workout',
  Rowing: 'row',
  VirtualRow: 'row',
};
/** Total moving hours per sport group, top 5 + "other", sorted by hours. */
export function sportTotals(m: Model, maxGroups = 6): SportAgg[] {
  const g = new Map<string, SportAgg>();
  m.acts.forEach(({ act }) => {
    const key = SPORT_GROUP[act.sport] ?? 'other';
    const o = g.get(key) ?? { key, hours: 0, n: 0, load: 0 };
    o.hours += act.movingSec / 3600;
    o.n++;
    o.load += actLoad(act, m.settings.maxHr);
    g.set(key, o);
  });
  const list = [...g.values()].filter((o) => o.hours > 0).sort((a, b) => b.hours - a.hours);
  if (list.length <= maxGroups) return list;
  const head = list.slice(0, maxGroups - 1).filter((o) => o.key !== 'other');
  const rest = list.filter((o) => !head.includes(o));
  const other = rest.reduce(
    (a, o) => ({ ...a, hours: a.hours + o.hours, n: a.n + o.n, load: a.load + o.load }),
    {
      key: 'other',
      hours: 0,
      n: 0,
      load: 0,
    },
  );
  return [...head, other].sort((a, b) => b.hours - a.hours);
}

/** Cumulative run km per day of year (index 0 … endDoy). */
export function cumulativeKm(m: Model): number[] {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i <= m.endDoy; i++) {
    t += m.days.get(i)?.km ?? 0;
    out.push(t);
  }
  return out;
}

/** Milestone step: 1000 km, or smaller for short years so there are at least two. */
export function milestoneStep(total: number): number {
  return [1000, 500, 250, 100, 50, 25, 10].find((s) => total / s >= 2) ?? 10;
}

/** Easy runs: slower than the year's median run pace. Monthly time-weighted average pace. */
export function easyRunsMonthly(m: Model): {
  medianPace: number;
  months: { n: number; pace: number | null }[];
  slope: number;
} {
  const R = paceRuns(m, 600);
  const medianPace = median(R.map(paceOf));
  const easy = R.filter((r) => paceOf(r) > medianPace);
  const MC = m.lastDt.getUTCMonth() + 1;
  const months = Array.from({ length: MC }, (_, mo) => {
    const a = easy.filter((r) => r.m === mo);
    const km = a.reduce((s, r) => s + r.km, 0);
    return { n: a.length, pace: a.length >= 2 && km > 0 ? a.reduce((s, r) => s + r.secs, 0) / km : null };
  });
  const pts = months
    .map((o, i) => [i, o.pace] as const)
    .filter((p): p is readonly [number, number] => p[1] != null);
  let slope = 0;
  if (pts.length >= 2) {
    const n = pts.length,
      mx = pts.reduce((s, p) => s + p[0], 0) / n,
      my = pts.reduce((s, p) => s + p[1], 0) / n;
    const num = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0),
      den = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    slope = den ? num / den : 0;
  }
  return { medianPace, months, slope };
}

export type LoadDay = { doy: number; dt: Date; load: number; km: number };
/** Ten highest-load days; km uses race snapping like poster 10. */
export function topLoadDays(m: Model, n = 10): LoadDay[] {
  return [...m.days.values()]
    .filter((o) => o.load > 0)
    .sort((a, b) => b.load - a.load)
    .slice(0, n)
    .map((o) => ({
      doy: o.doy,
      dt: o.dt,
      load: Math.round(o.load),
      km: o.runs.reduce((s, r) => s + snapRace(r.km, m.settings.snapRaces).km, 0),
    }));
}

export type HalfStats = {
  i0: number;
  i1: number;
  best: number;
  bEnd: number;
  gap: number;
  gEnd: number;
  act: number;
  rd: number;
  km: number;
  nd: number;
};
/** Streaks and counts for a day range (inclusive), used by the calendar panorama halves. */
export function rangeStats(m: Model, i0: number, i1: number): HalfStats {
  let best = 0,
    cur = 0,
    bEnd = i0,
    gap = 0,
    gcur = 0,
    gEnd = i0,
    act = 0,
    rd = 0,
    km = 0;
  for (let i = i0; i <= i1; i++) {
    const o = m.days.get(i),
      has = !!o && o.runN > 0;
    if (o) act++;
    if (has) {
      rd++;
      km += o.km;
      cur++;
      gcur = 0;
      if (cur > best) {
        best = cur;
        bEnd = i;
      }
    } else {
      cur = 0;
      gcur++;
      if (gcur > gap) {
        gap = gcur;
        gEnd = i;
      }
    }
  }
  return { i0, i1, best, bEnd, gap, gEnd, act, rd, km, nd: Math.max(0, i1 - i0 + 1) };
}

/** Week column where the panorama is cut in two (second half starts at this column). */
export const panoramaSplit = (W: number): number => Math.ceil(W / 2);
