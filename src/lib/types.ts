/** One activity, compacted from Strava's `GET /athlete/activities` SummaryActivity. */
export type Act = {
  id: number;
  /** Strava `sport_type` (falls back to `type`): Run, TrailRun, VirtualRun, Ride, Walk, … */
  sport: string;
  /** `start_date_local` as local wall-clock time, `YYYY-MM-DDTHH:MM:SS` (no zone). */
  startLocal: string;
  /** distance / 1000 */
  km: number;
  movingSec: number;
  elapsedSec: number;
  avgHr?: number;
  /** m/s */
  avgSpeed: number;
  sufferScore?: number;
  elevGain?: number;
  name?: string;
};

export type Athlete = { id: number; name: string; avatar?: string; createdYear?: number };

export type Dataset = {
  year: number;
  /** Last calendar day covered (`YYYY-MM-DD`): today for the running year, Dec 31 for past years. */
  asOf: string;
  /** Activities of the year; may also contain up to ~60 days before Jan 1 (warm-up for the load model). */
  acts: Act[];
  source: 'strava' | 'demo';
  athlete?: Athlete;
  fetchedAt?: string;
  /** Starting fitness/fatigue when no warm-up activities exist (demo: values from the prototype's Intervals.icu data). */
  loadSeed?: { fitness: number; fatigue: number };
};

export type Settings = {
  /** Snap 42.2 / 21.1 / 10 / 5 km race distances in the "longest runs" lists. */
  snapRaces: boolean;
  /** Max heart rate for the load model (intensity factor). */
  maxHr: number;
};

export const DEFAULT_SETTINGS: Settings = { snapRaces: true, maxHr: 190 };

export const RUN_SPORTS = new Set(['Run', 'TrailRun', 'VirtualRun']);
