#!/usr/bin/env node
// Installs the skill and the five skills it conducts, each from its own authors. Shows the plan and asks first.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HOME = homedir();
const CLAUDE = process.env.CLAUDE_CONFIG_DIR ?? join(HOME, '.claude');
const SKILLS = join(CLAUDE, 'skills');
const OURS = join(HOME, '.stole-that-shit');
const RECORD = join(OURS, 'installed.json');
const REA_VERSION = '7.2.0';
const REA = join(OURS, 'node_modules', '.bin', 'rea');
const X_VERSION = '0.2.0';
const X_SHA256 = 'cac676c7317f21c1a6bfa846460b706181edfcc3fbe3ac9e8b719312a50d8ed1';
const X_URL = `https://github.com/DeadInternetStudios/100x-engineer-skill/releases/download/v${X_VERSION}/100x-engineer-skill-${X_VERSION}.tgz`;
const X = join(HOME, '.100x', 'bin', '100x');
const DELUSIONAL_URL = 'https://raw.githubusercontent.com/DannyMac180/skills/870ba2ca94e0527cedc7a5206774c4472a2c737e/be-delusional/SKILL.md';
const DELUSIONAL_SHA256 = '26b591dc97b0202aa92b136c00827cc5df738ffd2af503100e79441500b1c064';

export const checksumMatches = (bytes, sha256) => createHash('sha256').update(bytes).digest('hex') === sha256;

export function nodeIsSupported(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  const minimum = { 22: [23, 4], 24: [22, 1], 26: [12, 1] }[major];
  return minimum ? minor > minimum[0] || (minor === minimum[0] && patch >= minimum[1]) : major > 26;
}

// Only REA needs the newest Node. The rest runs on any Node 22 or later.
export function nodeProblem(version, needsRea) {
  if (needsRea ? nodeIsSupported(version) : Number(version.split('.')[0]) >= 22) return undefined;
  return `Node ${version} is too old${needsRea ? ' for REA' : ''}. Use 22.23.4+, 24.22.1+ or 26.12.1+ from https://nodejs.org. If you have a newer one already, put its folder first in PATH.`;
}

const environment = { ...process.env, PATH: [join(HOME, '.local', 'bin'), process.env.PATH].join(delimiter) };
const succeeds = (command, ...args) => spawnSync(command, args, { env: environment, stdio: 'ignore' }).status === 0;

