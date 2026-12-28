import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checksumMatches, nodeIsSupported, nodeProblem } from '../install.mjs';

const installer = join(import.meta.dirname, '..', 'install.mjs');
const emptyHome = () => mkdtempSync(join(tmpdir(), 'home-'));
const run = (home, ...args) => spawnSync(process.execPath, [installer, ...args], {
  encoding: 'utf8', env: { ...process.env, HOME: home, CLAUDE_CONFIG_DIR: join(home, '.claude'), PATH: '/usr/bin:/bin' },
});

test('a dry run lists every part and creates no files', () => {
  const home = emptyHome();
  const { stdout } = run(home, '--dry-run');
  for (const part of ['superpowers', 'ui-ux-pro-max', 'rea', 'be-delusional', '100x', 'browser', 'stole-that-shit']) assert.match(stdout, new RegExp(part));
  assert.deepEqual(readdirSync(home), []);
});

test('nothing is installed without a yes', () => {
  const home = emptyHome();
  const result = run(home);
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /--yes/);
  assert.deepEqual(readdirSync(home), []);
});

test('uninstall on a machine without it changes nothing', () => {
  const home = emptyHome();
  assert.equal(run(home, 'uninstall').status, 0);
  assert.deepEqual(readdirSync(home), []);
});

test('a download with the wrong checksum is refused', () => {
  assert.equal(checksumMatches(Buffer.from('hello'), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'), true);
  assert.equal(checksumMatches(Buffer.from('hellO'), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'), false);
});

test('node versions the tools cannot run on are refused', () => {
  for (const good of ['22.23.4', '24.22.1', '26.15.0', '27.0.0']) assert.equal(nodeIsSupported(good), true, good);
  for (const bad of ['20.1.0', '22.22.3', '23.9.0', '24.1.0', '25.9.0', '26.12.0']) assert.equal(nodeIsSupported(bad), false, bad);
});

test('an old Node only matters when REA still has to be installed', () => {
  assert.equal(nodeProblem('22.22.3', false), undefined);
  assert.equal(nodeProblem('26.15.0', true), undefined);
  assert.match(nodeProblem('22.22.3', true), /22\.22\.3 is too old/);
  assert.match(nodeProblem('18.0.0', false), /18\.0\.0 is too old/);
});
