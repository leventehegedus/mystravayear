# Prompt: "Futóposztereim" – Strava login → 17 Instagram-méretű retro poszter

> Használat: új, üres mappában indítsd a Claude Code-ot, tedd be mellé a `reference-posters.html` fájlt (a kész, működő prototípus), majd illeszd be ezt a promptot.

---

## 0. Feladat egy mondatban

Build a React + TypeScript web app where a runner logs in with **Strava**, and the app turns their activities of a chosen year into **17 Instagram-sized (1080×1350, 4:5) retro geometric posters** (big circles, muted vintage palette, paper texture) that they can browse, download as PNG (one by one or all as ZIP) and post as an Instagram carousel.

A finished, working single-file prototype is attached as `reference-posters.html`. It is built from Intervals.icu data and hard-coded for one athlete. **Port its visual design and chart logic; replace the data layer with Strava.** Read the whole file first: the palette, tile typography (container-query `cqw` units), paper texture, the SVG chart functions `c1`–`c17`, the `TILES` array and the export mode (`?export=1`) are all there. Do not redesign the look. Keep it pixel-faithful.

UI language: **Hungarian** (all poster texts, buttons, errors). Keep strings in one i18n file so another language can be added later. Number format: Hungarian (`2 637 km`, decimal comma), pace as `4:56/km`.

---

## 1. Stack and architecture

- **Vite + React 18 + TypeScript**, plain CSS/CSS modules (no UI kit; the design is custom). State: React context or Zustand. Data fetching: TanStack Query.
- **Deploy target: Vercel.** Strava's OAuth token exchange needs the client secret, so it must run server-side: use **Vercel serverless functions** in `/api`:
  - `GET /api/auth/login` → redirect to Strava authorize URL (`scope=read,activity:read_all`, `approval_prompt=auto`, random `state` stored in a short-lived httpOnly cookie, check it in the callback).
  - `GET /api/auth/callback` → exchange `code` for tokens, store the session in an **encrypted httpOnly, Secure, SameSite=Lax cookie** (use `jose` or `iron-session`; contains athlete id, access token, refresh token, expiry). No database. Redirect to `/`.
  - `GET /api/auth/logout` → clear cookie. Also offer "Hozzáférés visszavonása" which calls Strava `POST /oauth/deauthorize`.
  - `GET /api/me` → athlete name + profile picture (or 401).
  - `GET /api/activities?year=YYYY` → server pages through `GET /athlete/activities` (`after`/`before` epoch for the year, `per_page=200`, loop until empty), refreshes the access token when expired (access tokens last 6 h), and returns a **compact JSON** with only the fields the charts need (see §2). Never send tokens to the browser.
- Env vars: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `SESSION_SECRET`, `APP_URL`. Provide `.env.example` and a README section on creating the Strava API application (callback domain = the Vercel domain and `localhost` for dev).
- Local dev: `vercel dev` (or a tiny Express dev server mirroring `/api`) so the whole flow works on localhost.
- **No server-side storage of activity data.** Cache the compact result client-side (IndexedDB via `idb-keyval`, key = athleteId + year, with a "Frissítés" button to refetch) to stay well inside Strava rate limits (100 req / 15 min, 1000 / day; one year ≈ 2–6 pages).
- **Demo mode** (`/?demo=1` and a "Kipróbálom minta adatokkal" button on the landing page): loads a bundled sample dataset so the UI and all posters work without Strava login. Extract the sample from the `RAW` block of the reference file and convert it to the same type as the real data. This is also the dev/test fixture.

---

## 2. Data model (what comes from Strava)

From `GET /athlete/activities` keep per activity:

```ts
type Act = {
  id: number;
  sport: 'Run' | 'TrailRun' | 'VirtualRun' | 'Ride' | 'Walk' | 'Hike' | 'Swim' | 'Yoga' | 'NordicSki' | string; // sport_type, fall back to type
  startLocal: string;        // start_date_local (ISO, local wall-clock time – use this for time-of-day and calendar, never UTC)
  km: number;                // distance / 1000  (REAL distance, unlike the prototype which estimated it)
  movingSec: number;         // moving_time
  elapsedSec: number;        // elapsed_time
  avgHr?: number;            // average_heartrate (often missing)
  avgSpeed: number;          // average_speed m/s
  sufferScore?: number;      // premium only, often missing
  elevGain?: number;
  name?: string;
};
```

