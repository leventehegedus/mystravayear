import { beforeAll, describe, expect, it } from 'vitest';
import { GET as callback } from '../auth/callback';
import { GET as login } from '../auth/login';
import { GET as me } from '../me';
import { seal, SESSION_COOKIE, unseal, type Session } from './session';

const S: Session = { aid: 7, at: 'ACCESS-TOKEN', rt: 'REFRESH-TOKEN', exp: 2e9, name: 'Teszt Elek' };

beforeAll(() => {
  process.env.SESSION_SECRET = 'x'.repeat(40);
  process.env.STRAVA_CLIENT_ID = '123';
  process.env.STRAVA_CLIENT_SECRET = 'secret';
  process.env.APP_URL = 'https://futas.example';
});

describe('session cookie', () => {
  it('round-trips and is opaque', async () => {
    const tok = await seal(S);
    expect(tok).not.toContain('ACCESS-TOKEN');
    expect(await unseal(tok)).toMatchObject(S);
  });
  it('rejects tampered or foreign tokens', async () => {
    const tok = await seal(S);
    expect(await unseal(tok.slice(0, -4) + 'AAAA')).toBeNull();
    expect(await unseal('garbage')).toBeNull();
  });
});

describe('auth endpoints', () => {
  it('login redirects to Strava with state cookie (httpOnly, Secure)', () => {
    const r = login(new Request('https://futas.example/api/auth/login'));
    expect(r.status).toBe(302);
    const loc = new URL(r.headers.get('location')!);
    expect(loc.host).toBe('www.strava.com');
    expect(loc.searchParams.get('scope')).toBe('read,activity:read_all');
    const state = loc.searchParams.get('state');
    const c = r.headers.get('set-cookie')!;
    expect(c).toContain(`fp_state=${state}`);
    expect(c).toMatch(/HttpOnly/);
    expect(c).toMatch(/Secure/);
  });
  it('callback rejects a state mismatch', async () => {
    const r = await callback(
      new Request('https://futas.example/api/auth/callback?state=a&code=c&scope=read,activity:read_all', {
        headers: { cookie: 'fp_state=b' },
      }),
    );
    expect(r.headers.get('location')).toBe('https://futas.example/?error=state');
  });
  it('/api/me never returns tokens', async () => {
    const r = await me(
      new Request('https://futas.example/api/me', {
        headers: { cookie: `${SESSION_COOKIE}=${await seal(S)}` },
      }),
    );
    const body = await r.text();
    expect(r.status).toBe(200);
    expect(body).toContain('Teszt Elek');
    expect(body).not.toMatch(/TOKEN/);
  });
  it('/api/me is 401 without a session', async () => {
    expect((await me(new Request('https://futas.example/api/me'))).status).toBe(401);
  });
});
