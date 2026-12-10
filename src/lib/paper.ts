/**
 * Paper texture: one seamless 1024×1024 noise tile generated on a canvas, reused everywhere.
 * Replaces the prototype's two SVG feTurbulence layers (which showed seams at 600 px and are not
 * reliably rendered by Safari in exports). The same tile is used on screen (CSS background) and in
 * PNG export (canvas pattern), so both look identical.
 *
 *  - grain: per-pixel noise, color (.35,.3,.2), alpha ≈ .45·n  (prototype: baseFrequency .9)
 *  - wash:  periodic fractal value noise, color (.2,.15,.1), alpha = 1.1·n − .35 (prototype: .008/.02)
 *  - two diagonal streaks (115° dark, 28° light) as CSS-equivalent linear gradients
 * The layer is composited with opacity .5 and multiply, like the prototype's ::after.
 */

const SIZE = 1024;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Periodic 2D value noise on a (cx × cy)-cell lattice covering the tile; wraps at the edges. */
function valueNoise(rand: () => number, cx: number, cy: number): (x: number, y: number) => number {
  const g = new Float32Array(cx * cy).map(() => rand());
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / SIZE) * cx,
      fy = (y / SIZE) * cy;
    const x0 = Math.floor(fx),
      y0 = Math.floor(fy),
      tx = s(fx - x0),
      ty = s(fy - y0);
    const xa = x0 % cx,
      xb = (x0 + 1) % cx,
      ya = y0 % cy,
      yb = (y0 + 1) % cy;
    const a = g[ya * cx + xa],
      b = g[ya * cx + xb],
      c = g[yb * cx + xa],
      d = g[yb * cx + xb];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

let tileCanvas: HTMLCanvasElement | null = null;

export function paperTile(): HTMLCanvasElement {
  if (tileCanvas) return tileCanvas;
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(SIZE, SIZE),
    px = img.data;
  const rand = mulberry32(4);
  // anisotropic like baseFrequency .008 × .02: wider in x than in y; lattice divides 1024 → seamless
  const oct = [
    [16, 32, 0.5],
    [32, 64, 0.25],
    [64, 128, 0.125],
    [128, 256, 0.0625],
  ].map(([cx, cy, amp]) => [valueNoise(rand, cx, cy), amp] as const);
  const norm = oct.reduce((a, [, amp]) => a + amp, 0);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      let n = 0;
      for (const [f, amp] of oct) n += f(x, y) * amp;
      n /= norm;
      // slightly flatter than raw value noise, closer to feTurbulence's fractal noise
      n = 0.5 + (n - 0.5) * 0.75;
      const aw = 0.8 * Math.max(0, Math.min(1, 1.1 * n - 0.35));
      const ag = 0.45 * (0.25 + rand() * 0.5);
      // composite grain over wash (source-over), premultiplied by hand
      const a = ag + aw * (1 - ag);
      const r = a ? (0.35 * ag + 0.2 * aw * (1 - ag)) / a : 0,
        gg = a ? (0.3 * ag + 0.15 * aw * (1 - ag)) / a : 0,
        b = a ? (0.2 * ag + 0.1 * aw * (1 - ag)) / a : 0;
      const i = (y * SIZE + x) * 4;
      px[i] = r * 255;
      px[i + 1] = gg * 255;
      px[i + 2] = b * 255;
      px[i + 3] = a * 255;
    }
  ctx.putImageData(img, 0, 0);
  tileCanvas = cv;
  return cv;
}

/** Installs the tile as `--paper-tile` on :root for the on-screen `.paper` overlay. */
export async function installPaper(): Promise<void> {
  const cv = paperTile();
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/png'));
  if (blob) document.documentElement.style.setProperty('--paper-tile', `url("${URL.createObjectURL(blob)}")`);
}

/** CSS linear-gradient(angle) geometry on a w×h box. */
function cssGradient(ctx: CanvasRenderingContext2D, deg: number, w: number, h: number): CanvasGradient {
  const a = (deg * Math.PI) / 180,
    dx = Math.sin(a),
    dy = -Math.cos(a);
  const len = Math.abs(w * dx) + Math.abs(h * dy);
  return ctx.createLinearGradient(
    w / 2 - (dx * len) / 2,
    h / 2 - (dy * len) / 2,
    w / 2 + (dx * len) / 2,
    h / 2 + (dy * len) / 2,
  );
}

/** Draws the paper layer on a canvas (in CSS px; caller sets the scale), like the on-screen overlay. */
export function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, scale: number): void {
  const layer = document.createElement('canvas');
  layer.width = Math.round(w * scale);
  layer.height = Math.round(h * scale);
  const l = layer.getContext('2d')!;
  l.scale(scale, scale);
  // bottom layer: noise tile, repeated at CSS size 1024
  const pat = l.createPattern(paperTile(), 'repeat')!;
  l.fillStyle = pat;
  l.fillRect(0, 0, w, h);
  const g2 = cssGradient(l, 28, w, h);
  g2.addColorStop(0.6, 'rgba(255,255,255,0)');
  g2.addColorStop(0.62, 'rgba(255,255,255,.14)');
  g2.addColorStop(0.65, 'rgba(255,255,255,0)');
  l.fillStyle = g2;
  l.fillRect(0, 0, w, h);
  const g1 = cssGradient(l, 115, w, h);
  g1.addColorStop(0.46, 'rgba(0,0,0,0)');
  g1.addColorStop(0.49, 'rgba(0,0,0,.10)');
  g1.addColorStop(0.52, 'rgba(0,0,0,0)');
  l.fillStyle = g1;
  l.fillRect(0, 0, w, h);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.5;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}
