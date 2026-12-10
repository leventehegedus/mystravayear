/**
 * GET /api/activities?year=YYYY&page=N → one page (≤200) of the year's activities in compact form.
 * The browser asks page by page so it can show progress; a year is usually 2–6 pages.
 * The window starts 60 days before Jan 1 so the load model (poster 4) has a warm-up.
 */
import { mapStravaActivity, yearWindow, type StravaSummaryActivity } from '../src/lib/strava.js';
import { json, readSession } from './_lib/session.js';
import { errorResponse, withStrava } from './_lib/strava.js';

export const PER_PAGE = 200;

export async function GET(req: Request): Promise<Response> {
  const u = new URL(req.url);
  const year = Number(u.searchParams.get('year'));
  const page = Math.max(1, Number(u.searchParams.get('page') ?? 1) || 1);
  const thisYear = new Date().getUTCFullYear();
  if (!Number.isInteger(year) || year < 2009 || year > thisYear) return json({ error: 'bad_year' }, 400);
  const s = await readSession(req);
  if (!s) return json({ error: 'unauthorized' }, 401);
  try {
    const { after, before } = yearWindow(year);
    const q = new URLSearchParams({
      after: String(after),
      before: String(before),
      page: String(page),
      per_page: String(PER_PAGE),
    });
    const { result, setCookie } = await withStrava(req, s, (get) =>
      get<StravaSummaryActivity[]>(`/athlete/activities?${q}`),
    );
    const headers = new Headers();
    setCookie.forEach((c) => headers.append('set-cookie', c));
    return json({ page, done: result.length < PER_PAGE, acts: result.map(mapStravaActivity) }, 200, headers);
  } catch (e) {
    return errorResponse(req, e);
  }
}
