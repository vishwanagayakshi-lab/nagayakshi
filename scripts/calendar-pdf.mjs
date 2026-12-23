// Renders the printable temple calendar to PDF (English and Malayalam) with
// headless Chrome, into public/downloads/. Run against a running dev or
// preview server:  pnpm calendar:pdf [baseUrl]   (default http://localhost:4321)
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const base = (process.argv[2] || 'http://localhost:4321').replace(/\/$/, '');
const year = process.env.CAL_YEAR || '2027';
const chrome = process.env.CHROME_BIN
  || ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].find((bin) => {
    try { execFileSync('which', [bin], { stdio: 'ignore' }); return true; } catch { return false; }
  });
if (!chrome) throw new Error('Chrome/Chromium not found; set CHROME_BIN');

const outDir = resolve('public/downloads');
mkdirSync(outDir, { recursive: true });

for (const lang of ['en', 'ml']) {
  const out = resolve(outDir, `nagayakshi-temple-calendar-${year}-${lang}.pdf`);
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--no-pdf-header-footer', '--virtual-time-budget=20000', '--run-all-compositor-stages-before-draw',
    `--print-to-pdf=${out}`, `${base}/calendar-print/${lang}`,
  ], { stdio: 'inherit' });
  if (!existsSync(out)) throw new Error(`PDF not written: ${out}`);
  console.log(`${out}  ${(statSync(out).size / 1024).toFixed(0)} KB`);
}
