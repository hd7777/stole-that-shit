import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const eyes = join(import.meta.dirname, '..', 'skill', 'scripts', 'eyes.mjs');
const run = async (...args) => (await promisify(execFile)(process.execPath, [eyes, ...args])).stdout;
const readJson = (...parts) => JSON.parse(readFileSync(join(...parts), 'utf8'));
const html = (color) => `<!doctype html><meta name=viewport content="width=device-width"><style>
body{margin:0;font:16px Arial} section{height:500px;padding:40px}
@keyframes pulse{from{opacity:.4}to{opacity:1}}
.card{width:200px;height:100px;border-radius:12px;background:${color};animation:pulse 2s infinite}
.card::before{content:"NEW";color:rgb(1,2,3)}
button{background:rgb(10,20,30);transition:background .2s} button:hover{background:rgb(200,0,0)}
@media(max-width:600px){.card{width:120px}}</style>
<section id=hero><div class=card></div><svg width=50 height=50><rect width=50 height=50 fill="rgb(9,8,7)"/></svg><button>Go</button></section><section id=two>Two</section><section id=three>Three</section>`;

const stickyBar = '<div style="position:fixed;top:0;left:0;width:100%;height:60px;background:red"><b style="visibility:visible">Cookies</b></div>';

let dir, url, look;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'eyes-'));
  writeFileSync(join(dir, 'a.html'), html('rgb(0,128,255)'));
  writeFileSync(join(dir, 'b.html'), html('rgb(255,128,0)'));
  url = pathToFileURL(join(dir, 'a.html')).href;
  await run('look', url, '--select', '#hero', '--out', join(dir, 'look'));
  look = readJson(dir, 'look', 'spec.json');
});
after(() => rmSync(dir, { recursive: true, force: true }));

describe('eyes', { concurrency: 3 }, () => {
  test('map numbers every section and gives a working selector', async () => {
    await run('map', url, '--out', join(dir, 'map'));
    assert.deepEqual(readJson(dir, 'map', 'map.json').sections.map((s) => s.selector), ['#hero', '#two', '#three']);
    assert.ok(existsSync(join(dir, 'map', 'map-1.png')));
  });

  test('look measures exact styles at each width', () => {
    const card = (width) => look.widths[width].elements.find((e) => e.classes === 'card');
    assert.equal(card(1440).style['border-top-left-radius'], '12px');
    assert.equal(card(1440).style['background-color'], 'rgb(0, 128, 255)');
    assert.equal(card(1440).box.w, 200);
    assert.equal(card(390).box.w, 120);
  });

  test('look records pseudo elements, animations and hover changes', () => {
    const desktop = look.widths[1440];
    assert.equal(desktop.elements.find((e) => e.classes === 'card').before.content, '"NEW"');
    assert.equal(desktop.animations[0].name, 'pulse');
    assert.equal(desktop.animations[0].timing.duration, 2000);
    assert.deepEqual(look.hover[0].changes[0].style['background-color'], ['rgb(10, 20, 30)', 'rgb(200, 0, 0)']);
  });

  test('diff is zero for the same image and non-zero for a changed one', async () => {
    await run('look', pathToFileURL(join(dir, 'b.html')).href, '--select', '#hero', '--out', join(dir, 'b'));
    const original = join(dir, 'look', 'region-1440.png');
    const same = JSON.parse(await run('diff', original, original, '--out', join(dir, 'same.png')));
    const changed = JSON.parse(await run('diff', original, join(dir, 'b', 'region-1440.png'), '--out', join(dir, 'changed.png')));
    assert.equal(same.mismatchPercent, 0);
    assert.ok(changed.mismatchPercent > 1);
    assert.ok(existsSync(join(dir, 'changed.png')));
  });

  test('a selector that matches nothing fails with a clear message', async () => {
    await assert.rejects(run('look', url, '--select', '#nope', '--out', join(dir, 'x')), /#nope/);
  });

  test('a part that only exists on desktop is marked hidden on phones', async () => {
    writeFileSync(join(dir, 'gone.html'), html('red') + '<script>if (innerWidth < 600) document.querySelector("#two").remove()</script>');
    await run('look', pathToFileURL(join(dir, 'gone.html')).href, '--select', '#two', '--out', join(dir, 'gone'));
    const { widths } = readJson(dir, 'gone', 'spec.json');
    assert.deepEqual(widths[390], { hidden: true });
    assert.ok(widths[1440].elements.length);
  });

  test('look keeps what is drawn inside an svg', () => {
    assert.match(look.widths[1440].media.find((m) => m.tag === 'svg').markup, /rgb\(9,8,7\)/);
  });

  test('a floating bar does not show up in the picture of the part', async () => {
    writeFileSync(join(dir, 'bar.html'), html('rgb(0,128,255)') + stickyBar);
    await run('look', pathToFileURL(join(dir, 'bar.html')).href, '--select', '#hero', '--out', join(dir, 'bar'));
    const result = JSON.parse(await run('diff', join(dir, 'look', 'region-390.png'), join(dir, 'bar', 'region-390.png'), '--out', join(dir, 'bar.png')));
    assert.ok(result.mismatchPercent < 1, `mismatch ${result.mismatchPercent}`);
  });

  test('map sees through layout wrappers, skips empty spacers and splits app screens', async () => {
    const mapOf = async (name, body) => {
      writeFileSync(join(dir, `${name}.html`), `<!doctype html><style>body{margin:0}</style>${body}`);
      await run('map', pathToFileURL(join(dir, `${name}.html`)).href, '--out', join(dir, name));
      return readJson(dir, name, 'map.json').sections.map((s) => s.selector);
    };
    const block = (id, height) => `<div id=${id} style="height:${height}px">${id}</div>`;
    const [wrapped, app] = await Promise.all([
      mapOf('wrapped', `<div id=root><div style="display:contents">${block('one', 700)}<div style="height:300px"></div>${block('Card7xQz81kLmN', 700)}</div></div>`),
      mapOf('app', `<div id=main style="height:900px;display:flex"><div id=side style="width:300px">Side</div><div id=view style="width:1140px">View</div></div>`),
    ]);
    assert.equal(wrapped[0], '#one');
    assert.equal(wrapped.length, 2);
    assert.doesNotMatch(wrapped[1], /Card7/, 'an id that changes on every visit is not used');
    assert.deepEqual(app, ['#side', '#view']);
  });
});
