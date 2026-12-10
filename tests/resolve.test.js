import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtureFiles = ['scripts/resolve.mjs', 'site/clock.js', 'site/incident.json'];

async function makeFixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'magician-resolve-'));
  await Promise.all(fixtureFiles.map(async (relative) => {
    const destination = path.join(root, relative);
    await cp(path.join(projectRoot, relative), destination, { recursive: true });
  }));
  // Keep the success case valid regardless of when this test suite is run.
  const now = Date.now();
  const incidentPath = path.join(root, 'site/incident.json');
  const incident = JSON.parse(await readFile(incidentPath, 'utf8'));
  incident.earliestStartAt = new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString();
  incident.startAt = new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString();
  incident.reportedAt = new Date(now - 2 * 60 * 1000).toISOString();
  await writeFile(incidentPath, `${JSON.stringify(incident, null, 2)}\n`);
  return root;
}

function resolveIn(root, completedAt) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/resolve.mjs'], {
      cwd: root,
      env: { ...process.env, COMPLETED_AT: completedAt },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => resolve({ code, output }));
  });
}

async function withFixture(run) {
  const root = await makeFixture();
  try {
    return await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test('resolver rejects timestamps without an explicit timezone', async () => withFixture(async (root) => {
  const result = await resolveIn(root, '2026-09-19T07:00:00');
  assert.notEqual(result.code, 0);
  assert.match(result.output, /explicit UTC or numeric timezone offset/);
}));

test('resolver rejects future and pre-report completions', async () => withFixture(async (root) => {
  const future = await resolveIn(root, '2099-01-01T00:00:00Z');
  assert.notEqual(future.code, 0);
  assert.match(future.output, /cannot be in the future/);

  // Between the fixture's startAt (now - 4 days) and reportedAt (now - 2 minutes).
  const beforeReport = await resolveIn(root, new Date(Date.now() - 60 * 60 * 1000).toISOString());
  assert.notEqual(beforeReport.code, 0);
  assert.match(beforeReport.output, /cannot be before reportedAt/);
}));

test('resolver freezes a valid completion and refuses repeat overwrite', async () => withFixture(async (root) => {
  const completedAt = new Date(Date.now() - 1_000).toISOString();
  const first = await resolveIn(root, completedAt);
  assert.equal(first.code, 0, first.output);
  const saved = JSON.parse(await readFile(path.join(root, 'site/incident.json'), 'utf8'));
  assert.equal(saved.resolvedAt, completedAt);

  const second = await resolveIn(root, new Date(Date.now() - 500).toISOString());
  assert.notEqual(second.code, 0);
  assert.match(second.output, /already resolved/);
  const unchanged = JSON.parse(await readFile(path.join(root, 'site/incident.json'), 'utf8'));
  assert.equal(unchanged.resolvedAt, completedAt);
}));
