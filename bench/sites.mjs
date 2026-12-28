// Runs map and look on real websites and writes docs/results.md. Pictures go to a temp folder and are never published.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const SITES = `linear.app stripe.com vercel.com apple.com airbnb.com github.com notion.com figma.com framer.com shopify.com
nytimes.com wikipedia.org tailwindcss.com spotify.com nike.com gov.uk arc.net superhuman.com awwwards.com amazon.com`.split(/\s+/);
const AT_ONCE = 6;
const eyes = join(import.meta.dirname, '..', 'skill', 'scripts', 'eyes.mjs');
const out = mkdtempSync(join(tmpdir(), 'bench-'));
const see = async (...args) => JSON.parse((await promisify(execFile)(process.execPath, [eyes, ...args], { timeout: 120_000 })).stdout);

async function check(site) {
  const started = Date.now();
  const folder = join(out, site);
  try {
    const { sections } = await see('map', `https://${site}`, '--out', join(folder, 'map'));
    if (sections.length < 2) throw new Error(`map found only ${sections.length} section`);
    const chosen = sections[Math.floor(sections.length / 2)];
    await see('look', `https://${site}`, '--select', chosen.selector, '--out', join(folder, 'look'));
    const spec = JSON.parse(readFileSync(join(folder, 'look', 'spec.json'), 'utf8'));
    const desktop = spec.widths[1440];
    if (desktop.hidden || !desktop.elements.length) throw new Error('nothing measured on desktop');
    if (statSync(join(folder, 'look', 'region-1440.png')).size < 1500) throw new Error('blank picture');
    const widths = Object.values(spec.widths).filter((w) => !w.hidden).length;
    return { site, ok: true, sections: sections.length, elements: desktop.elements.length, widths, hovers: spec.hover.length, seconds: Math.round((Date.now() - started) / 1000) };
  } catch (error) {
    return { site, ok: false, reason: (error.stderr || error.message).trim().split('\n')[0].slice(0, 140), seconds: Math.round((Date.now() - started) / 1000) };
  }
}

const chosen = process.argv.slice(2).length ? process.argv.slice(2) : SITES;
const queue = [...chosen];
const results = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  while (queue.length) results.push(await check(queue.shift()));
}));
results.sort((a, b) => chosen.indexOf(a.site) - chosen.indexOf(b.site));
const passed = results.filter((r) => r.ok).length;
const rows = results.map((r) => (r.ok
  ? `| ${r.site} | pass | ${r.sections} | ${r.elements} | ${r.widths} of 3 | ${r.hovers} | ${r.seconds}s |`
  : `| ${r.site} | **fail**: ${r.reason} | | | | | ${r.seconds}s |`));
const table = `| Site | Result | Sections found | Elements measured | Widths | Hover effects | Time |\n|---|---|---|---|---|---|---|\n${rows.join('\n')}`;
process.stdout.write(`${table}\n\n${passed} of ${results.length} passed. Pictures: ${out}\n`);
if (chosen === SITES) {
  writeFileSync(join(import.meta.dirname, '..', 'docs', 'results.md'), `# Results on real websites

${passed} of ${results.length} passed on ${new Date().toISOString().slice(0, 10)} (${process.platform}, ${AT_ONCE} sites at a time). Run it yourself with \`npm run bench\`.

For each homepage, the script numbers the sections, then measures the middle one. A pass means: at least two sections found, at least one element measured on desktop, and a picture that is not blank. A pass does not mean a person checked the measurements.

${table}
`);
}
