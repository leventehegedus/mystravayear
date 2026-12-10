/** POST /api/auth/deauthorize → revoke the app's access at Strava and clear the cookie. */
import { clearCookie, json, readSession, SESSION_COOKIE } from '../_lib/session.js';
import { deauthorize, ensureFresh } from '../_lib/strava.js';

export async function POST(req: Request): Promise<Response> {
  const s = await readSession(req);
  if (s) {
    try {
      const { s: fresh } = await ensureFresh(s);
      await deauthorize(fresh.at);
    } catch {
      // already revoked or expired: nothing left to revoke
    }
  }
  return json({ ok: true }, 200, { 'set-cookie': clearCookie(req, SESSION_COOKIE) });
}
