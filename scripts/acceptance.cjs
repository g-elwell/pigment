const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

// Shared, small policy surface. Existing native specs stay in place until the
// ongoing Playground refactor lands; new journeys belong in acceptance/.
const isSpec = path => /^playground\/(?:homepage\.spec\.mjs|responsive\.spec\.mjs|acceptance\/.+\.spec\.mjs)$/.test(path);
const isBoundary = path => isSpec(path) ||
  /^playground\/acceptance\//.test(path) ||
  /^playground\/(?:playwright\.config\.mjs|blueprint\.json|build-bundle\.py|workspace\.mjs)$/.test(path) ||
  /^(?:scripts\/acceptance\.cjs|scripts\/ci-feedback\.cjs|\.github\/workflows\/(?:ci|ci-feedback|playground-smoke)\.yml|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|\.npmrc)$/.test(path);

function recordingSelection(paths) {
  if (paths.some(path => isBoundary(path) && !isSpec(path))) return { all: true, files: [] };
  return { all: false, files: [...new Set(paths.filter(isSpec))].sort() };
}

// Report file changes even if GitHub omits or truncates a patch. Literal
// declaration changes are a convenience, never proof assertions are unchanged.
function titleChanges(patch = '') {
  const added = [], removed = [];
  for (const line of patch.split('\n')) {
    const match = line.match(/^([+-])\s*test(?:\.(?:only|skip|fixme|fail))?\(\s*(['"])(.*?)\2\s*[,)]/);
    if (match) (match[1] === '+' ? added : removed).push(match[3]);
  }
  return { added, removed };
}
function acceptanceChanges(files) {
  return files.filter(file => isBoundary(file.filename) || (file.previous_filename && isBoundary(file.previous_filename)))
    .map(file => ({
      path: file.filename,
      previousPath: file.previous_filename || null,
      status: file.status,
      kind: isSpec(file.filename) || isSpec(file.previous_filename || '') ? 'journey' : 'verification input',
      titles: titleChanges(file.patch),
    }));
}

function verifyResults(report) {
  const stats = report.stats;
  if (!stats || !Number.isInteger(stats.expected) || stats.expected < 1 || stats.unexpected !== 0 || stats.flaky !== 0 || stats.skipped !== 0) {
    throw new Error('Acceptance requires at least one passing test and no skipped, failed or flaky tests.');
  }
  const specs = suite => [...(suite.specs || []), ...(suite.suites || []).flatMap(specs)];
  const tests = (report.suites || []).flatMap(specs).flatMap(spec => spec.tests || []);
  if (tests.length !== stats.expected || tests.some(test => test.expectedStatus !== 'passed' || test.status !== 'expected')) {
    throw new Error('Acceptance results must contain only normally passing tests.');
  }
  return stats.expected;
}

if (require.main === module && process.argv[2] === 'verify') {
  const count = verifyResults(JSON.parse(readFileSync(process.argv[3], 'utf8')));
  console.log(count + ' acceptance tests passed; no skipped or flaky tests.');
} else if (require.main === module) {
  const paths = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', 'HEAD^1', 'HEAD'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  if (process.argv[2] === 'record') {
    process.stdout.write(JSON.stringify(recordingSelection(paths)));
  } else if (process.argv[2] === 'needed') {
    process.stdout.write(paths.some(path => isBoundary(path) || /^(?:src\/|inc\/|plugin\.php$|index\.php$|composer\.json$|composer\.lock$)/.test(path)) ? 'true' : 'false');
  } else {
    throw new Error('Expected record or needed');
  }
}
module.exports = { isSpec, isBoundary, recordingSelection, titleChanges, acceptanceChanges, verifyResults };
