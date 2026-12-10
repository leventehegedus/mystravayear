/** Strava API types (subset) and the mapper to our compact `Act`. Shared by the browser and `/api`. */
import type { Act } from './types';

export type StravaSummaryActivity = {
  id: number;
  name?: string;
  sport_type?: string;
  type?: string;
  start_date_local: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  average_heartrate?: number;
  average_speed?: number;
  suffer_score?: number | null;
  total_elevation_gain?: number;
};

export type StravaAthlete = {
  id: number;
  firstname?: string;
  lastname?: string;
  profile?: string;
  profile_medium?: string;
  created_at?: string;
};

const r2 = (x: number) => Math.round(x * 100) / 100;

export function mapStravaActivity(a: StravaSummaryActivity): Act {
  // start_date_local carries a bogus "Z": it is local wall-clock time, never convert it.
  const startLocal = a.start_date_local.replace(/Z$/, '').slice(0, 19);
  const km = (a.distance || 0) / 1000;
  const kmR = Math.round(km * 1e4) / 1e4;
  return {
    id: a.id,
    sport: a.sport_type || a.type || 'Workout',
    startLocal,
    km: kmR,
    movingSec: a.moving_time || 0,
    elapsedSec: a.elapsed_time || 0,
    avgHr: a.average_heartrate ? r2(a.average_heartrate) : undefined,
    avgSpeed: a.average_speed ?? (a.moving_time ? (km * 1000) / a.moving_time : 0),
    sufferScore: a.suffer_score ?? undefined,
    elevGain: a.total_elevation_gain ?? undefined,
    name: a.name,
  };
}

/** The year range requested from Strava: 60 days before Jan 1 (load-model warm-up) to Jan 1 next year. */
export function yearWindow(year: number): { after: number; before: number } {
  return {
    // padded by a day on each side because the window is in UTC and start_date_local is local
    after: Math.floor(Date.UTC(year, 0, 1 - 61) / 1000),
    before: Math.floor(Date.UTC(year + 1, 0, 2) / 1000),
  };
}
