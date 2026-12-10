/** Browser-side API client and the per-year activity loader (paged, with progress and IndexedDB cache). */
import { del, get, set } from 'idb-keyval';
import type { Act, Athlete, Dataset } from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public retryAfter = 0,
  ) {
    super(code);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { error?: string; retryAfter?: number };
    throw new ApiError(
      r.status,
      body.error ?? 'generic',
      body.retryAfter ?? Number(r.headers.get('retry-after') ?? 0),
    );
  }
  return (await r.json()) as T;
}

export async function getMe(): Promise<Athlete | null> {
  try {
    return await call<Athlete>('/api/me');
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

export const deauthorize = (): Promise<unknown> => call('/api/auth/deauthorize', { method: 'POST' });

const cacheKey = (athleteId: number, year: number) => `acts:${athleteId}:${year}`;

export async function cachedYear(athleteId: number, year: number): Promise<Dataset | undefined> {
  try {
    return await get<Dataset>(cacheKey(athleteId, year));
  } catch {
    return undefined;
  }
}

export const dropCachedYear = (athleteId: number, year: number): Promise<void> =>
  del(cacheKey(athleteId, year)).catch(() => {});

const todayLocal = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Pages through `/api/activities` for one year, reporting the running count. */
export async function fetchYear(
  athlete: Athlete,
  year: number,
  onProgress: (n: number) => void,
  signal?: AbortSignal,
): Promise<Dataset> {
  const acts: Act[] = [];
  for (let page = 1; page < 100; page++) {
    const r = await call<{ done: boolean; acts: Act[] }>(`/api/activities?year=${year}&page=${page}`, {
      signal,
    });
    acts.push(...r.acts);
    onProgress(acts.filter((a) => a.startLocal.startsWith(String(year))).length);
    if (r.done) break;
  }
  const today = todayLocal();
  const ds: Dataset = {
    year,
    asOf: today.startsWith(String(year)) ? today : `${year}-12-31`,
    acts,
    source: 'strava',
    athlete,
    fetchedAt: new Date().toISOString(),
  };
  await set(cacheKey(athlete.id, year), ds).catch(() => {});
  return ds;
}
