const { execFileSync } = require('node:child_process');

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

if (require.main === module) {
  const paths = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', 'HEAD^1', 'HEAD'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  if (process.argv[2] === 'record') {
    process.stdout.write(JSON.stringify(recordingSelection(paths)));
  } else if (process.argv[2] === 'needed') {
    process.stdout.write(paths.some(path => isBoundary(path) || /^(?:src\/|inc\/|plugin\.php$|index\.php$|composer\.json$|composer\.lock$)/.test(path)) ? 'true' : 'false');
  } else {
    throw new Error('Expected record or needed');
  }
}
module.exports = { isSpec, isBoundary, recordingSelection, titleChanges, acceptanceChanges };
