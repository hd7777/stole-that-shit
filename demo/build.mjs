// Makes docs/demo.png from the sample page, using only what eyes.mjs really returns.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const eyes = join(import.meta.dirname, '..', 'skill', 'scripts', 'eyes.mjs');
const page = pathToFileURL(join(import.meta.dirname, 'index.html')).href;
const out = mkdtempSync(join(tmpdir(), 'demo-'));
execFileSync(process.execPath, [eyes, 'map', page, '--out', out]);
execFileSync(process.execPath, [eyes, 'look', page, '--select', '#hero', '--out', out]);
const spec = JSON.parse(readFileSync(join(out, 'spec.json'), 'utf8'));
const { elements, animations } = spec.widths[1440];
const heading = elements.find((e) => e.tag === 'h1');
const lamp = elements.find((e) => e.classes === 'lamp');
const hover = spec.hover[0].changes[0].style;
const glow = animations.find((a) => a.name === 'breathe');
const facts = [
  ['Heading', `${heading.style['font-size']} / ${heading.style['line-height']}, spacing ${heading.style['letter-spacing']}`],
  ['Glow', lamp.before['background-image'].replace(/\s+/g, ' ')],
  ['Motion', `${glow.name}, ${glow.timing.duration} ms, ${glow.keyframes.map((k) => `scale ${k.scale}`).join(' to ')}`],
  ['Button hover', `${hover['background-color'].join(' to ')}`],
  ['On a phone', `${spec.widths[390].region.w} x ${spec.widths[390].region.h}, one column`],
];
const picture = (name) => `data:image/png;base64,${readFileSync(join(out, name)).toString('base64')}`;
const sheet = join(out, 'sheet.html');
writeFileSync(sheet, `<!doctype html><meta charset=utf-8><style>
body{margin:0;padding:44px;width:1512px;display:grid;grid-template-columns:560px 1fr;gap:44px;background:#17181a;color:#f2f2f2;font:20px/1.45 Avenir,"Segoe UI",system-ui,sans-serif}
h2{margin:0 0 16px;font-size:24px;font-weight:600}img{display:block;width:100%;border-radius:10px}dl{margin:26px 0 0;display:grid;grid-template-columns:140px 1fr;gap:12px 20px}
dt{color:#a5a8ad}dd{margin:0;font:17px/1.5 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}</style>
<div><h2>1. Point at a number</h2><img src="${picture('map-1.png')}"></div>
<div><h2>2. Get every exact detail</h2><img src="${picture('region-1440.png')}"><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>`);
const { chromium } = createRequire(join(homedir(), '.100x', 'package.json'))('playwright');
const browser = await chromium.launch();
const view = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await view.goto(pathToFileURL(sheet).href);
await view.screenshot({ path: join(import.meta.dirname, '..', 'docs', 'demo.png'), fullPage: true });
await browser.close();
