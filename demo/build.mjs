// Makes docs/demo.png from the two sample pages. The numbers come from what eyes.mjs really returns.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const eyes = join(import.meta.dirname, '..', 'skill', 'scripts', 'eyes.mjs');
const url = (name) => pathToFileURL(join(import.meta.dirname, name)).href;
const out = mkdtempSync(join(tmpdir(), 'demo-'));
execFileSync(process.execPath, [eyes, 'map', url('index.html'), '--out', out]);
execFileSync(process.execPath, [eyes, 'look', url('index.html'), '--select', '#hero', '--out', out]);
const spec = JSON.parse(readFileSync(join(out, 'spec.json'), 'utf8'));
const { elements, animations } = spec.widths[1440];
const find = (test) => elements.find(test) ?? (() => { throw new Error(`eyes.mjs did not return ${test}`); })();
const heading = find((e) => e.tag === 'h1').style;
const record = find((e) => e.classes === 'record').box;
const spin = animations.find((a) => a.name === 'spin').timing;
const hover = spec.hover[0].changes[0].style['background-color'];
const swatch = (color) => `<i style="background:${color}"></i>${color}`;
const facts = [
  ['Record', `${record.w} px wide, and ${record.x + record.w - 1440} px of it runs off the page`],
  ['Spin', `one turn every ${spin.duration / 1000} seconds, the speed of a real 33 rpm record`],
  ['Trick', 'only the label turns; the shine stays still'],
  ['Headline', `${Math.round(parseFloat(heading['font-size']))} px, lines ${Math.round(parseFloat(heading['line-height']))} px apart`],
  ['Hover', hover.map(swatch).join(' to ')],
];
const picture = (name) => `data:image/png;base64,${readFileSync(join(out, name)).toString('base64')}`;
const sheet = join(out, 'sheet.html');
const { chromium } = createRequire(join(homedir(), '.100x', 'package.json'))('playwright');
const browser = await chromium.launch();
const view = await browser.newPage({ viewport: { width: 1440, height: 760 } });
await view.goto(url('yours.html'));
await view.screenshot({ path: join(out, 'yours.png') });
writeFileSync(sheet, `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;padding:48px;width:1600px;display:grid;grid-template-columns:720px 1fr;gap:48px;background:#fff;color:#0b1050;font:500 23px/1.35 Futura,"Century Gothic",system-ui,sans-serif}
h2{margin:0 0 18px;font-size:34px;line-height:1.1;font-weight:700}img{display:block;width:100%}dl{margin:0 0 44px;display:grid;grid-template-columns:120px 1fr;gap:14px 20px}
dt{font-weight:700}dd{margin:0}i{display:inline-block;width:20px;height:20px;margin-right:8px;vertical-align:-3px;border:1px solid #0b1050}</style>
<div><h2>1. Point at the part you love</h2><img src="${picture('map-1.png')}"></div>
<div><h2>2. See exactly how it works</h2><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<h2>3. Build your own</h2><img src="${picture('yours.png')}"></div>`);
await view.setViewportSize({ width: 1600, height: 900 });
await view.goto(pathToFileURL(sheet).href);
await view.screenshot({ path: join(import.meta.dirname, '..', 'docs', 'demo.png'), fullPage: true });
await browser.close();
