/** GET /api/me → the logged-in athlete (name, avatar) or 401. Never returns tokens. */
import { json, readSession } from './_lib/session.js';

export async function GET(req: Request): Promise<Response> {
  const s = await readSession(req);
  if (!s) return json({ error: 'unauthorized' }, 401);
  return json({ id: s.aid, name: s.name ?? '', avatar: s.avatar, createdYear: s.createdYear });
}
