import { DEMO_RAW } from './demoRaw';
import type { Act, Dataset } from './types';

const SPORT: Record<string, string> = {
  R: 'Run',
  W: 'Walk',
  B: 'Ride',
  Y: 'Yoga',
  N: 'NordicSki',
  S: 'Swim',
};

/** Converts the reference prototype's RAW block into the same `Act` type the Strava mapper produces. */
export function parseDemo(raw: string = DEMO_RAW, year = 2026): Act[] {
  return raw
    .trim()
    .split('\n')
    .map((line, i) => {
      const [md, hm, t, load, secs, hr, spd] = line.trim().split(/\s+/);
      const hh = hm.slice(0, 2);
      const mi = hm.includes(':') ? hm.slice(3, 5) : '00';
      const movingSec = +secs;
      const avgSpeed = +spd;
      return {
        id: 1000 + i,
        sport: SPORT[t] ?? 'Workout',
        startLocal: `${year}-${md.slice(0, 2)}-${md.slice(2, 4)}T${hh}:${mi}:00`,
        // The prototype estimated distance as average speed × moving time; keep that so numbers match.
        km: (avgSpeed * movingSec) / 1000,
        movingSec,
        elapsedSec: movingSec,
        avgHr: +hr > 0 ? +hr : undefined,
        avgSpeed,
        sufferScore: +load,
      } satisfies Act;
    });
}

export function demoDataset(): Dataset {
  return {
    year: 2026,
    asOf: '2026-11-24',
    acts: parseDemo(),
    source: 'demo',
    loadSeed: { fitness: 35, fatigue: 25 },
    athlete: { id: 0, name: 'Minta Futó' },
  };
}
