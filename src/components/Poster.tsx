import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { BuiltPoster } from '../charts';
import { inlineSvgClasses, type Cell } from '../charts/common';
import { hu } from '../i18n/hu';
import { esc } from '../lib/format';
import { tipApi } from '../lib/tooltip';

export const DESIGN_H = 1350;
export const designW = (p: BuiltPoster): number => (p.def.wide ? 2160 : 1080);

const dots = (n: number) => '<i></i>'.repeat(n);
const cell = (c: Cell) =>
  typeof c === 'object'
    ? `<a href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${esc(c.text)}</a>`
    : esc(c);

function posterHtml(p: BuiltPoster): string {
  const { def, spec } = p;
  const last = def.n2 ?? def.n;
  const head = `<div class="hd"><span class="num">${esc(p.num)}</span><h2>${esc(p.title)}</h2></div>`;
  const foot = (details: string) =>
    `<div class="ft">${def.n2 ? `<div class="dots" aria-hidden="true">${dots(def.n)}</div>` : ''}${details}<div class="dots${last > 12 ? ' many' : ''}" aria-hidden="true">${dots(last)}</div></div>`;
  const seam = def.wide
    ? `<div class="seam no-export" aria-hidden="true"><span>${hu.app.seam}</span></div>`
    : '';
  if (!spec)
    return `<div class="paper"></div><div class="in">${head}<div class="ring" aria-hidden="true"></div><div><p class="msg">${hu.app.notEnough}</p><p class="sub">${hu.app.notEnoughSub}</p></div>${foot('')}</div>${seam}`;
  const table = `<details><summary>${hu.p.dataBtn}</summary><div class="tbl"><table><thead><tr>${spec.table.h.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${spec.table.r.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="paper"></div><div class="in">${head}<div class="plot">${inlineSvgClasses(spec.svg, def.bg)}</div>${spec.extra ?? ''}${spec.take && !def.wide ? `<p class="take">${esc(spec.take)}</p>` : ''}${spec.note ? `<p class="pnote">${esc(spec.note)}</p>` : ''}${foot(table)}</div>${seam}`;
}

/** A poster at its fixed design size. The HTML is built by pure chart functions; interactions attach after mount. */
export const Poster = forwardRef<HTMLElement | null, { p: BuiltPoster }>(function Poster({ p }, ref) {
  const el = useRef<HTMLElement>(null);
  useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => el.current, []);
  const html = posterHtml(p);
  useEffect(() => {
    const svg = el.current?.querySelector('svg');
    if (!svg || !p.spec?.init) return () => tipApi.hide();
    const off = p.spec.init(svg, tipApi);
    return () => {
      off();
      tipApi.hide();
    };
  }, [p, html]);
  const style = { '--bg': p.def.bg, '--ink': p.def.ink } as CSSProperties;
  return (
    <article
      ref={el}
      className={`tile${p.def.wide ? ' wide' : ''}${p.spec ? '' : ' empty'}`}
      style={style}
      aria-label={`${p.num}. ${p.title}: ${p.spec ? p.spec.take : hu.app.notEnough}`}
      data-poster={p.def.n}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

/**
 * Scales fixed-size content to its container: by width (`fit="width"`), or to fit inside the
 * parent box (`fit="contain"`).
 */
export function ScaledFrame({
  w,
  h,
  fit = 'width',
  children,
  className = '',
}: {
  w: number;
  h: number;
  fit?: 'width' | 'contain';
  children: ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const target = fit === 'width' ? box.current : box.current?.parentElement;
    if (!target) return;
    const measure = () => {
      const r = target.getBoundingClientRect();
      const cs = getComputedStyle(target);
      const pw = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const ph = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setS(fit === 'width' ? r.width / w : Math.max(0.05, Math.min(pw / w, ph / h)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(target);
    return () => ro.disconnect();
  }, [w, h, fit]);
  const style: CSSProperties =
    fit === 'width' ? { height: s * h } : { width: s * w, height: s * h, flex: 'none' };
  return (
    <div ref={box} className={`frame ${className}`} style={style}>
      <div
        className="scaler"
        style={{ transform: `scale(${s})`, width: w, height: h, visibility: s ? 'visible' : 'hidden' }}
      >
        {children}
      </div>
    </div>
  );
}
