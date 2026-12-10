import { hu } from '../i18n/hu';
import { dlong, dshort, nf } from '../lib/format';
import { MONO, COL, niceStep, type ChartFn } from './common';

const P = hu.posters.c4;

/** 4 · Fitness (42-day EWMA) and fatigue (7-day EWMA) of daily load, with a hover crosshair. */
export const c4: ChartFn = (m, K) => {
  const pts = m.load;
  if (m.days.size < 5 || !pts.length) return null;
  const dmax = Math.max(1, pts[pts.length - 1].doy);
  const top = Math.max(...pts.map((p) => Math.max(p.fitness, p.fatigue)));
  const step = niceStep(top, 4, [5, 10, 20, 25, 50, 100]),
    ymax = Math.max(step, Math.ceil(top / step) * step);
  const x0 = 30,
    x1 = 286,
    yb = 250,
    yt = 30;
  const X = (d: number) => x0 + (d / dmax) * (x1 - x0),
    Yy = (v: number) => yb - (v / ymax) * (yb - yt);
  let s = '';
  for (let v = 0; v <= ymax; v += step)
    s += `<line x1="${x0}" x2="${x1}" y1="${Yy(v)}" y2="${Yy(v)}" class="grd"/><text x="${x0 - 6}" y="${Yy(v) + 4}" text-anchor="end" class="sm">${v}</text>`;
  for (let mo = 0; mo <= m.lastDt.getUTCMonth(); mo++)
    s += `<text x="${X(Math.round((Date.UTC(m.year, mo, 1) - Date.UTC(m.year, 0, 1)) / 864e5))}" y="268" text-anchor="middle" class="sm">${hu.monthsInitial[mo]}</text>`;
  const path = (k: 'fitness' | 'fatigue') =>
    pts.map((p, i) => (i ? 'L' : 'M') + X(p.doy).toFixed(1) + ' ' + Yy(p[k]).toFixed(1)).join('');
  const L = pts[pts.length - 1];
  s += `<path d="${path('fatigue')}" fill="none" stroke="${COL.mustard}" stroke-width="1.6" stroke-linejoin="round"/><path d="${path('fitness')}" fill="none" stroke="${K.mark}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  // end labels, nudged apart when the two lines end close together
  let yF = Yy(L.fitness) - 4,
    yA = Yy(L.fatigue) + 13;
  if (Math.abs(yF - yA) < 14) {
    if (L.fitness >= L.fatigue) yA = yF + 14;
    else yF = yA + 14;
  }
  s += `<text x="${x1 + 8}" y="${yF}" class="lb b">${P.fit}</text><text x="${x1 + 8}" y="${yA}" class="lb" style="fill:${COL.mustard}">${P.fat}</text>`;
  s += `<g font-family="${MONO}" font-size="11"><line x1="30" x2="48" y1="12" y2="12" stroke="${K.mark}" stroke-width="3"/><text x="53" y="16" class="lb">${P.fitLegend}</text><line x1="170" x2="188" y1="12" y2="12" stroke="${COL.mustard}" stroke-width="1.6"/><text x="193" y="16" class="lb">${P.fatLegend}</text></g>`;
  s += `<line class="cr" x1="0" x2="0" y1="${yt}" y2="${yb}" stroke="currentColor" stroke-width="1" style="display:none"/><circle class="d1" r="4.5" fill="${K.mark}" stroke="${K.bg}" stroke-width="2" style="display:none"/><circle class="d2" r="4.5" fill="${COL.mustard}" stroke="${K.bg}" stroke-width="2" style="display:none"/>`;
  s += `<rect class="ov" data-dyn x="${x0}" y="${yt - 6}" width="${x1 - x0}" height="${yb - yt + 12}" fill="transparent"/>`;
  const pk = pts.reduce((a, b) => (b.fitness > a.fitness ? b : a));
  const r0 = (x: number) => Math.round(x);
  return {
    svg: `<svg viewBox="0 0 360 280" role="img" aria-label="${P.aria}">${s}</svg>`,
    take: P.take(r0(pk.fitness), dshort(pk.dt), r0(L.fitness), m.ongoing),
    note: P.note(m.settings.maxHr),
    table: {
      h: P.th,
      r: pts
        .filter((_p, i) => i % 7 === 0 || i === pts.length - 1)
        .map((p) => [dshort(p.dt), r0(p.fitness), r0(p.fatigue)]),
    },
    init(svg, tip) {
      const ov = svg.querySelector<SVGRectElement>('.ov')!,
        cr = svg.querySelector<SVGLineElement>('.cr')!,
        d1 = svg.querySelector<SVGCircleElement>('.d1')!,
        d2 = svg.querySelector<SVGCircleElement>('.d2')!;
      const move = (e: PointerEvent) => {
        const ctm = svg.getScreenCTM();
        if (!ctm) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        const d = Math.round(((p.x - x0) / (x1 - x0)) * dmax);
        const b = pts[Math.max(0, Math.min(pts.length - 1, d - pts[0].doy))];
        const x = String(X(b.doy));
        cr.setAttribute('x1', x);
        cr.setAttribute('x2', x);
        d1.setAttribute('cx', x);
        d1.setAttribute('cy', String(Yy(b.fitness)));
        d2.setAttribute('cx', x);
        d2.setAttribute('cy', String(Yy(b.fatigue)));
        [cr, d1, d2].forEach((n) => (n.style.display = ''));
        const bal = r0(b.fitness) - r0(b.fatigue);
        tip.show(P.tip(dlong(b.dt), r0(b.fitness), r0(b.fatigue), (bal > 0 ? '+' : '') + nf(bal)), e);
      };
      const leave = () => {
        [cr, d1, d2].forEach((n) => (n.style.display = 'none'));
        tip.hide();
      };
      ov.addEventListener('pointermove', move);
      ov.addEventListener('pointerleave', leave);
      return () => {
        ov.removeEventListener('pointermove', move);
        ov.removeEventListener('pointerleave', leave);
      };
    },
  };
};
