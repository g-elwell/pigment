const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isBoundary, recordingSelection, acceptanceChanges, verifyResults } = require('../scripts/acceptance.cjs');
const { summary } = require('../scripts/ci-feedback.cjs');

test('acceptance recording is scoped to changed journeys or shared verification inputs', () => {
  assert.deepEqual(recordingSelection(['src/store.js', 'playground/readme-demo.spec.mjs']), { all: false, files: [] });
  assert.deepEqual(recordingSelection(['playground/homepage.spec.mjs', 'playground/acceptance/draft.spec.mjs']), { all: false, files: ['playground/acceptance/draft.spec.mjs', 'playground/homepage.spec.mjs'] });
  assert.deepEqual(recordingSelection(['playground/workspace.mjs']), { all: true, files: [] });
  assert.equal(isBoundary('playground/acceptance/fixtures/data.json'), true);
  assert.equal(isBoundary('tests/document.test.cjs'), false);
});
test('acceptance diff flags assertions, deletion, rename and shared config even without a patch', () => {
  const changes = acceptanceChanges([
    { filename: 'playground/homepage.spec.mjs', status: 'modified', patch: '-  expect(x).toBe(1);\n+  expect(x).toBe(2);' },
    { filename: 'playground/responsive.spec.mjs', status: 'removed', patch: "-test( 'Responsive', async () => {} );" },
    { filename: 'other.spec.mjs', previous_filename: 'playground/acceptance/old.spec.mjs', status: 'renamed' },
    { filename: 'playground/playwright.config.mjs', status: 'modified' },
    { filename: 'tests/document.test.cjs', status: 'modified' },
  ]);
  assert.equal(changes.length, 4);
  assert.deepEqual(changes[0].titles, { added: [], removed: [] });
  assert.deepEqual(changes[1].titles.removed, ['Responsive']);
  assert.equal(changes[2].previousPath, 'playground/acceptance/old.spec.mjs');
  assert.equal(changes[3].kind, 'verification input');
  const body = summary({ repository: 'owner/repo', pr: 1, commit: 'abc', status: 'passed', checks: [], failures: [], acceptance: { changes, status: 'success', evidenceUrl: 'https://github.com/owner/repo/actions/runs/1/artifacts/2' }, merge: { merged: true } }, 'https://github.com/owner/repo/actions/runs/3');
  assert.match(body, /retrospective review/);
  assert.match(body, /homepage\.spec\.mjs/);
  assert.match(body, /Removed declaration/);
  assert.match(body, /Acceptance evidence/);
  assert.match(body, /merged/);
});

test('acceptance results cannot silently skip or mark expected failures', () => {
  const report = { stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 }, suites: [{ specs: [{ tests: [{ expectedStatus: 'passed', status: 'expected' }] }] }] };
  assert.equal(verifyResults(report), 1);
  for (const key of ['skipped', 'unexpected', 'flaky']) assert.throws(() => verifyResults({ ...report, stats: { ...report.stats, [key]: 1 } }));
  assert.throws(() => verifyResults({ ...report, suites: [{ specs: [{ tests: [{ expectedStatus: 'failed', status: 'expected' }] }] }] }));
  assert.throws(() => verifyResults({ ...report, stats: { ...report.stats, expected: 0 } }));
});
