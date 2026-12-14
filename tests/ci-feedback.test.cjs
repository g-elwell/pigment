const { test } = require('node:test');
const assert = require('node:assert/strict');
const { acceptanceStatus, classify, extractDiagnostics, latestRun, overall, summary } = require('../scripts/ci-feedback.cjs');

test('feedback distinguishes lint, behavioural, dependency, build and unknown failures', () => {
  for (const [name, category] of [
    ['Run pnpm run lint:js', 'lint'],
    ['Run composer lint', 'lint'],
    ['Run critical UI merge checks (no catalogue screenshots)', 'behavioural'],
    ['Run pnpm install --frozen-lockfile', 'dependency-or-infrastructure'],
    ['Run pnpm run build', 'build'],
    ['Unexpected command', 'unknown'],
  ]) assert.equal(classify(name).category, category);
  assert.equal(classify('Run pnpm run lint:css').mechanicalRepair, 'possible');
});

test('only the latest run for the exact branch, repository and head is selected', () => {
  const head = { sha: 'abc', ref: 'feature', repo: { full_name: 'owner/repo' } };
  const run = { name: 'Validate and build', head_sha: head.sha, head_branch: head.ref, head_repository: head.repo };
  const runs = [{ ...run, id: 1 }, { ...run, id: 2 }, { ...run, id: 3, head_sha: 'old' }, { ...run, id: 4, head_branch: 'other' }, { ...run, id: 5, head_repository: { full_name: 'fork/repo' } }];
  assert.equal(latestRun(runs, { workflow: run.name }, head).id, 2);
});

test('pending or cancelled checks never produce passing feedback', () => {
  const success = { status: 'completed', conclusion: 'success' };
  assert.equal(overall([success, success]), 'passed');
  assert.equal(overall([success, { status: 'queued', conclusion: null }]), 'pending');
  assert.equal(overall([success, { status: 'completed', conclusion: 'cancelled' }]), 'incomplete');
  assert.equal(overall([success, { status: 'completed', conclusion: 'failure' }]), 'failed');
});

test('diagnostics are bounded, strip terminal colours and stay out of the PR comment', () => {
  const diagnostics = extractDiagnostics('normal\n\x1b[31mTypeError: bad value\x1b[0m\ncontext\n' + 'error: ' + 'x'.repeat(700));
  assert.ok(diagnostics.includes('TypeError: bad value'));
  assert.ok(diagnostics.every(line => line.length <= 500));
  const body = summary({ commit: 'abc', status: 'failed', checks: [], failures: [{ check: 'review', category: 'behavioural', reproduction: 'pnpm test', diagnostics: ['@someone unsafe output'] }] }, 'https://github.com/owner/repo/actions/runs/1');
  assert.match(body, /pigment-ci-feedback:v1/);
  assert.doesNotMatch(body, /@someone/);
  assert.match(body, /pnpm test/);
});

test('acceptance reports verification independently of successful scope detection', () => {
  const scope = { name: 'Determine candidate acceptance scope', conclusion: 'success' };
  const verify = { name: 'Verify candidate acceptance in Playground', conclusion: 'failure' };
  assert.equal(acceptanceStatus({ steps: [scope, verify] }), 'failure');
  assert.equal(acceptanceStatus({ steps: [scope] }), 'pending');
  assert.equal(acceptanceStatus({ status: 'completed', steps: [scope] }), 'not run');
  assert.equal(acceptanceStatus({ steps: [{ ...verify, conclusion: 'skipped' }] }), 'skipped');
  assert.equal(acceptanceStatus({ steps: [{ name: 'Verify candidate homepage in Playground', conclusion: 'success' }] }), 'success');
});
