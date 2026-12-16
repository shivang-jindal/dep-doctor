import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { main } from '../src/cli.js';
import { runDoctor } from '../src/run.js';
import { validateReport } from '../src/report.js';
import {
  SAMPLE_APP,
  fixedClock,
  execStub,
  applyAndTestStub,
  makeTempDir,
  rmrf,
  writeJson,
} from './support.js';

/** Run the CLI with injectable stdout/stderr — no globals touched. */
function run(argv) {
  let stdout = '';
  let stderr = '';
  const code = main(argv, {
    stdout: { write: (s) => { stdout += s; } },
    stderr: { write: (s) => { stderr += s; } },
  });
  return { code, stdout, stderr };
}

/** Minimal report that all three renderers can render. */
function baseReport(over = {}) {
  return {
    schemaVersion: 1,
    tool: 'dep-doctor',
    version: '0.1.0',
    generatedAt: '2026-01-01T00:00:00.000Z',
    root: SAMPLE_APP,
    config: { source: 'defaults' },
    baseline: {
      ok: true,
      testCommand: 'node --test',
      testSource: 'flag',
      sha: null,
      treeHash: 'a'.repeat(64),
      startedAt: '2026-01-01T00:00:00.000Z',
      durationMs: 5,
      timedOut: false,
      output: '',
    },
    plan: {
      outdatedSource: 'offline-file',
      outdatedFile: null,
      packageManager: null,
      lockfiles: [],
      testCommand: 'node --test',
      entries: [],
    },
    results: [],
    budgets: { attemptsPerDep: 3, minutesPerDep: 30, totals: { attempts: 0, minutesSpent: 0 } },
    summary: { 'already-green': 0, 'will-break': 0, 'needs-human': 0, unknown: 0, skipped: 0, total: 0 },
    exitCode: 0,
    notes: [],
    ...over,
  };
}

function withReport(t, report) {
  const dir = makeTempDir('dep-doctor-report-');
  t.after(() => rmrf(dir));
  const file = path.join(dir, 'report.json');
  writeJson(file, report);
  return file;
}

test('report: re-renders a saved report in every format and carries its exit code', (t) => {
  const file = withReport(t, baseReport({ exitCode: 1 }));

  const terminal = run(['report', file]);
  assert.equal(terminal.code, 1);
  assert.match(terminal.stdout, /dep-doctor v0\.1\.0 — triage report/);
  assert.match(terminal.stdout, /exit 1 — human action needed/);

  const json = run(['report', file, '--format', 'json']);
  assert.equal(json.code, 1);
  assert.equal(JSON.parse(json.stdout).schemaVersion, 1);

  const md = run(['report', file, '--format', 'md']);
  assert.equal(md.code, 1);
  assert.match(md.stdout, /## dep-doctor triage report/);
});

test('report: exit code is clamped to the documented 0..3 gate', (t) => {
  const file = withReport(t, baseReport());
  writeJson(file, baseReport({ exitCode: 99 }));
  assert.equal(run(['report', file]).code, 3);
  writeJson(file, baseReport({ exitCode: -5 }));
  assert.equal(run(['report', file]).code, 0);
  writeJson(file, baseReport({ exitCode: 2 }));
  assert.equal(run(['report', file]).code, 2);
});

test('report: missing file, invalid JSON and wrong schema are usage errors', (t) => {
  const dir = makeTempDir('dep-doctor-report-');
  t.after(() => rmrf(dir));

  const missing = run(['report', path.join(dir, 'nope.json')]);
  assert.equal(missing.code, 2);
  assert.match(missing.stderr, /report file not found/);

  const file = path.join(dir, 'report.json');
  fs.writeFileSync(file, 'not-json{{{', 'utf8');
  const invalid = run(['report', file]);
  assert.equal(invalid.code, 2);
  assert.match(invalid.stderr, /report file is not valid JSON/);

  writeJson(file, baseReport({ schemaVersion: 2 }));
  const wrongSchema = run(['report', file]);
  assert.equal(wrongSchema.code, 2);
  assert.match(wrongSchema.stderr, /unsupported report schemaVersion: 2/);
});

test('report: a structurally broken report is one clean error, not a stack trace', (t) => {
  const broken = baseReport();
  delete broken.results;
  broken.baseline = null;
  broken.budgets = {};
  const file = withReport(t, broken);

  const { code, stderr } = run(['report', file]);
  assert.equal(code, 2);
  assert.match(stderr, /report file is not a dep-doctor report/);
  assert.match(stderr, /"results" must be an array/);
  assert.match(stderr, /"baseline" must be an object/);
  assert.match(stderr, /"budgets\.totals" must be present/);
  assert.doesNotMatch(stderr, /unexpected error/, 'no generic catch-all path');
  assert.doesNotMatch(stderr, /\n\s+at /, 'no stack trace');
});

test('report: result entries must carry their attempts array', (t) => {
  const file = withReport(t, baseReport({ results: [{ name: 'zod', status: 'will-break' }] }));
  const { code, stderr } = run(['report', file]);
  assert.equal(code, 2);
  assert.match(stderr, /results\[0\]\.attempts must be an array/);
});

test('validateReport accepts a report produced by runDoctor', () => {
  const { report } = runDoctor(
    { root: SAMPLE_APP },
    {
      exec: execStub({ code: 0, stdout: 'ok' }),
      clock: fixedClock(),
      applyAndTest: applyAndTestStub({}),
    },
  );
  assert.deepEqual(validateReport(report), []);
});
