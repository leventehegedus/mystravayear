import { describe, expect, it } from 'vitest';
import { buildPosters } from '../charts';
import { columnX, PANO } from '../charts/c11-calendar';
import { demoDataset } from './demo';
import { azA, dOn, nf, pc } from './format';
import {
  buildModel,
  fasterThanShare,
  kmByPace,
  monthly,
  panoramaSplit,
  paceRuns,
  peakHour,
  snapRace,
  timeOfDayBins,
} from './stats';
import { mapStravaActivity } from './strava';
import { DEFAULT_SETTINGS, type Act, type Dataset } from './types';

const model = buildModel(demoDataset(), DEFAULT_SETTINGS);

describe('demo dataset reproduces the prototype numbers', () => {
  it('totals', () => {
    expect(nf(model.totalKm)).toBe('2 637');
    expect(model.runDays.length).toBe(197);
    expect(Math.round(model.totalSecs / 3600)).toBe(217);
    expect(pc(model.totalSecs / model.totalKm)).toBe('4:56');
  });
  it('best month is August with 322 km', () => {
    const mk = monthly(model);
    const max = Math.max(...mk.map((o) => o.km));
    expect(mk.findIndex((o) => o.km === max)).toBe(7);
    expect(Math.round(max)).toBe(322);
  });
  it('peak hour is 18:00–19:00 with 17% of km', () => {
    const pk = peakHour(timeOfDayBins(model.runs));
    expect(pk.hour).toBe(18);
    expect(Math.round(pk.share * 100)).toBe(17);
  });
  it('2026 starts on Thursday; the year is still running on Nov 24', () => {
    expect(model.off).toBe(3);
    expect(model.ongoing).toBe(true);
    expect(model.W).toBe(48);
  });
});

describe('pace distribution (poster 15)', () => {
  it('the 4:30 share is never above the 5:00 share', () => {
    const R = paceRuns(model, 600);
    expect(fasterThanShare(R, 270)).toBeLessThanOrEqual(fasterThanShare(R, 300));
    for (let i = 0; i < 50; i++) {
      const sample = R.filter(() => Math.random() < 0.5);
      expect(fasterThanShare(sample, 270)).toBeLessThanOrEqual(fasterThanShare(sample, 300));
    }
  });
  it('shares match the bins', () => {
    const R = paceRuns(model, 600);
    const kb = kmByPace(R),
      tot = kb.reduce((a, b) => a + b, 0);
    expect(fasterThanShare(R, 300)).toBeCloseTo((kb[0] + kb[1] + kb[2]) / tot, 10);
    expect(fasterThanShare(R, 270)).toBeCloseTo((kb[0] + kb[1]) / tot, 10);
  });
});

describe('race snapping', () => {
  it('snaps marathon and half, respects the toggle', () => {
    expect(snapRace(42.5, true)).toEqual({ km: 42.195, race: 'marathon' });
    expect(snapRace(21.3, true).race).toBe('half');
    expect(snapRace(43.5, true).race).toBeUndefined();
    expect(snapRace(42.5, false)).toEqual({ km: 42.5 });
  });
  it('demo has two marathons in the top 10', () => {
    const p10 = buildPosters(model).find((p) => p.def.n === 10)!;
    expect(p10.spec!.take).toMatch(/^Két maraton \(42,2 km\)/);
  });
});

describe('panorama seam', () => {
  it('no dot crosses x = 1080', () => {
    for (const W of [1, 2, 10, 48, 53, 54]) {
      const S = panoramaSplit(W);
      const cw = (PANO.halfU - PANO.labelU) / S;
      const seamU = (1080 - PANO.PAD) / PANO.k;
      for (let c = 0; c < W; c++) {
        const x = columnX(c, S),
          r = cw * 0.5;
        if (c < S) expect(x + r).toBeLessThan(seamU);
        else expect(x - r).toBeGreaterThan(seamU);
      }
    }
  });
});

