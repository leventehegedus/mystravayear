/**
 * PNG export. Each poster DOM node is laid out at its fixed design size (1080×1350, panorama 2160×1350)
 * regardless of the viewport; only its wrapper is CSS-scaled. Export pipeline per poster:
 *   1. fill the background color
 *   2. draw the paper texture (canvas pattern, multiply, 50%) – no SVG filters involved
 *   3. draw the content rendered by html-to-image with a transparent background
 * The panorama is rendered once at 2160×1350 and sliced at x = 1080 into two slides.
 */
import { zip, type Zippable } from 'fflate';
import { getFontEmbedCSS, toCanvas } from 'html-to-image';
import { drawPaper } from './paper';

export const W = 1080,
  H = 1350;

export type ExportFile = { name: string; blob: Blob };

let fontCss: Promise<string> | null = null;
const isSafari =
  typeof navigator !== 'undefined' && /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

const skip = (n: HTMLElement): boolean =>
  !(
    n instanceof Element &&
    (n.tagName === 'DETAILS' || n.classList.contains('paper') || n.classList.contains('no-export'))
  );

export async function renderTile(el: HTMLElement, scale = 1): Promise<HTMLCanvasElement> {
  const w = el.offsetWidth,
    h = el.offsetHeight;
  await document.fonts.ready;
  fontCss ??= getFontEmbedCSS(el);
  const opts = {
    width: w,
    height: h,
    pixelRatio: scale,
    fontEmbedCSS: await fontCss,
    filter: skip,
    style: { transform: 'none', background: 'transparent', margin: '0' },
    cacheBust: false,
  };
  // Safari often drops fonts/images in the first foreignObject paint: render twice.
  if (isSafari) await toCanvas(el, opts);
  const content = await toCanvas(el, opts);
  const out = document.createElement('canvas');
  out.width = Math.round(w * scale);
  out.height = Math.round(h * scale);
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = getComputedStyle(el).getPropertyValue('--bg').trim() || '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  drawPaper(ctx, w, h, scale);
  ctx.drawImage(content, 0, 0, out.width, out.height);
  return out;
}

export function slice(cv: HTMLCanvasElement, x: number, w: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = w;
  out.height = cv.height;
  out.getContext('2d')!.drawImage(cv, x, 0, w, cv.height, 0, 0, w, cv.height);
  return out;
}

export const toBlob = (cv: HTMLCanvasElement): Promise<Blob> =>
  new Promise((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/png'));

export const fileName = (year: number, n: number | string): string =>
  `futas-${year}-${typeof n === 'number' ? String(n).padStart(2, '0') : n}.png`;

/** All files of one poster: one PNG, or for the panorama the two slides plus the full panorama. */
export async function posterFiles(
  el: HTMLElement,
  year: number,
  n: number,
  n2: number | undefined,
  scale: number,
): Promise<ExportFile[]> {
  const cv = await renderTile(el, scale);
  if (!n2) return [{ name: fileName(year, n), blob: await toBlob(cv) }];
  const half = cv.width / 2;
  return [
    { name: fileName(year, n), blob: await toBlob(slice(cv, 0, half)) },
    { name: fileName(year, n2), blob: await toBlob(slice(cv, half, half)) },
    { name: fileName(year, `${n}-${n2}-panorama`), blob: await toBlob(cv) },
  ];
}

export function download(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/** ZIP without recompression (PNG is already compressed); fflate runs this off the main thread. */
export async function zipFiles(files: ExportFile[]): Promise<Blob> {
  const entries: Zippable = {};
  for (const f of files) entries[f.name] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }];
  const data = await new Promise<Uint8Array>((ok, fail) =>
    zip(entries, { level: 0 }, (err, out) => (err ? fail(err) : ok(out))),
  );
  return new Blob([data as BlobPart], { type: 'application/zip' });
}

/** Lets the browser paint between heavy steps. */
export const yieldToUi = (): Promise<void> =>
  new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export function canShareFiles(): boolean {
  try {
    return (
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })
    );
  } catch {
    return false;
  }
}
