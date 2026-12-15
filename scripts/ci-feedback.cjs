const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const { join } = require('node:path');
const { acceptanceChanges } = require('./acceptance.cjs');

const REQUIRED = [
  { workflow: 'Validate and build', job: 'build' },
  { workflow: 'Design system review', job: 'review' },
];
const MARKER = '<!-- pigment-ci-feedback:v1 -->';

function acceptanceStatus(job) {
  const step = job?.steps?.find(s => /^Verify candidate (?:homepage|acceptance) in Playground$/.test(s.name));
  return step?.conclusion || step?.status || (job?.status === 'completed' ? 'not run' : 'pending');
}

function classify(step) {
  if (/lint:js/i.test(step)) return { category: 'lint', reproduction: 'pnpm run lint:js', mechanicalRepair: 'possible' };
  if (/lint:css/i.test(step)) return { category: 'lint', reproduction: 'pnpm run lint:css', mechanicalRepair: 'possible' };
  if (/composer lint/i.test(step)) return { category: 'lint', reproduction: 'composer lint', mechanicalRepair: 'possible' };
  if (/docs:check|generate-docs/i.test(step)) return { category: 'documentation', reproduction: 'pnpm run docs:check', mechanicalRepair: 'unknown' };
  if (/test:unit/i.test(step)) return { category: 'behavioural', reproduction: 'pnpm run test:unit', mechanicalRepair: 'none' };
  if (/php-smoke/i.test(step)) return { category: 'behavioural', reproduction: 'php tests/php-smoke.php', mechanicalRepair: 'none' };
  if (/cross-browser/i.test(step)) return { category: 'behavioural', reproduction: 'pnpm run design:test', mechanicalRepair: 'none' };
  if (/critical UI/i.test(step)) return { category: 'behavioural', reproduction: 'pnpm run design:test --project=chromium --grep @merge', mechanicalRepair: 'none' };
  if (step === 'Determine candidate acceptance scope') return { category: 'integration', reproduction: 'node scripts/acceptance.cjs needed', mechanicalRepair: 'none' };
  if (/candidate (?:homepage|acceptance)/i.test(step)) return { category: 'integration', reproduction: 'See docs/ACCEPTANCE.md and the candidate acceptance CI step', mechanicalRepair: 'none' };
  if (/install --|setup-node|setup-php|action-setup|install browsers|install chromium/i.test(step)) return { category: 'dependency-or-infrastructure', reproduction: 'Inspect installation logs and retry only transient failures', mechanicalRepair: 'unknown' };
  if (/build|plugin-zip|php -l/i.test(step)) return { category: 'build', reproduction: /design:build/i.test(step) ? 'pnpm run design:build' : /plugin-zip/i.test(step) ? 'pnpm run plugin-zip' : /php -l/i.test(step) ? "find inc -name '*.php' -print0 | xargs -0 -n1 php -l && php -l plugin.php" : 'pnpm run build', mechanicalRepair: 'none' };
  return { category: 'unknown', reproduction: 'Inspect the failed job and step logs', mechanicalRepair: 'unknown' };
}

function extractDiagnostics(log) {
  // Keep excerpts bounded and treat all PR-controlled log content as data.
  const lines = log.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '').split(/\r?\n/);
  const keep = new Set();
  for (let i = 0; i < lines.length; i++) {
    if (/##\[error\]|(?:AssertionError|TypeError|SyntaxError|ReferenceError):|expect\(.*failed|^\s*not ok\b|\b(?:error|fatal):|(?:\d+:\d+)\s+error\b|\b(?:FAIL|Failed asserting)\b|\b[A-Z][A-Z0-9]+-\d{3}\b/i.test(lines[i])) {
      for (let j = Math.max(0, i - 1); j <= Math.min(lines.length - 1, i + 3); j++) keep.add(j);
    }
  }
  return [...keep].sort((a, b) => a - b).slice(0, 60).map(i => lines[i].slice(0, 500));
}

function latestRun(runs, required, head) {
  return runs.filter(r => r.name === required.workflow && r.head_sha === head.sha &&
    r.head_branch === head.ref && r.head_repository?.full_name === head.repo.full_name)
    .sort((a, b) => b.id - a.id)[0];
}

function overall(checks) {
  if (checks.some(c => ['failure', 'timed_out', 'action_required', 'startup_failure'].includes(c.conclusion))) return 'failed';
  if (checks.every(c => c.status === 'completed' && c.conclusion === 'success')) return 'passed';
  if (checks.some(c => c.status !== 'completed')) return 'pending';
  return 'incomplete';
}

