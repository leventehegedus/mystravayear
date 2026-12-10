import type { Model } from '../lib/stats';

export const COL = {
  orange: '#E8832A',
  olive: '#46623F',
  mustard: '#E9BE2F',
  navy: '#23265A',
  pink: '#E58CA0',
  teal: '#137A78',
  cream: '#F0E2C8',
  red: '#BB2A32',
  inkD: '#1D2050',
  inkL: '#F6EBD3',
} as const;

export type Theme = { bg: string; ink: string; mark: string };
export type Cell = string | number | { href: string; text: string };
export type Table = { h: string[]; r: Cell[][] };

/** Pointer helpers handed to interactive posters (hover crosshair). */
export type TipApi = { show: (text: string, e: PointerEvent) => void; hide: () => void };

export type PosterSpec = {
  /** SVG markup of the plot (string, so posters stay pure and testable without a DOM). */
  svg: string;
  /** generated one-sentence summary; also the poster's aria-label */
  take: string;
  table: Table;
  /** extra HTML below the plot (panorama stats) */
  extra?: string;
  /** small method note shown under the take */
  note?: string;
  /** attach pointer interactions; returns a cleanup */
  init?: (svg: SVGSVGElement, tip: TipApi) => () => void;
};

/** A poster: pure function of the model. `null` = not enough data. */
export type ChartFn = (m: Model, K: Theme) => PosterSpec | null;

/** Readable text color on top of a mark color. */
export const onMark = (c: string): string =>
  ([COL.navy, COL.olive, COL.red, COL.teal] as string[]).includes(c) ? COL.inkL : COL.inkD;

/** A "nice" grid step so that max/step ≤ maxTicks. */
export function niceStep(
  max: number,
  maxTicks = 6,
  steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000],
): number {
  return steps.find((s) => max / s <= maxTicks) ?? steps[steps.length - 1];
}

export const f1 = (x: number): string => x.toFixed(1);

/** Font stacks as literal SVG attribute values (CSS variables are not reliable in presentation attributes). */
export const SANS = "'Space Grotesk',system-ui,sans-serif";
export const MONO = "'DM Mono',ui-monospace,Menlo,monospace";

/** Presentation attributes for the SVG text/line classes (the CSS classes are not applied by the PNG renderer). */
const CLASS_ATTRS: Record<string, Record<string, string>> = {
  lb: { 'font-family': MONO, 'font-size': '11', 'font-weight': '400', fill: 'currentColor' },
  sm: { 'font-family': MONO, 'font-size': '10', 'font-weight': '400', fill: 'currentColor' },
  b: { 'font-weight': '500' },
  big: { 'font-family': SANS, 'font-size': '54', 'font-weight': '700' },
  mid: { 'font-family': MONO, 'font-size': '15', 'font-weight': '500' },
  halo: { 'paint-order': 'stroke', 'stroke-width': '3', 'stroke-linejoin': 'round' },
  grd: { stroke: 'currentColor', opacity: '.2', 'stroke-width': '1' },
};

/**
 * Rewrites `class="lb b"` etc. into explicit attributes so the SVG renders identically on screen and in
 * the exported PNG. Attributes already present on the element win (e.g. an explicit `fill`).
 */
export function inlineSvgClasses(svg: string, bg: string): string {
  return svg.replace(
    /<(\w+)([^<>]*?)\sclass="([^"]+)"([^<>]*?)(\/?)>/g,
    (all, tag: string, pre: string, cls: string, post: string, close: string) => {
      const rest = pre + post;
      const attrs: Record<string, string> = {};
      cls.split(/\s+/).forEach((c) => Object.assign(attrs, CLASS_ATTRS[c] ?? {}));
      if (cls.split(/\s+/).includes('halo')) attrs.stroke = bg;
      if (!Object.keys(attrs).length) return all;
      const add = Object.entries(attrs)
        .filter(([k]) => !new RegExp(`\\s${k}=`).test(rest))
        .map(([k, v]) => ` ${k}="${v}"`)
        .join('');
      return `<${tag}${pre} class="${cls}"${add}${post}${close}>`;
    },
  );
}
