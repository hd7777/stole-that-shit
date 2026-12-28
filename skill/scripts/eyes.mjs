#!/usr/bin/env node
// Sees a web page the way a designer does: pictures plus exact measurements.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = `eyes.mjs map  <url> --out <dir>                    numbered picture of every section
eyes.mjs look <url> --select <css> --out <dir>     pictures and measurements of one part
eyes.mjs browser                                  path of the browser it uses, for other tools
eyes.mjs diff <original.png> <copy.png> --out <png>  side by side plus mismatch percent
Options: --hide <css> removes a banner or popup before looking`;
const WIDTHS = [[1440, 900], [768, 1024], [390, 844]];
const TILE_HEIGHT = 2700;
const MAX_HOVERS = 12;
const FRAMES = 10;
const measureSource = readFileSync(join(import.meta.dirname, 'measure.js'), 'utf8');

function loadPlaywright() {
  try {
    return createRequire(join(homedir(), '.100x', 'package.json'))('playwright');
  } catch (error) {
    throw new Error(`Playwright is missing. Run "100x browsers" once, then retry. (${error.code})`);
  }
}

const saveJson = (path, data) => writeFileSync(path, JSON.stringify(data, null, 1));
const measure = (page, selector) => page.evaluate(`(${measureSource})(${JSON.stringify({ selector })})`);

async function hide(page, css) {
  if (css) await page.addStyleTag({ content: `${css}{display:none!important}` });
}

async function open(browser, url, [width, height], hideCss) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  if (response && response.status() >= 400) throw new Error(`${url} answered ${response.status()}. The site may block automated browsers.`);
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {}); // Pages that stream never go idle.
  await hide(page, hideCss);
  await page.evaluate(async () => { // Lazy images and scroll reveals only appear once seen.
    for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 20000); y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    }
    scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 300));
  });
  return page;
}

function findSections() {
  const oneScreenApp = document.documentElement.scrollHeight <= innerHeight * 1.2;
  const sizeOf = (el) => el.getBoundingClientRect();
  const childrenOf = (el) => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? childrenOf(c) : [c]));
  const hasContent = (el) => el.innerText?.trim() || el.matches('img,video,canvas,svg') || el.querySelector('img,video,canvas,svg');
  const big = (el) => {
    const { width, height } = sizeOf(el);
    const isWide = width >= innerWidth * 0.5 && height >= 40;
    const isPanel = width >= innerWidth * 0.15 && height >= innerHeight * 0.5;
    return (isWide || isPanel) && el.checkVisibility() && !el.matches('script,style,noscript') && hasContent(el);
  };
  const selectorOf = (el) => {
    const isStable = !/^[:_]|(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{12,}/.test(el.id); // Generated ids change on every visit.
    if (el.id && isStable && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) return `#${CSS.escape(el.id)}`;
    if (el === document.body) return 'body';
    const twins = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
    const nth = twins.length > 1 ? `:nth-of-type(${twins.indexOf(el) + 1})` : '';
    return `${selectorOf(el.parentElement)} > ${el.tagName.toLowerCase()}${nth}`;
  };
  const found = [];
  const walk = (el) => {
    const children = childrenOf(el).filter(big);
    const height = sizeOf(el).height;
    const isWrapper = children.length === 1 && !el.matches('section,header,footer,nav,article');
    const isTall = height > innerHeight * (oneScreenApp ? 0.6 : 1.3);
    const isWholePage = height > document.documentElement.scrollHeight * 0.85;
    const isOneThought = !isWholePage && height < innerHeight * 2.2 && children.filter((c) => sizeOf(c).height >= 250).length < 2; // A heading, a line and a picture belong together.
    if (children.length && (el === document.body || isWrapper || (isTall && !isOneThought))) children.forEach(walk);
    else if (el !== document.body) found.push(el);
  };
  walk(document.body);
  return found.map((el, i) => {
    const r = el.getBoundingClientRect();
    const heading = el.querySelector('h1,h2,h3')?.textContent ?? el.textContent;
    return { n: i + 1, selector: selectorOf(el), label: heading.replace(/\s+/g, ' ').trim().slice(0, 80), y: Math.round(r.top + scrollY), x: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
  });
}

function drawNumbers(sections) {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;inset:0 auto auto 0;z-index:2147483647;pointer-events:none';
  for (const s of sections) {
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;box-sizing:border-box;border:4px solid #ff0066`;
    const tag = document.createElement('b');
    tag.textContent = s.n;
    tag.style.cssText = 'position:absolute;left:0;top:0;background:#ff0066;color:#fff;font:700 40px/1.2 Arial;padding:2px 16px';
    box.append(tag);
    layer.append(box);
  }
  document.documentElement.append(layer);
}