Rules:
- **Runs** = `Run`, `TrailRun`, `VirtualRun`. All run charts use only runs. Other sports only feed the "sport time" circle poster (5) and the title poster's totals if you want.
- **Run day** = a local calendar day with ≥1 run. Several activities on one day (segmented runs) count as one run day; day-level stats sum their km.
- Skip activities with `distance < 0.5 km` for pace/HR charts (GPS noise), keep them for totals.
- **Race-distance snapping (setting, default ON):** when listing the longest runs (poster 10), any run with 42.0 ≤ km ≤ 43.0 is displayed as **42.2 km** (marathon, 42.195) even though the track says 42.4/42.5; its pace is then `movingSec / 42.195`. Do the same for 21.1 (half, 20.9–21.8) and 10 / 5 only if the toggle "Versenytávok kerekítése" is on. Show the real tracked value in the data table/tooltips ("követett: 42,5 km").
- The year selector lists years that have activities. Default = current year, if the year is still running show "eddig" wording.

---

## 3. The 17 posters (port each from the reference file)

All posters are 4:5 and rendered at **1080×1350** for export. Each has a big number/headline, a one-sentence auto-generated "take" under it (Hungarian, computed from data, no hard-coded values from the prototype), a small corner motif of dots, and a collapsible "adatok" table with the underlying numbers.

1. **Cím** – big olive circle: total km, run days, hours, average pace.
2. **Havi km** – one circle per month, area ∝ km, **the km number inside the circle**.
3. **Heti km** – bars per ISO week with dashed average line (label on the top line: `- - átlag X km/hét`).
4. **Terhelés (fitness/fatigue)** – two lines. The prototype used Intervals CTL/ATL, which Strava does not provide. Replace with our own: daily load = `sufferScore` if present, else `movingMin × IF²` where `IF = clamp(avgHr/ (maxHr||190), 0.5, 1.1)` or, with no HR, `IF = 0.75`. Fitness = 42-day exponential average, fatigue = 7-day exponential average. Keep the hover crosshair with tooltip. Label them "Forma" / "Fáradtság" and add a footnote on the method.
5. **Sportok ideje** – circles per sport by total hours.
6. **Hétnap × hónap** – dot matrix (km per weekday per month).
7. **Napszak** – ring of 48 half-hour bins; each run's km is distributed over the bins it covers using start minute and moving time. **Center shows the peak clock hour** (busiest 60 minutes, e.g. `18:00–19:00`, with its share of km). Keep the circles as in the reference. Below: morning (5–11) vs evening (16–22) shares.
8. **Tempó és pulzus** – scatter (only runs with HR); show the correlation as absolute r with the Hungarian label "kapcsolat erőssége".
9. **Futónapok távja** – histogram built of dots (bins of 2 km).
10. **Top 10 leghosszabb futás** – horizontal bars, date on the left, with the marathon snapping from §2.
11–12. **Az év naptára – ONE panorama** rendered at **2160×1350**, then **sliced into two 1080×1350 images** that sit side by side in an Instagram carousel. 48-week columns × 7 weekday rows of dots, week 24 starts exactly at the seam (x = 1080); align so **no dot is cut by the seam**. Each half carries its own stats (first half Jan 1–mid Jun, second half the rest). In the on-screen preview show it as one wide image with a marker at the seam; the two PNGs must join seamlessly.
13. **Összesített km** – cumulative line with milestone circles at every 1000 km, labelled with the date reached.
14. **Heti futónapok száma** – distribution (how many weeks had 1…7 run days) + most common value.
15. **Tempóeloszlás** – histogram of km by pace bin. **The sentence must be arithmetically correct**: compute both shares directly from data and print them in order: `5:00/km-nél gyorsabb: X%, 4:30/km-nél gyorsabb: Y%` (the prototype had a bug here – add a unit test: the 4:30 share must always be ≤ the 5:00 share).
16. **Könnyű futások tempója havonként** – "easy run" = pace slower than the athlete's median pace of that year; show the monthly average with trend arrow.
17. **Top 10 terhelés-nap** – the ten highest-load days (use the load from poster 4).

If a poster cannot be built because data is missing (e.g. no HR → posters 8, 16 partly; no run starts at a time of day etc.), show a graceful "Ehhez a poszterhez nincs elég adat" placeholder tile and **exclude it from the ZIP**. Never crash on empty/short years (test: 0 runs, 1 run, only rides).

Palette (from the reference, keep exactly): orange `#E8832A`, olive `#46623F`, mustard `#E9BE2F`, navy `#23265A`, pink `#E58CA0`, teal `#137A78`, cream `#F0E2C8`, red `#BB2A32`, ink dark `#1D2050`, ink light `#F6EBD3`. Paper texture = CSS gradients + two SVG `feTurbulence` layers with `mix-blend-mode: multiply`; use `stitchTiles="stitch"` and make the texture seamless (the prototype still shows faint seam lines at 600 px – fix that by tiling the noise on a power-of-two cell or generating one noise canvas once and reusing it).

---

## 4. Pages and UX

