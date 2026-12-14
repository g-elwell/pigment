const { test } = require('node:test');
const assert = require('node:assert/strict');
const { acceptanceStatus, classify, extractDiagnostics, latestRun, overall, summary, notifyFailure } = require('../scripts/ci-feedback.cjs');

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

test('one failure event per head links to the shared summary even across reruns', () => {
  const report = { repository: 'owner/repo', pr: 7, commit: 'abcdef1234', status: 'failed', merge: { merged: false } };
  const feedback = { html_url: 'https://github.com/owner/repo/pull/7#issuecomment-42' };
  const comments = [];
  const request = (path, args) => {
    if (path === 'repos/owner/repo/pulls/7') return { state: 'open', head: { sha: report.commit } };
    assert.equal(path, 'repos/owner/repo/issues/7/comments');
    assert.deepEqual(args.slice(0, 3), ['--method', 'POST', '-f']);
    comments.push({ user: { login: 'github-actions[bot]' }, body: args[3].slice('body='.length) });
  };
  notifyFailure(report, comments, feedback, request);
  assert.equal(comments[0].body.split('\n')[1], 'CI failed at `abcdef1`. [View CI feedback](' + feedback.html_url + ')');
  notifyFailure(report, comments, feedback, request);
  assert.equal(comments.length, 1);
  report.commit = 'abcdef1999';
  notifyFailure(report, comments, feedback, request);
  assert.equal(comments.length, 2);
  comments[1].user.login = 'someone-else';
  notifyFailure(report, comments, feedback, request);
  assert.equal(comments.length, 3);
});

test('no failure event for healthy, pending, incomplete, merged, closed or superseded heads', () => {
  const report = { commit: 'abc', status: 'failed', merge: { merged: false } };
  for (const status of ['passed', 'pending', 'incomplete']) {
    notifyFailure({ ...report, status }, [], {}, assert.fail);
  }
  notifyFailure({ ...report, merge: { merged: true } }, [], {}, assert.fail);
  for (const pr of [{ state: 'closed', head: { sha: 'abc' } }, { state: 'open', head: { sha: 'new' } }]) {
    notifyFailure(report, [], {}, (path, args) => {
      assert.equal(args, undefined);
      return pr;
    });
  }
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

test('scope detection failures point to the scope command, not the Playground verification', () => {
  const scope = classify('Determine candidate acceptance scope');
  assert.match(scope.reproduction, /node scripts\/acceptance\.cjs needed/);
  assert.equal(classify('Verify candidate acceptance in Playground').category, 'integration');
});

test('design diagnostics reproduce the actual browser coverage of each workflow step', () => {
  assert.equal(classify('Run full cross-browser design review and capture catalogue').reproduction, 'pnpm run design:test');
  assert.equal(classify('Run critical UI merge checks (no catalogue screenshots)').reproduction, 'pnpm run design:test --project=chromium --grep @merge');
});