async function map(browser, url, { out, hide: hideCss }) {
  const page = await open(browser, url, WIDTHS[0], hideCss);
  const sections = await page.evaluate(findSections);
  await page.evaluate(drawNumbers, sections);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const tiles = [];
  for (let y = 0; y < height; y += TILE_HEIGHT) {
    const path = join(out, `map-${tiles.length + 1}.png`);
    await page.screenshot({ path, fullPage: true, scale: 'css', clip: { x: 0, y, width: WIDTHS[0][0], height: Math.min(TILE_HEIGHT, height - y) } });
    tiles.push(path);
  }
  saveJson(join(out, 'map.json'), { url: page.url(), title: await page.title(), tiles, sections });
  return { tiles, sections: sections.map(({ n, label, selector }) => ({ n, label, selector })) };
}

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// Things that move by themselves would otherwise be reported as hover effects.
async function selfMoving(page, selector) {
  const first = await measure(page, selector);
  await page.waitForTimeout(700);
  const second = await measure(page, selector);
  const drifting = changedStyles(first, second, new Set()).flatMap((c) => Object.keys(c.style).map((k) => `${c.element}:${k}`));
  const animated = second.animations.flatMap((a) => (a.keyframes ?? []).flatMap((f) => Object.keys(f).map((k) => `${a.target}:${kebab(k)}`)));
  return { baseline: second, ignored: new Set([...drifting, ...animated]) };
}

function changedStyles(before, after, ignored) {
  return after.elements.flatMap((el, i) => {
    const old = before.elements[i]?.style ?? {};
    const keys = [...new Set([...Object.keys(old), ...Object.keys(el.style)])].filter((k) => old[k] !== el.style[k] && !ignored.has(`${i}:${k}`));
    return keys.length ? [{ element: i, tag: el.tag, text: el.text, style: Object.fromEntries(keys.map((k) => [k, [old[k] ?? null, el.style[k] ?? null]])) }] : [];
  });
}

async function hoverEach(page, selector, out) {
  const targets = page.locator(selector).locator('a, button, [role=button], summary, input, [class*=card i]').filter({ visible: true });
  const results = [];
  await page.mouse.move(0, 0);
  const { baseline, ignored } = await selfMoving(page, selector);
  const count = await targets.count();
  for (let i = 0; i < Math.min(count, MAX_HOVERS); i += 1) {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(350);
    const name = (await targets.nth(i).innerText().catch(() => '')).trim().slice(0, 60);
    try {
      await targets.nth(i).hover({ timeout: 1500 });
    } catch {
      results.push({ target: i, name, error: 'covered or moving, could not hover' });
      continue;
    }
    await page.waitForTimeout(600);
    const changes = changedStyles(baseline, await measure(page, selector), ignored);
    if (!changes.length) continue;
    const picture = `hover-${i}.png`;
    await page.locator(selector).first().screenshot({ path: join(out, picture), scale: 'css' });
    results.push({ target: i, name, picture, changes });
  }
  return { results, skipped: Math.max(0, count - MAX_HOVERS) };
}