function run(command, ...args) {
  return new Promise((done, fail) => {
    const child = spawn(command, args, { env: environment, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', fail);
    child.on('close', (code) => (code === 0 ? done(output) : fail(new Error(`${command} ${args.join(' ')}\n${output.trim().slice(-1500)}`))));
  });
}

async function download(url, sha256) {
  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!checksumMatches(bytes, sha256)) throw new Error(`The checksum of ${url} does not match. Nothing from it was used.`);
  return bytes;
}

const npmInstall = (what) => run('npm', 'install', '--prefix', OURS, '--no-audit', '--no-fund', '--loglevel', 'error', what);

const plugin = (name, marketplace, source) => ({
  name,
  from: `github.com/${source}`,
  adds: 'Claude Code plugin',
  present: () => (spawnSync('claude', ['plugin', 'list'], { env: environment, encoding: 'utf8' }).stdout ?? '').includes(`${name}@`),
  async add() {
    await run('claude', 'plugin', 'marketplace', 'add', source);
    await run('claude', 'plugin', 'install', `${name}@${marketplace}`);
  },
  remove: () => run('claude', 'plugin', 'uninstall', `${name}@${marketplace}`),
});

// Parts in one lane run in order; lanes run side by side. Plugins and REA both edit Claude's settings, so they share a lane.
const lanes = [
  [
    plugin('superpowers', 'superpowers-marketplace', 'obra/superpowers-marketplace'),
    plugin('ui-ux-pro-max', 'ui-ux-pro-max-skill', 'nextlevelbuilder/ui-ux-pro-max-skill'),
    {
      name: 'rea',
      from: 'github.com/morluto/rea',
      adds: `rea-agents ${REA_VERSION} in ~/.stole-that-shit, its skill, and an MCP server in Claude Code`,
      present: () => existsSync(join(SKILLS, 'reverse-engineer-anything')),
      async add() {
        await npmInstall(`rea-agents@${REA_VERSION}`);
        await run(REA, 'setup', '--yes', '--client', 'claude_code');
      },
      remove: () => run(REA, 'uninstall'),
    },
  ],
  [
    {
      name: '100x',
      from: 'github.com/DeadInternetStudios/100x-engineer-skill',
      adds: `100x ${X_VERSION} (checksum verified), links in ~/.100x, ~/.agents/skills and ~/.local/bin`,
      present: () => existsSync(X) && existsSync(join(SKILLS, '100x')),
      async add() {
        mkdirSync(join(OURS, '100x'), { recursive: true });
        const file = join(OURS, `100x-${X_VERSION}.tgz`);
        writeFileSync(file, await download(X_URL, X_SHA256));
        await run('npm', 'install', '--prefix', join(OURS, '100x'), '--no-audit', '--no-fund', '--loglevel', 'error', file);
        await run(process.execPath, join(OURS, '100x', 'node_modules', '100x-engineer-skill', 'bin', '100x.mjs'), 'install', '--also-dir', SKILLS);
      },
      remove: () => run(X, 'install', '--uninstall'),
    },
    {
      name: 'browser',
      from: 'playwright.dev, through 100x',
      adds: 'Playwright in ~/.100x and Chromium in the Playwright cache',
      present: () => existsSync(X) && succeeds(X, 'browsers', '--check'),
      add: () => run(X, 'browsers'),
      remove: async () => process.stdout.write('  Chromium stays in the Playwright cache, because other tools may use it.\n'),
    },
  ],
  [
    {
      name: 'be-delusional',
      from: 'github.com/DannyMac180/skills',
      adds: 'one skill file (checksum verified)',
      present: () => existsSync(join(SKILLS, 'be-delusional')),
      async add() {
        const file = await download(DELUSIONAL_URL, DELUSIONAL_SHA256);
        mkdirSync(join(SKILLS, 'be-delusional'), { recursive: true });
        writeFileSync(join(SKILLS, 'be-delusional', 'SKILL.md'), file);
      },
      remove: async () => rmSync(join(SKILLS, 'be-delusional'), { recursive: true, force: true }),
    },
    {
      name: 'stole-that-shit',
      from: 'this repository',
      adds: 'the skill itself',
      present: () => false, // Always copied, so running the installer again updates it.
      add: async () => cpSync(join(import.meta.dirname, 'skill'), join(SKILLS, 'stole-that-shit'), { recursive: true }),
      remove: async () => rmSync(join(SKILLS, 'stole-that-shit'), { recursive: true, force: true }),
    },
  ],
];
const parts = lanes.flat();

const readRecord = () => (existsSync(RECORD) ? JSON.parse(readFileSync(RECORD, 'utf8')) : []);
function writeRecord(names) {
  mkdirSync(OURS, { recursive: true });
  writeFileSync(RECORD, JSON.stringify([...new Set(names)]));
}

async function approve(yes) {
  if (yes) return true;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question('\nInstall these? [y/N] ');
  prompt.close();
  return /^y(es)?$/i.test(answer.trim());
}

async function install({ yes, 'dry-run': dryRun }) {
  const missing = new Set(parts.filter((part) => !part.present()));
  process.stdout.write('stole-that-shit will add:\n\n');
  for (const part of parts) {
    process.stdout.write(missing.has(part) ? `  + ${part.name}: ${part.adds}\n      from ${part.from}\n` : `  = ${part.name}: already here, left alone\n`);
  }
  process.stdout.write('\nUndo later with: npx github:hd7777/stole-that-shit uninstall\n');
  const problem = nodeProblem(process.versions.node, [...missing].some((part) => part.name === 'rea'));
  if (dryRun) {
    if (problem) process.stdout.write(`\nBefore you install: ${problem}\n`);
    return;
  }
  if (!yes && !process.stdin.isTTY) throw new Error('Nothing was installed. Run it in a terminal to answer, or add --yes.');
  if (problem) throw new Error(problem);
  if (!succeeds('claude', '--version')) throw new Error('Claude Code is missing. Install it first: https://claude.com/claude-code');
  if (!(await approve(yes))) {
    process.exitCode = 1;
    return;
  }
  const started = Date.now();
  const results = await Promise.allSettled(lanes.map(async (lane) => {
    for (const part of lane.filter((p) => missing.has(p))) {
      writeRecord([...readRecord(), part.name]); // Before the work, so a half-finished part can still be undone.
      await part.add();
      process.stdout.write(`  done: ${part.name} (${Math.round((Date.now() - started) / 1000)}s)\n`);
    }
  }));
  const failures = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  if (failures.length) throw new Error(`Some parts failed. Run the same command again to retry only those.\n\n${failures.join('\n\n')}`);
  process.stdout.write(`\nReady in ${Math.round((Date.now() - started) / 1000)}s. Open a new Claude Code session and type:\n\n  /stole-that-shit https://linear.app\n`);
}

async function uninstall() {
  const added = readRecord();
  const failures = [];
  for (const part of parts.filter((p) => added.includes(p.name)).reverse()) {
    try {
      await part.remove();
      process.stdout.write(`  removed: ${part.name}\n`);
    } catch (error) {
      failures.push(part.name);
      process.stderr.write(`  could not remove ${part.name}: ${error.message}\n`);
    }
  }
  if (failures.length) {
    writeRecord(failures);
    process.exitCode = 1;
    return;
  }
  rmSync(OURS, { recursive: true, force: true });
  process.stdout.write(added.length ? 'Removed everything this installer added.\n' : 'Nothing to remove.\n');
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { yes: { type: 'boolean', short: 'y' }, 'dry-run': { type: 'boolean' } } });
  if (positionals[0] === 'uninstall') return uninstall();
  if (positionals.length) throw new Error('Usage: stole-that-shit [--dry-run] [--yes]  or  stole-that-shit uninstall');
  return install(values);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`\n${error.message}\n`);
    process.exitCode = 1;
  });
}