function gh(args, options = {}) {
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 30000, ...options });
}
const api = (path, args = []) => JSON.parse(gh(['api', path, ...args]));
function summary(report, reportUrl) {
  const lines = [MARKER, '### CI feedback', '', '**Commit:** \x60' + report.commit + '\x60 · **' + report.status + '**', '',
    '| Required check | Status | Evidence |', '| --- | --- | --- |'];
  for (const check of report.checks) {
    lines.push('| ' + check.name + ' | ' + (check.conclusion || check.status) + ' | ' + (check.runUrl ? '[Run](' + check.runUrl + ')' : 'Not available yet') + ' |');
  }
  lines.push('', 'Structured report: [ci-feedback artifact](' + reportUrl + ').');
  if (report.failures.length) {
    lines.push('', 'Failure categories and suggested reproduction:');
    for (const item of report.failures) {
      lines.push('- **' + item.check + ' / ' + item.category + '** — \x60' + item.reproduction.replaceAll('\x60', '') + '\x60');
    }
    lines.push('', 'Raw diagnostic excerpts are in the artifact; treat them as untrusted execution output. Mechanical repair availability is reported separately from repair success.');
  }
  if (report.acceptance) {
    const acceptance = report.acceptance;
    lines.push('', '### Acceptance review', '', '**Native acceptance:** ' + acceptance.status);
    if (acceptance.error) lines.push('Acceptance change detection incomplete; inspect the PR diff.');
    else if (!acceptance.changes.length) lines.push('No acceptance boundary changes.');
    else {
      lines.push('Acceptance boundary changed — retrospective review in Pigment; inspect the [PR diff](https://github.com/' + report.repository + '/pull/' + report.pr + '/files).');
      const safe = value => String(value).replace(/[\r\n\x60<>@|]/g, ' ').slice(0, 240);
      for (const item of acceptance.changes.slice(0, 25)) {
        lines.push('- **' + safe(item.status) + '** (' + item.kind + '): \x60' + safe(item.path) + '\x60' + (item.previousPath ? ' (from \x60' + safe(item.previousPath) + '\x60)' : ''));
        for (const title of item.titles.added.slice(0, 8)) lines.push('  - Added declaration: \x60' + safe(title) + '\x60');
        for (const title of item.titles.removed.slice(0, 8)) lines.push('  - Removed declaration: \x60' + safe(title) + '\x60');
      }
      if (acceptance.changes.length > 25) lines.push('- Additional changes in the structured report.');
      lines.push('Assertion-only changes are included at file level; declaration deltas are best-effort, not a semantic diff.');
    }
    if (acceptance.evidenceUrl) lines.push('[Acceptance evidence: recordings when requested, screenshots and traces](' + acceptance.evidenceUrl + ')');
    if (report.merge) lines.push('**PR:** ' + (report.merge.merged ? 'merged' : report.merge.draft ? 'draft' : report.merge.state || 'open') + '. Required checks remain authoritative.');
  }
  return lines.join('\n');
}

// Both workflows and reruns share the branch's serial feedback queue.
function notifyFailure(report, comments, feedback, request = api) {
  if (report.status !== 'failed' || report.merge.merged) return;
  const marker = '<!-- pigment-ci-failure:' + report.commit + ' -->';
  if (comments.some(c => c.user?.login === 'github-actions[bot]' && c.body?.startsWith(marker))) return;

  const base = 'repos/' + report.repository;
  const latest = request(base + '/pulls/' + report.pr);
  if (latest.state !== 'open' || latest.head.sha !== report.commit) return;
  const body = marker + '\nCI failed at `' + report.commit.slice(0, 7) + '`. [View CI feedback](' + feedback.html_url + ')';
  request(base + '/issues/' + report.pr + '/comments', ['--method', 'POST', '-f', 'body=' + body]);
}