async function filmEntrance(browser, url, selector, out, hideCss) {
  const [width, height] = WIDTHS[0];
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await hide(page, hideCss);
  await page.locator(selector).first().waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), selector);
  const started = Date.now();
  const frames = [];
  for (let i = 0; i < FRAMES; i += 1) {
    const ms = Date.now() - started;
    frames.push({ ms, png: (await page.screenshot()).toString('base64') });
    await page.waitForTimeout(80);
  }
  const strip = await browser.newPage();
  await strip.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#111;color:#fff;font:20px Arial">${
    frames.map((f) => `<div>${f.ms} ms<img style="width:100%;display:block" src="data:image/png;base64,${f.png}"></div>`).join('')}`);
  await strip.screenshot({ path: join(out, 'motion.png'), fullPage: true });
}

// A sticky header or chat bubble would sit on top of the part being studied.
function hideFloating(selector) {
  const region = document.querySelector(selector);
  for (const el of document.querySelectorAll('body *')) {
    if (el.contains(region) || region.contains(el)) continue;
    if (['fixed', 'sticky'].includes(getComputedStyle(el).position)) el.style.cssText += ';opacity:0!important;transition:none!important;animation:none!important'; // Children can undo visibility, not opacity.
  }
}

async function look(browser, url, { out, select, hide: hideCss }) {
  if (!select) throw new Error('look needs --select. Run map first to get one.');
  const spec = { url, selector: select, widths: {} };
  await Promise.all(WIDTHS.map(async (size) => {
    const page = await open(browser, url, size, hideCss);
    const region = page.locator(select).first();
    if (!(await region.count())) {
      if (size === WIDTHS[0]) throw new Error(`Nothing matches ${select} at ${size[0]}px wide`);
      spec.widths[size[0]] = { hidden: true }; // Some sites leave a section out on small screens.
      return;
    }
    if (!(await region.isVisible())) {
      spec.widths[size[0]] = { hidden: true };
      return;
    }
    await region.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(out, `context-${size[0]}.png`), scale: 'css' });
    await page.evaluate(hideFloating, select);
    await region.screenshot({ path: join(out, `region-${size[0]}.png`), timeout: 60000 });
    spec.widths[size[0]] = await measure(page, select);
    if (size === WIDTHS[0]) {
      const hovers = await hoverEach(page, select, out);
      spec.hover = hovers.results;
      spec.hoverSkipped = hovers.skipped;
    }
    await page.close();
  }));
  await filmEntrance(browser, url, select, out, hideCss);
  saveJson(join(out, 'spec.json'), spec);
  const summary = Object.entries(spec.widths).map(([w, m]) => `${w}: ${m.hidden ? 'hidden' : `${m.region.w}x${m.region.h}, ${m.elements.length} elements, ${m.animations.length} animations${m.truncated ? `, TRUNCATED ${m.truncated}` : ''}`}`);
  return { out, summary, hoverStates: spec.hover?.length ?? 0, hoverSkipped: spec.hoverSkipped ?? 0 };
}

async function comparePixels([a, b]) {
  const load = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
  const [left, right] = [await load(a), await load(b)];
  const w = Math.max(left.width, right.width);
  const h = Math.max(left.height, right.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: w * 3 + 40, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#f0f';
  ctx.fillRect(0, 0, canvas.width, h);
  ctx.drawImage(left, 0, 0);
  ctx.drawImage(right, w + 20, 0);
  const one = ctx.getImageData(0, 0, w, h).data;
  const two = ctx.getImageData(w + 20, 0, w, h).data;
  const heat = ctx.createImageData(w, h);
  const bands = Array(10).fill(0);
  let wrong = 0;
  for (let i = 0; i < one.length; i += 4) {
    const delta = Math.max(Math.abs(one[i] - two[i]), Math.abs(one[i + 1] - two[i + 1]), Math.abs(one[i + 2] - two[i + 2]));
    const bad = delta > 24; // Below this is font smoothing, not a visible difference.
    if (bad) { wrong += 1; bands[Math.floor(Math.floor(i / 4 / w) / h * 10)] += 1; }
    heat.data.set(bad ? [255, 0, 60, 255] : [one[i] / 4 + 190, one[i + 1] / 4 + 190, one[i + 2] / 4 + 190, 255], i);
  }
  ctx.putImageData(heat, (w + 20) * 2, 0);
  const percent = (n, total) => Math.round(n / total * 10000) / 100;
  return {
    png: canvas.toDataURL('image/png').split(',')[1],
    report: { mismatchPercent: percent(wrong, w * h), originalSize: [left.width, left.height], copySize: [right.width, right.height], mismatchByTenthFromTop: bands.map((n) => percent(n, w * h / 10)) },
  };
}

async function diff(browser, first, { out, second }) {
  if (!second) throw new Error('diff needs two pictures');
  const page = await browser.newPage();
  const toUrl = (path) => `data:image/png;base64,${readFileSync(path).toString('base64')}`;
  const { png, report } = await page.evaluate(comparePixels, [toUrl(first), toUrl(second)]);
  writeFileSync(out, Buffer.from(png, 'base64'));
  return { ...report, picture: out };
}

async function main() {
  const { values, positionals: [command, target, second] } = parseArgs({
    allowPositionals: true, options: { out: { type: 'string' }, select: { type: 'string' }, hide: { type: 'string' } },
  });
  if (command === 'browser') {
    process.stdout.write(`${loadPlaywright().chromium.executablePath()}\n`);
    return;
  }
  const action = { map, look, diff }[command];
  if (!action || !target || !values.out) throw new Error(USAGE);
  if (action !== diff && !/^(https?|file):$/.test(URL.parse(target)?.protocol ?? '')) throw new Error(`Not a web address: ${target}`);
  const out = resolve(values.out);
  mkdirSync(action === diff ? dirname(out) : out, { recursive: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    process.stdout.write(`${JSON.stringify(await action(browser, target, { ...values, out, second }), null, 1)}\n`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
