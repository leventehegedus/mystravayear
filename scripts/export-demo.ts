/**
 * npm run export:demo
 * Renders the demo dataset headlessly and writes every poster PNG to ./export (visual regression baseline).
 * Uses Playwright's Chromium, or a local Chrome via CHROME_PATH / `--chrome` (needed on macOS 12).
 */
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const OUT = path.resolve('export');
const scale = process.argv.includes('--2x') ? 2 : 1;
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath =
  process.env.CHROME_PATH ||
  (process.argv.includes('--chrome') || fs.existsSync(macChrome) ? macChrome : undefined);

const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = server.resolvedUrls?.local[0] ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(`${url}posters?demo=1`);
  await page.waitForFunction(
    () => (window as unknown as { __posters?: { ready: boolean } }).__posters?.ready,
  );
  await page.evaluate(() => document.fonts.ready);
  if (scale === 2) await page.getByRole('button', { name: /^2×/ }).click();
  const dl = page.waitForEvent('download', { timeout: 300_000 });
  await page.getByRole('button', { name: 'Mind letöltése (ZIP)' }).click();
  const zipPath = await (await dl).path();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const files = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
  for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), data);
  console.log(`${Object.keys(files).length} files → ${path.relative(process.cwd(), OUT)}/`);
  Object.keys(files)
    .sort()
    .forEach((f) => console.log('  ' + f));
} finally {
  await browser.close();
  await server.close();
}
