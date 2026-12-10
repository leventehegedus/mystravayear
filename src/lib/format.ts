import { hu } from '../i18n/hu';

const NBSP = ' ';

/** Hungarian number format: `2 637`, `4,5`. Always groups thousands (Intl's hu-HU does not group 4 digits). */
export function nf(x: number, d = 0): string {
  if (!Number.isFinite(x)) return '–';
  const neg = x < 0 || Object.is(x, -0);
  const s = Math.abs(x).toFixed(d);
  const [int, frac] = s.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  const out = frac ? `${grouped},${frac}` : grouped;
  return neg && Number(s) !== 0 ? `-${out}` : out;
}

/** Seconds → `m:ss` (pace per km). */
export function pc(sec: number): string {
  const s = Math.round(sec);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/** Minutes since midnight → `h:mm`. */
export function tm(min: number): string {
  return Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0');
}

/** UTC-midnight date → `márc. 5.` */
export function dshort(dt: Date): string {
  return hu.monthsShort[dt.getUTCMonth()] + '. ' + dt.getUTCDate() + '.';
}

/** UTC-midnight date → `március 5.` */
export function dlong(dt: Date): string {
  return hu.months[dt.getUTCMonth()] + ' ' + dt.getUTCDate() + '.';
}

/** Monday = 0 … Sunday = 6 */
export function wdIdx(dt: Date): number {
  return (dt.getUTCDay() + 6) % 7;
}

export function esc(s: string | number): string {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** `data-tip` attribute for SVG marks. */
export const T = (t: string): string => `data-tip="${esc(t)}"`;

export const sum = <X>(a: readonly X[], f: (x: X) => number): number => a.reduce((s, x) => s + f(x), 0);

/** Hungarian "on day X" suffix: `március 2-án`, `május 1-jén`, `május 12-én`. */
export function dOn(dt: Date): string {
  const d = dt.getUTCDate();
  let suf: string;
  if (d === 1) suf = 'jén';
  else if (d === 2) suf = 'án';
  else if (d % 10 === 0) suf = d === 10 ? 'én' : 'án';
  else suf = ['', 'én', 'én', 'án', 'én', 'én', 'án', 'én', 'án', 'én'][d % 10];
  return `${hu.months[dt.getUTCMonth()]} ${d}-${suf}`;
}

/** Hungarian definite article for a number: `az 1000.`, `a 2000.`, `az 500.` */
export function azA(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  return s[0] === '5' || n === 1 || (n >= 1000 && n < 2000) ? 'az' : 'a';
}

const NUMW = ['nulla', 'egy', 'két', 'három', 'négy', 'öt', 'hat', 'hét', 'nyolc', 'kilenc', 'tíz'];
/** Small numbers as words (`két`, `három`), larger as digits. */
export const numWord = (n: number): string => NUMW[n] ?? nf(n);
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