describe('Hungarian formatting', () => {
  it('numbers', () => {
    expect(nf(1234.5, 1)).toBe('1 234,5');
    expect(nf(999)).toBe('999');
    expect(nf(-0.2)).toBe('0');
  });
  it('date suffixes and articles', () => {
    const d = (m: number, day: number) => new Date(Date.UTC(2026, m, day));
    expect(dOn(d(2, 2))).toBe('március 2-án');
    expect(dOn(d(4, 1))).toBe('május 1-jén');
    expect(dOn(d(4, 12))).toBe('május 12-én');
    expect(dOn(d(4, 20))).toBe('május 20-án');
    expect(azA(1000)).toBe('az');
    expect(azA(2000)).toBe('a');
    expect(azA(500)).toBe('az');
  });
});

const act = (over: Partial<Act>): Act => ({
  id: 1,
  sport: 'Run',
  startLocal: '2025-03-01T08:00:00',
  km: 10,
  movingSec: 3000,
  elapsedSec: 3100,
  avgSpeed: 10000 / 3000,
  ...over,
});
const ds = (acts: Act[]): Dataset => ({ year: 2025, asOf: '2025-12-31', acts, source: 'demo' });

describe('sparse years never crash', () => {
  const cases: [string, Act[]][] = [
    ['empty', []],
    ['one run', [act({})]],
    [
      'only rides',
      [
        act({ sport: 'Ride', km: 40, avgSpeed: 8 }),
        act({ id: 2, sport: 'Ride', startLocal: '2025-06-02T10:00:00' }),
      ],
    ],
    [
      'runs without HR',
      Array.from({ length: 30 }, (_, i) =>
        act({ id: i, startLocal: `2025-04-${String(i + 1).padStart(2, '0')}T07:00:00` }),
      ),
    ],
    ['zero-length run', [act({ km: 0, movingSec: 0, avgSpeed: 0 })]],
  ];
  it.each(cases)('%s', (_name, acts) => {
    const m = buildModel(ds(acts), DEFAULT_SETTINGS);
    const posters = buildPosters(m);
    expect(posters).toHaveLength(16);
    posters.forEach((p) => {
      if (p.spec) {
        expect(p.spec.svg).not.toMatch(/NaN|undefined|Infinity/);
        expect(p.spec.take).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
    if (!acts.some((a) => a.sport === 'Run'))
      expect(posters.filter((p) => p.spec).map((p) => p.def.n)).not.toContain(1);
  });
  it('no-HR year drops poster 8 only among HR posters', () => {
    const m = buildModel(ds(cases[3][1]), DEFAULT_SETTINGS);
    const avail = buildPosters(m)
      .filter((p) => p.spec)
      .map((p) => p.def.n);
    expect(avail).not.toContain(8);
    expect(avail).toContain(1);
    expect(avail).toContain(4);
  });
});

describe('all demo posters build cleanly', () => {
  it('17 posters, no NaN', () => {
    const posters = buildPosters(model);
    expect(posters.every((p) => p.spec)).toBe(true);
    posters.forEach((p) => {
      expect(p.spec!.svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(p.spec!.take).not.toMatch(/NaN|undefined|Infinity/);
    });
  });
});

describe('Strava mapper', () => {
  it('maps a SummaryActivity', () => {
    const a = mapStravaActivity({
      id: 42,
      sport_type: 'TrailRun',
      type: 'Run',
      start_date_local: '2026-05-17T07:35:00Z',
      distance: 42530.2,
      moving_time: 10398,
      elapsed_time: 10500,
      average_heartrate: 164.2,
      average_speed: 4.09,
      suffer_score: 250,
      total_elevation_gain: 120,
      name: 'Maraton',
    });
    expect(a).toMatchObject({
      id: 42,
      sport: 'TrailRun',
      startLocal: '2026-05-17T07:35:00',
      km: 42.5302,
      avgHr: 164.2,
      sufferScore: 250,
    });
  });
});
