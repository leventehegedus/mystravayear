/** GET /api/auth/login → redirect to Strava's authorize page with a CSRF state cookie. */
import { appUrl, cookie, redirect, STATE_COOKIE } from '../_lib/session.js';
import { authorizeUrl } from '../_lib/strava.js';

export function GET(req: Request): Response {
  if (
    !process.env.STRAVA_CLIENT_ID ||
    !process.env.STRAVA_CLIENT_SECRET ||
    (process.env.SESSION_SECRET ?? '').length < 32
  )
    return redirect(`${appUrl(req)}/?error=config`);
  const state = crypto.randomUUID();
  const url = authorizeUrl(state, `${appUrl(req)}/api/auth/callback`);
  return redirect(url, [cookie(req, STATE_COOKIE, state, 600)]);
}
