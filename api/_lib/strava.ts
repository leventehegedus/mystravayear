/** Server-side Strava API client: OAuth token exchange/refresh and authenticated GETs. */
import type { StravaAthlete } from '../../src/lib/strava.js';
import { clearCookie, json, sessionCookie, SESSION_COOKIE, type Session } from './session.js';

const OAUTH = 'https://www.strava.com/oauth';
const API = 'https://www.strava.com/api/v3';

export class StravaError extends Error {
  constructor(
    public status: number,
    public code: 'unauthorized' | 'rate_limit' | 'revoked' | 'upstream' | 'config',
    public retryAfter = 0,
    /** HTTP status Strava answered with (for diagnostics) */
    public upstream = 0,
  ) {
    super(code);
  }
}

function creds(): { client_id: string; client_secret: string } {
  const client_id = process.env.STRAVA_CLIENT_ID,
    client_secret = process.env.STRAVA_CLIENT_SECRET;
  if (!client_id || !client_secret) throw new StravaError(500, 'config');
  return { client_id, client_secret };
}

export function authorizeUrl(state: string, redirectUri: string): string {
  const q = new URLSearchParams({
    client_id: creds().client_id,
    redirect_uri: redirectUri,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: 'read,activity:read_all',
    state,
  });
  return `${OAUTH}/authorize?${q}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: StravaAthlete;
};

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const r = await fetch(`${OAUTH}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...creds(), ...body }),
  });
  if (r.status === 400 || r.status === 401) throw new StravaError(401, 'revoked');
  if (r.status === 429) throw new StravaError(429, 'rate_limit', retryAfter(r));
  if (!r.ok) {
    console.error('strava token error', r.status, (await r.text()).slice(0, 500));
    throw new StravaError(502, 'upstream', 0, r.status);
  }
  return (await r.json()) as TokenResponse;
}

export async function exchangeCode(code: string): Promise<Session> {
  const t = await tokenRequest({ code, grant_type: 'authorization_code' });
  const a = t.athlete;
  return {
    aid: a?.id ?? 0,
    at: t.access_token,
    rt: t.refresh_token,
    exp: t.expires_at,
    name: a ? [a.firstname, a.lastname].filter(Boolean).join(' ') : undefined,
    avatar: a?.profile_medium || a?.profile,
    createdYear: a?.created_at ? new Date(a.created_at).getUTCFullYear() : undefined,
  };
}

/** Refreshes the access token when it expires within 5 minutes (they last 6 h). */
export async function ensureFresh(s: Session, force = false): Promise<{ s: Session; changed: boolean }> {
  if (!force && s.exp - 300 > Date.now() / 1000) return { s, changed: false };
  const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: s.rt });
  return { s: { ...s, at: t.access_token, rt: t.refresh_token, exp: t.expires_at }, changed: true };
}

/** Seconds until Strava's rate-limit window resets (15-minute windows; daily resets at UTC midnight). */
export function retryAfter(r: Response): number {
  const usage = (r.headers.get('x-ratelimit-usage') ?? '').split(',').map(Number);
  const limit = (r.headers.get('x-ratelimit-limit') ?? '').split(',').map(Number);
  const now = new Date();
  if (usage[1] && limit[1] && usage[1] >= limit[1]) {
    const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    return Math.ceil((midnight - now.getTime()) / 1000);
  }
  const q = 15 * 60;
  return q - (Math.floor(now.getTime() / 1000) % q);
}

async function get<T>(path: string, at: string): Promise<T> {
  const r = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${at}` } });
  if (r.status === 401) throw new StravaError(401, 'unauthorized');
  if (r.status === 429) throw new StravaError(429, 'rate_limit', retryAfter(r));
  if (!r.ok) {
    // log Strava's answer (no tokens in it) so failures are visible in the Vercel logs
    console.error('strava api error', path.split('?')[0], r.status, (await r.text()).slice(0, 500));
    throw new StravaError(502, 'upstream', 0, r.status);
  }
  return (await r.json()) as T;
}

/**
 * Runs an authenticated Strava call for a session: refreshes an expiring token first, and on a 401
 * refreshes once more and retries. Returns the result plus the Set-Cookie to send when the token changed.
 */
export async function withStrava<T>(
  req: Request,
  s: Session,
  fn: (get: <R>(path: string) => Promise<R>) => Promise<T>,
): Promise<{ result: T; setCookie: string[] }> {
  let { s: cur, changed } = await ensureFresh(s);
  const call = () => fn(<R>(p: string) => get<R>(p, cur.at));
  let result: T;
  try {
    result = await call();
  } catch (e) {
    if (!(e instanceof StravaError) || e.code !== 'unauthorized') throw e;
    ({ s: cur } = await ensureFresh(cur, true));
    changed = true;
    result = await call();
  }
  return { result, setCookie: changed ? [await sessionCookie(req, cur)] : [] };
}

/** Maps errors to JSON responses; a revoked/expired session also clears the cookie. */
export function errorResponse(req: Request, e: unknown): Response {
  if (e instanceof StravaError) {
    const headers = new Headers();
    if (e.code === 'unauthorized' || e.code === 'revoked')
      headers.append('set-cookie', clearCookie(req, SESSION_COOKIE));
    if (e.retryAfter) headers.set('retry-after', String(e.retryAfter));
    return json(
      { error: e.code, retryAfter: e.retryAfter || undefined, upstream: e.upstream || undefined },
      e.status,
      headers,
    );
  }
  console.error(e);
  return json({ error: 'server' }, 500);
}

export async function deauthorize(at: string): Promise<void> {
  await fetch(`${OAUTH}/deauthorize`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ access_token: at }),
  });
}