- **/ (landing)**: poster-style hero, "Csatlakozás a Stravával" button (**use Strava's official "Connect with Strava" button asset and orange `#FC4C02`; follow Strava brand guidelines**), secondary "Kipróbálom minta adatokkal". One short paragraph on privacy: "Az adataidat nem tároljuk, csak a böngésződben gyorsítótárazzuk."
- **/posters (after login)**: header with avatar, name, year selector, "Frissítés", "Kijelentkezés". Loading state while paging activities with a progress line ("128 edzés betöltve…").
- Poster grid (responsive masonry-free grid, 4:5 cards) + **swipeable carousel/lightbox** (arrow keys, buttons, finger swipe, counter) in the real Instagram order 1–10, 11–12 (panorama), 13–17. Group "Alap 10" and "Bónusz 5".
- Per poster: "PNG letöltése". Global: "Mind letöltése (ZIP)" (file names `futas-2026-01.png` …, panorama also as `futas-2026-11-12-panorama.png`). Optional: Web Share API (`navigator.share({files})`) on mobile for "Megosztás Instagramra".
- Each poster has the "adatok" table and tooltips on hover/focus; keyboard accessible; `prefers-reduced-motion` respected; `aria-label` with the take sentence on each poster.
- Footer on every page: Strava's **"Powered by Strava"** logo/link (required by Strava API terms) and a link "Adatok kezelése".

---

## 5. PNG export

- Render each poster as a **self-contained SVG/HTML at a fixed 1080×1350 design size** (not dependent on viewport), scale visually with CSS transform in the grid.
- Export to PNG client-side (`html-to-image` or SVG → `<canvas>`), `pixelRatio: 1` for exact 1080×1350 (offer "2×" as option). Make sure web fonts and the feTurbulence texture are included in the export (embed fonts as base64 or await `document.fonts.ready`); verify the output in **Chrome and Safari**; if Safari drops the filter, pre-render the texture to a PNG tile and use it as a background image instead.
- ZIP with `fflate` or `jszip`, generated in a Web Worker or with yielding so the UI stays responsive.
- The panorama is rendered once at 2160×1350 and sliced at x = 1080 into two PNGs using canvas.
- Add a Playwright script `npm run export:demo` that renders the demo data headlessly and writes all 17 PNGs (used as a visual regression baseline).

---

## 6. Strava API compliance notes (put these in the README too)

- New Strava apps start in **single-athlete mode** (only the app owner can log in) until Strava approves a capacity increase – implement the app so it works for the owner first, and include a short checklist for requesting more athlete capacity (app description, screenshots, brand compliance).
- Display data **only to the athlete who owns it** (no public share pages, no leaderboards). Sharing is the user's own act (downloaded images).
- Don't store Strava data on the server; honour deauthorization (webhook not required for v1).
- Handle `401` (refresh once, then force re-login), `429` (show a friendly "Strava korlát, próbáld később" with retry-after), and revoked access.

---

## 7. Code quality and acceptance criteria

- Structure: `src/charts/` (one pure function per poster: `(data, opts) => ReactNode`), `src/lib/stats.ts` (all aggregation: run days, weekly/monthly sums, time-of-day bins, load model, percentiles – **pure and unit-tested with Vitest**), `src/lib/strava.ts` (types + mapper), `api/` (serverless), `src/i18n/hu.ts`.
- Port the aggregation code from the reference file into `stats.ts` and add tests that reproduce the prototype's known numbers on the demo dataset (2 637 km, 197 run days, 217 h, avg 4:56/km, best month Aug 322 km, peak hour 18:00–19:00 = 17% of km).
- TypeScript strict, ESLint + Prettier, no `any` in `stats.ts`.
- Acceptance:
  1. Strava login → year of runs loads → all 17 posters render, matching the reference look.
  2. Every poster downloads as exactly 1080×1350 PNG; panorama halves join seamlessly; ZIP contains all available posters.
  3. Demo mode works with no login and no network.
  4. Empty/sparse years don't crash; missing-HR years degrade gracefully.
  5. No tokens or secrets in client bundle or localStorage; cookie is httpOnly + Secure.
  6. Lighthouse accessibility ≥ 90 on `/posters`.

## 8. Order of work

1. Scaffold Vite + TS, copy palette/texture/tile CSS, set up demo dataset + types.
2. `stats.ts` + tests (reproduce the prototype's numbers).
3. Port posters 1–10, then 11–12 panorama, then 13–17; compare against the reference visually.
4. Export (PNG, panorama slicing, ZIP), Playwright baseline.
5. Strava OAuth + `/api` functions + caching.
6. Landing page, gallery/carousel UX, compliance footer, README.

Ask me only if something blocks you; otherwise make the most reasonable choice, note it in the README, and keep going.
