/** GET /api/auth/logout → clear the session cookie and go home. */
import { appUrl, clearCookie, redirect, SESSION_COOKIE } from '../_lib/session.js';

export function GET(req: Request): Response {
  return redirect(`${appUrl(req)}/`, [clearCookie(req, SESSION_COOKIE)]);
}