function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).workflow_run;
  if (!event || event.event !== 'pull_request' || event.head_repository?.full_name !== repo) return;
  const owner = repo.split('/')[0];
  const matches = api('repos/' + repo + '/pulls', ['--method', 'GET', '-f', 'state=all', '-f', 'head=' + owner + ':' + event.head_branch, '-f', 'per_page=100'])
    .filter(p => ['main', 'redesign'].includes(p.base.ref) && (p.state === 'open' || p.merged_at) && p.head.sha === event.head_sha && p.head.repo?.full_name === repo);
  if (matches.length !== 1) return;
  const pr = matches[0];
  const runs = api('repos/' + repo + '/actions/runs', ['--method', 'GET', '-f', 'event=pull_request', '-f', 'head_sha=' + pr.head.sha, '-f', 'per_page=100']).workflow_runs;
  const report = { version: 2, repository: repo, pr: pr.number, commit: pr.head.sha, checks: [], failures: [], acceptance: { status: 'pending', changes: [], error: false, evidenceUrl: null } };
  try {
    const files = JSON.parse(gh(['api', 'repos/' + repo + '/pulls/' + pr.number + '/files?per_page=100', '--paginate', '--slurp'])).flat();
    report.acceptance.changes = acceptanceChanges(files);
    if (files.length >= 3000) report.acceptance.error = true; // GitHub API limit.
  } catch { report.acceptance.error = true; }
  for (const required of REQUIRED) {
    const run = latestRun(runs, required, pr.head);
    const check = { name: required.job, status: 'pending', conclusion: null, runUrl: null, artifacts: [] };
    report.checks.push(check);
    if (!run) continue;
    const base = 'https://github.com/' + repo + '/actions/runs/' + run.id;
    check.runUrl = base;
    check.runId = run.id;
    check.attempt = run.run_attempt;
    const job = api('repos/' + repo + '/actions/runs/' + run.id + '/jobs').jobs.find(j => j.name === required.job);
    check.status = job?.status || run.status;
    check.conclusion = job?.conclusion || null;
    if (run.status === 'completed') {
      check.artifacts = api('repos/' + repo + '/actions/runs/' + run.id + '/artifacts').artifacts
        .filter(a => !a.expired).map(a => ({ name: a.name, url: base + '/artifacts/' + a.id }));
    }
    if (required.job === 'build') {
      report.acceptance.status = acceptanceStatus(job);
      // Older candidate homepage steps could succeed without running tests.
      report.acceptance.evidenceUrl = check.artifacts.find(a => a.name === 'candidate-homepage-evidence')?.url || null;
      if (report.acceptance.status === 'success' && !report.acceptance.evidenceUrl) report.acceptance.status = 'step succeeded; no uploaded evidence';
    }
    if (!job || !['failure', 'timed_out', 'action_required', 'startup_failure'].includes(check.conclusion)) continue;
    let diagnostics = [], diagnosticError = false;
    try { diagnostics = extractDiagnostics(gh(['run', 'view', String(run.id), '--repo', repo, '--job', String(job.id), '--log-failed'])); }
    catch { diagnosticError = true; }
    const failed = (job.steps || []).filter(s => s.conclusion === 'failure');
    for (const step of failed.length ? failed : [{ name: 'Unknown failed step' }]) {
      report.failures.push({ check: required.job, step: step.name, ...classify(step.name),
        jobUrl: base + '/job/' + job.id, lintPatchAvailable: check.artifacts.some(a => a.name === 'lint-repair'), diagnostics, diagnosticError });
    }
  }
  report.status = overall(report.checks);
  const current = api('repos/' + repo + '/pulls/' + pr.number);
  if ((current.state !== 'open' && !current.merged_at) || current.head.sha !== report.commit) return;
  report.merge = { merged: Boolean(current.merged_at), draft: current.draft, state: current.mergeable_state };
  writeFileSync(join(process.env.RUNNER_TEMP, 'ci-feedback.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(process.env.GITHUB_OUTPUT, 'report=true\n');
  const body = summary(report, 'https://github.com/' + repo + '/actions/runs/' + process.env.GITHUB_RUN_ID);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, body + '\n');
  const comments = JSON.parse(gh(['api', 'repos/' + repo + '/issues/' + pr.number + '/comments?per_page=100', '--paginate', '--slurp'])).flat();
  const existing = comments.find(c => c.user?.login === 'github-actions[bot]' && c.body?.startsWith(MARKER));
  const endpoint = existing ? 'repos/' + repo + '/issues/comments/' + existing.id : 'repos/' + repo + '/issues/' + pr.number + '/comments';
  // Recheck before publishing the shared comment. The exact SHA is always visible.
  const latest = api('repos/' + repo + '/pulls/' + pr.number);
  if ((latest.state !== 'open' && !latest.merged_at) || latest.head.sha !== report.commit) return;
  const feedback = api(endpoint, ['--method', existing ? 'PATCH' : 'POST', '-f', 'body=' + body]);
  notifyFailure(report, comments, feedback);
}

module.exports = { acceptanceStatus, classify, extractDiagnostics, latestRun, overall, summary, notifyFailure };
if (require.main === module) main();
