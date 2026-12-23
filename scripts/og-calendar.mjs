// Renders the calendar link-preview cards (1200x630) with headless Chrome:
// public/images/og/calendar.jpg (English) and calendar-ml.jpg (Malayalam).
// Run: node scripts/og-calendar.mjs   (then python3 converts PNG -> small JPEG)
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const photo = 'file://' + join(root, 'public/images/og/temple.jpg');
const TEXT = {
  en: { eyebrow: 'Sree Pulikkal Vishwanagayakshi Temple', title: 'Temple Calendar 2027', sub: 'Ayilyam · Pooyam · Sankrama · Festivals · Pournami & Amavasya', font: "'Cormorant Garamond', serif" },
  ml: { eyebrow: 'ശ്രീ പുലിക്കൽ വിശ്വനാഗയക്ഷി ക്ഷേത്രം', title: 'ക്ഷേത്ര കലണ്ടർ 2027', sub: 'ആയില്യം · പൂയം · സംക്രമം · ഉത്സവങ്ങൾ · പൗർണ്ണമി, അമാവാസി', font: "'Noto Sans Malayalam', sans-serif" },
};
const tmp = mkdtempSync(join(tmpdir(), 'ogcal-'));
for (const [lang, t] of Object.entries(TEXT)) {
  const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Noto+Sans+Malayalam:wght@500;700&display=block" rel="stylesheet">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden}
  body{background:#3b0d08 url('${photo}') center/cover;font-family:${t.font};color:#fff}
  .shade{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(60,10,6,.72) 0%,rgba(40,6,4,.88) 70%)}
  .box{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 190px}
  .eyebrow{font-family:'Noto Sans Malayalam',sans-serif;font-size:24px;letter-spacing:${lang === 'en' ? '3px' : '0'};text-transform:uppercase;color:#ffd285;margin-bottom:18px}
  h1{margin:0;font-size:${lang === 'en' ? 96 : 76}px;line-height:1.1;font-weight:700}
  .rule{width:120px;height:3px;background:#e67e00;margin:26px 0 22px}
  .sub{font-family:'Noto Sans Malayalam',sans-serif;font-size:24px;line-height:1.5;opacity:.95}
  .grid{display:grid;grid-template-columns:repeat(7,18px);gap:6px;margin-top:30px}
  .grid i{width:18px;height:18px;border-radius:4px;background:rgba(255,255,255,.22)}
  .grid i.a{background:#0d5c3d}.grid i.f{background:#8b2635}.grid i.p{background:#ffd285}.grid i.s{background:#b35900}
</style></head><body><div class="shade"></div><div class="box">
  <div class="eyebrow">${t.eyebrow}</div><h1>${t.title}</h1><div class="rule"></div><div class="sub">${t.sub}</div>
  <div class="grid">${'i,i,a,i,i,i,p,i,s,i,i,i,i,i,i,i,i,f,i,i,a,i,i,i,i,i,i,i'.split(',').map((c) => `<i class="${c}"></i>`).join('')}</div>
</div></body></html>`;
  const file = join(tmp, `${lang}.html`);
  writeFileSync(file, html);
  const png = join(tmp, `${lang}.png`);
  execFileSync('/usr/bin/google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--window-size=1200,718', '--virtual-time-budget=8000', `--screenshot=${png}`, 'file://' + file], { stdio: 'ignore' });
  const out = join(root, 'public/images/og', lang === 'en' ? 'calendar.jpg' : 'calendar-ml.jpg');
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open(r'${png}').convert('RGB').crop((0,0,1200,630)); im.save(r'${out}','JPEG',quality=85,optimize=True,progressive=True)`]);
  console.log('wrote', out);
}
rmSync(tmp, { recursive: true, force: true });
