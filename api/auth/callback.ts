/** GET /api/auth/callback → check state, exchange the code, set the encrypted session cookie. */
import { appUrl, clearCookie, parseCookies, redirect, sessionCookie, STATE_COOKIE } from '../_lib/session.js';
import { exchangeCode, StravaError } from '../_lib/strava.js';

export async function GET(req: Request): Promise<Response> {
  const u = new URL(req.url);
  const home = appUrl(req);
  const clearState = clearCookie(req, STATE_COOKIE);
  const state = u.searchParams.get('state');
  if (!state || state !== parseCookies(req)[STATE_COOKIE])
    return redirect(`${home}/?error=state`, [clearState]);
  if (u.searchParams.get('error')) return redirect(`${home}/?error=denied`, [clearState]);
  const scope = u.searchParams.get('scope') ?? '';
  if (!scope.includes('activity:read')) return redirect(`${home}/?error=scope`, [clearState]);
  const code = u.searchParams.get('code');
  if (!code) return redirect(`${home}/?error=denied`, [clearState]);
  try {
    const s = await exchangeCode(code);
    return redirect(`${home}/posters`, [clearState, await sessionCookie(req, s)]);
  } catch (e) {
    const code = e instanceof StravaError && e.code === 'rate_limit' ? 'rate_limit' : 'generic';
    return redirect(`${home}/?error=${code}`, [clearState]);
  }
}
