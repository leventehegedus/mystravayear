/** Encrypted session cookie (JWE, A256GCM). No database: the cookie is the session. */
import { EncryptJWT, jwtDecrypt } from 'jose';

export type Session = {
  /** athlete id */
  aid: number;
  /** access token */
  at: string;
  /** refresh token */
  rt: string;
  /** access token expiry, epoch seconds */
  exp: number;
  name?: string;
  avatar?: string;
  createdYear?: number;
};

export const SESSION_COOKIE = 'fp_sess';
export const STATE_COOKIE = 'fp_state';
const MAX_AGE = 60 * 60 * 24 * 30;

let keyP: Promise<Uint8Array> | null = null;
function key(): Promise<Uint8Array> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  keyP ??= crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)).then((b) => new Uint8Array(b));
  return keyP;
}

export async function seal(s: Session): Promise<string> {
  return new EncryptJWT({ s })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .encrypt(await key());
}

export async function unseal(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, await key());
    const s = payload.s as Session | undefined;
    return s && typeof s.at === 'string' && typeof s.rt === 'string' ? s : null;
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  (req.headers.get('cookie') ?? '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

/** Secure everywhere except plain-http localhost during development. */
export function isSecure(req: Request): boolean {
  const u = new URL(req.url);
  return (
    u.protocol === 'https:' ||
    req.headers.get('x-forwarded-proto') === 'https' ||
    !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)
  );
}

export function cookie(req: Request, name: string, value: string, maxAge: number): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    isSecure(req) ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export const sessionCookie = async (req: Request, s: Session): Promise<string> =>
  cookie(req, SESSION_COOKIE, await seal(s), MAX_AGE);
export const clearCookie = (req: Request, name: string): string => cookie(req, name, '', 0);

export async function readSession(req: Request): Promise<Session | null> {
  return unseal(parseCookies(req)[SESSION_COOKIE]);
}

export function appUrl(req: Request): string {
  return (process.env.APP_URL || new URL(req.url).origin).replace(/\/$/, '');
}

export function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  const h = new Headers(headers);
  h.set('content-type', 'application/json; charset=utf-8');
  h.set('cache-control', 'no-store');
  return new Response(JSON.stringify(body), { status, headers: h });
}

export function redirect(location: string, cookies: string[] = []): Response {
  const h = new Headers({ location, 'cache-control': 'no-store' });
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(null, { status: 302, headers: h });
}
