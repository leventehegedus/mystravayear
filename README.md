# Futóposztereim

A runner logs in with Strava, picks a year, and gets **17 Instagram-sized (1080×1350) retro posters** of their
running year. They can browse them, download them as PNGs (one by one or as a ZIP), and post them as a carousel.
The UI is in Hungarian.

The look and chart logic are ported from `reference-posters.html` (single-file prototype, Intervals.icu data).
The original spec is in [docs/PROMPT.md](docs/PROMPT.md).

- **Stack:** Vite + React 18 + TypeScript (strict), TanStack Query, plain CSS, Vercel serverless functions.
- **No database:** the session is an encrypted httpOnly cookie. Activities are cached only in the browser (IndexedDB).
- **Demo mode** works without login or network: `/?demo=1`, or the "Kipróbálom minta adatokkal" button.

## Quick start

```bash
npm install
cp .env.example .env      # fill in Strava credentials (below)
npm run dev               # http://localhost:5173, /api is served by a Vite middleware
```

Demo only (no Strava app needed): `npm run dev` and open http://localhost:5173/posters?demo=1

| script | what it does |
| --- | --- |
| `npm run dev` | Vite dev server + `/api/*` from the same files Vercel deploys |
| `npm test` | Vitest: stats, posters on sparse data, formatting, panorama seam, session/auth |
| `npm run lint` / `npm run typecheck` | ESLint (typescript-eslint) / `tsc -b` |
| `npm run build` | production build to `dist/` |
| `npm run export:demo` | headless Chrome renders the demo and writes all PNGs to `export/` (visual baseline; `-- --2x` for 2×) |

`export:demo` uses Playwright. On macOS 12 Playwright cannot download its own Chromium, so the script uses
the installed Google Chrome (or `CHROME_PATH`).

## Strava API application

1. Go to https://www.strava.com/settings/api and create an app.
2. **Authorization Callback Domain:** your Vercel domain (e.g. `futoposztereim.vercel.app`). For local dev,
   `localhost` is always allowed.
3. Put the values in `.env` (locally) or in the Vercel project's environment variables:

| var | |
| --- | --- |
| `STRAVA_CLIENT_ID` | from the Strava app page |
| `STRAVA_CLIENT_SECRET` | from the Strava app page. Server only, never sent to the browser |
| `SESSION_SECRET` | ≥ 32 random chars (`openssl rand -base64 32`); encrypts the session cookie |
| `APP_URL` | `http://localhost:5173` in dev, `https://<your-domain>` in production |

### Deploy to Vercel

Import the repo in Vercel (framework preset: Vite), set the four env vars, and deploy. `vercel.json` rewrites
every non-`/api` path to the SPA. Functions are `api/**/*.ts`; files under `api/_lib/` are helpers, not endpoints.

## How it works

```
browser ── /api/auth/login ──► Strava authorize (scope read,activity:read_all, random state in httpOnly cookie)
        ◄─ /api/auth/callback ─ check state, exchange code, set encrypted cookie (JWE A256GCM: athlete id, tokens, expiry)
        ── /api/me ───────────► name + avatar (never tokens)
        ── /api/activities?year=Y&page=N ──► refresh token if expiring, one Strava page (200) → compact JSON
        ── /api/auth/logout | POST /api/auth/deauthorize (revokes at Strava)
```

- The browser pages through `/api/activities` itself, so it can show "128 edzés betöltve…" while loading.
  A year is usually 2–6 requests, well inside the rate limits (100 / 15 min, 1000 / day). The result is
  cached in IndexedDB under `acts:<athleteId>:<year>`. "Frissítés" drops the cache and fetches again.
- Errors: a 401 is refreshed once and retried, then the cookie is cleared and the user is asked to log in again.
  A 429 shows "Strava korlát…" with a retry estimate based on the `X-RateLimit-*` headers.

### Code map

| path | |
| --- | --- |
| `src/lib/stats.ts` | **all aggregation**, pure and unit-tested: run days, weekly/monthly sums, time-of-day bins, load model, race snapping, streaks… |
| `src/charts/cNN-*.ts` | one pure function per poster: `(model, theme) => PosterSpec \| null` (`null` = not enough data) |
| `src/charts/index.ts` | the `TILES` list: Instagram order, palette per poster |
| `src/components/Poster.tsx` | renders a poster at its fixed design size; `ScaledFrame` scales it into the grid/lightbox |
| `src/lib/export.ts` | PNG export, panorama slicing, ZIP |
| `src/lib/paper.ts` | the paper texture (generated canvas tile) |
| `src/lib/strava.ts` | Strava types + mapper to the compact `Act` type (shared with `/api`) |
| `src/lib/demo.ts` | demo dataset parsed from the prototype's `RAW` block |
| `src/i18n/hu.ts` | every user-facing string, including the poster sentences |
| `api/` | serverless functions (Web `Request`/`Response` handlers) |

### PNG export

Every poster is laid out at a fixed size regardless of the viewport (1080×1350; the panorama 2160×1350).
Only its wrapper is CSS-scaled. To export a poster:

1. Fill the background color.
2. Draw the paper texture on a canvas (multiply, 50%).
3. Draw the content rendered by `html-to-image`. Fonts are self-hosted (`@fontsource`) and embedded once.
   SVG text styles are written as attributes, because the renderer does not apply CSS classes inside SVG.

The panorama is rendered once and cut at x = 1080. Each half of the calendar sits in its own column, so the
cut falls in the gap between them and never through a dot (a test checks this for 1–54 weeks). The ZIP is
built with `fflate` (no recompression, off the main thread). Exports are 1× (exact 1080×1350) or 2×.
On mobile, the Web Share API offers "Megosztás Instagramra".

## Decisions and deviations from the spec

- **Poster functions return SVG strings, not ReactNodes.** This keeps them pure, testable in Node, and
  identical to the prototype. `<Poster>` renders them and attaches interactions (the crosshair on poster 4).
- **Load model (posters 4 and 17).** Daily load is Strava `suffer_score` when present, else
  `movingMin × IF²` with `IF = clamp(avgHr / maxHr, .5, 1.1)` (`IF = .75` without HR). Fitness and fatigue
  are 42-day and 7-day exponential averages. The fetch starts **60 days before Jan 1** so January has a
  warm-up. The demo has no earlier data, so it starts from the prototype's values (35/25).
  `maxHr` defaults to 190 and can be changed under "Beállítások".
- **Race snapping** ("Versenytávok kerekítése", on by default): one toggle for marathon (42.0–43.0 km),
  half (20.9–21.8), 10 km (9.95–10.3) and 5 km (4.95–5.2). Poster 10 and the 17 table/tooltips show the
  tracked distance as "követett: 42,5 km".
- **Year selector** lists the years from the athlete's Strava sign-up year to now. Finding which years
  actually have activities would cost extra API calls.
- **Poster 7:** "Reggel (5–11)" covers exactly 5:00–11:00. The prototype summed 5:00–12:00.
- **Poster 9:** 2 km bins (0–2 … 18–20, 20+), as the spec asks. The prototype used 5 km bins.
- **Poster 13:** a milestone every 1000 km; short years fall back to 500/250/100… so there are at least two.
- **Poster 15:** both "faster than" shares are computed directly from the runs. A test checks that the
  4:30 share is never above the 5:00 share.
- **Poster 16:** an "easy run" is slower than the year's median pace (≥ 10 min). The poster shows the monthly
  time-weighted average, from months with ≥ 2 such runs, plus a trend arrow from a linear fit.
- **Paper texture:** the two SVG `feTurbulence` layers are replaced by one seamless 1024×1024 noise tile,
  generated once on a canvas (lattice divides 1024, so no seams). The screen and the PNG export use the same
  tile, and no SVG filter is involved, which sidesteps Safari's filter issues.
- **Dots motif:** in exports the small dots sit bottom-left, as in the prototype's export mode. On screen
  the "adatok" toggle pushes them right, also as in the prototype.
- **Poster numbering:** a poster without enough data shows "Ehhez a poszterhez nincs elég adat" and is left
  out of the ZIP. The other posters keep their numbers and file names.
- **"View on Strava"** links appear in poster 10's data table for real Strava data, per Strava brand guidelines.

## Not verified here

- **Safari export:** the code renders twice in Safari (a common fix for missing fonts/images in the first
  `foreignObject` paint) and uses no SVG filters, but it was only tested in Chrome. Check an export in
  Safari before relying on it.
- **Lighthouse accessibility score:** not measured. What's in place: semantic landmarks, labels,
  `aria-label` with the summary sentence on every poster, keyboard lightbox (arrows, Esc, focus trap),
  data tables behind "adatok", visible focus rings, `prefers-reduced-motion`.
- **The real OAuth round-trip:** needs your Strava app credentials. The auth endpoints are covered by unit
  tests (state check, cookie flags, no tokens in `/api/me`).

## Strava API compliance

- New apps start in **single-athlete mode**: only the app owner can log in. To open it up, request more
  athlete capacity from Strava's developer program (https://developers.strava.com/), with:
  - [ ] app description: personal year-in-review posters; data shown only to the owning athlete
  - [ ] screenshots of the landing page, the poster gallery and an exported poster
  - [ ] brand compliance: official "Connect with Strava" button, "Powered by Strava" logo in every footer,
        "View on Strava" links, no Strava logo or name implying endorsement
  - [ ] privacy: no server-side storage, deauthorization supported
- Data is shown **only to the athlete who owns it**. There are no public pages or leaderboards; sharing
  happens only through images the user downloads.
- Activity data is not stored on the server. Logout clears the cookie. "Hozzáférés visszavonása" (on the
  "Adatok kezelése" page) calls `POST /oauth/deauthorize`, and "Helyi gyorsítótár törlése" clears IndexedDB.
- The assets in `public/strava/` are Strava's official files from https://developers.strava.com/guidelines/.
