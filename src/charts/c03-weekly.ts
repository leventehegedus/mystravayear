import { hu } from '../i18n/hu';
import { dOn, dshort, nf, T } from '../lib/format';
import { dateOf, weekly } from '../lib/stats';
import { niceStep, type ChartFn } from './common';

const P = hu.posters.c3;

/** 3 · Weekly km bars (Monday-based weeks) with a dashed average line. */
export const c3: ChartFn = (m, K) => {
  if (!(m.totalKm > 0)) return null;
  const wk = weekly(m),
    W = wk.length;
  const x0 = 30,
    x1 = 352,
    yb = 250,
    yt = 26;
  const max = Math.max(...wk.map((o) => o.km)),
    step = niceStep(max, 5, [5, 10, 25, 50, 100]),
    ymax = Math.max(step, Math.ceil(max / step) * step),
    bw = (x1 - x0) / W;
  const Yy = (v: number) => yb - (v / ymax) * (yb - yt);
  const start = (i: number) => dateOf(m.year, wk[i].startDoy);
  const end = (i: number) => dateOf(m.year, wk[i].startDoy + 6);
  let s = '';
  for (let v = 0; v <= ymax; v += step)
    s += `<line x1="${x0}" x2="${x1}" y1="${Yy(v)}" y2="${Yy(v)}" class="grd"/><text x="${x0 - 6}" y="${Yy(v) + 4}" text-anchor="end" class="sm">${v}</text>`;
  const full = wk.filter((w) => w.full),
    base = full.length ? full : wk,
    avg = base.reduce((a, o) => a + o.km, 0) / base.length;
  wk.forEach((o, i) => {
    const h = (o.km / ymax) * (yb - yt);
    const partial = !o.full && i === W - 1 && m.ongoing;
    s += `<rect x="${x0 + i * bw + 0.8}" y="${yb - h}" width="${Math.max(0.6, bw - 1.6)}" height="${Math.max(h, 0)}" rx="2" fill="${K.mark}" ${partial ? 'opacity=".5"' : ''} ${T(P.tip(dshort(start(i)), dshort(end(i)), nf(o.km), o.days, partial))}/>`;
  });
  s += `<line x1="${x0}" x2="${x1}" y1="${Yy(avg)}" y2="${Yy(avg)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${x1}" y="12" text-anchor="end" class="lb b">${P.avgLbl(nf(avg))}</text>`;
  const pk = wk.findIndex((o) => o.km === max),
    px = x0 + pk * bw + bw / 2;
  s += `<text x="${px}" y="${Yy(max) - 6}" text-anchor="${px > 300 ? 'end' : px < 60 ? 'start' : 'middle'}" class="lb b halo">${P.peak(nf(max))}</text>`;
  for (let mo = 0; mo <= m.lastDt.getUTCMonth(); mo++) {
    const i = Math.floor((Date.UTC(m.year, mo, 1) - Date.UTC(m.year, 0, 1)) / 864e5 + m.off) / 7;
    s += `<text x="${x0 + Math.floor(i) * bw + bw / 2}" y="268" text-anchor="middle" class="sm">${hu.monthsInitial[mo]}</text>`;
  }
  s += `<text x="0" y="12" class="lb">${P.unit}</text>`;
  return {
    svg: `<svg viewBox="0 0 360 280" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(nf(avg), nf(max), dOn(start(pk))),
    table: { h: P.th, r: wk.map((o, i) => [dshort(start(i)), nf(o.km, 1), o.days]) },
  };
};
