import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { generateBehaviours } from './behaviours.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const map = JSON.parse(read('docs/features.json'));
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};
assert(map.version === 1 && Array.isArray(map.features) && Array.isArray(map.groups), 'Unsupported feature map');
const ids = new Map();
const abilities = new Set();
for (const feature of map.features) {
  assert(/^[a-z][a-z-]*\.[a-z][a-z-]*$/.test(feature.id) && !ids.has(feature.id), 'Invalid or duplicate feature: ' + feature.id);
  ids.set(feature.id, feature);
  for (const key of ['name', 'description', 'summary', 'contract']) {
    assert(typeof feature[key] === 'string' && feature[key].trim() && !/[\r\n]/.test(feature[key]), feature.id + ': invalid ' + key);
  }
  assert(['preview', 'stable', 'internal', 'planned'].includes(feature.status), feature.id + ': invalid status');
  for (const key of ['source', 'tests']) {
    assert(Array.isArray(feature[key]) && (feature.status === 'planned' || feature[key].length), feature.id + ': missing ' + key);
    for (const path of feature[key]) {
      assert(typeof path === 'string' && !isAbsolute(path) && !relative(root, resolve(root, path)).startsWith('..') && existsSync(resolve(root, path)), feature.id + ': missing or invalid path ' + path);
    }
  }
  assert(Array.isArray(feature.abilities), feature.id + ': missing abilities array');
  for (const name of feature.abilities) {
    assert(/^pigment\/[a-z-]+$/.test(name) && !abilities.has(name), 'Invalid or duplicate ability: ' + name);
    abilities.add(name);
  }
}
const registered = [
  ...read('inc/abilities.php').matchAll(/wp_register_ability\s*\(\s*'([^']+)'/g),
  ...read('src/editor-abilities.js').matchAll(/name:\s*'(pigment\/[^']+)'/g),
].map((match) => match[1]).sort();
assert(registered.length > 0 && JSON.stringify(registered) === JSON.stringify([...abilities].sort()), 'Feature map ability inventory differs from source registration declarations');
const seen = new Set();
const sections = [];
const media = map.readmeMedia;
assert(media && typeof media.published === 'boolean' && media.baseUrl === 'https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/', 'Invalid README media configuration');
for (const group of map.groups) {
  assert(typeof group.name === 'string' && group.name.trim() && !/[\r\n]/.test(group.name) && Array.isArray(group.features), 'Invalid feature group');
  const bullets = [];
  for (const id of group.features) {
    assert(ids.has(id) && !seen.has(id), 'Unknown or duplicate grouped feature: ' + id);
    seen.add(id);
    const feature = ids.get(id);
    if (['preview', 'stable'].includes(feature.status)) bullets.push('- **' + feature.name + '** — ' + feature.summary);
  }
  if (group.image) {
    assert(/^[a-z][a-z-]+\.png$/.test(group.image.file) && typeof group.image.alt === 'string' && !/[\[\]\r\n]/.test(group.image.alt), 'Invalid group image: ' + group.name);
  }
  if (bullets.length) {
    const image = media.published && group.image ? '\n\n![' + group.image.alt + '](' + media.baseUrl + group.image.file + ')' : '';
    sections.push('### ' + group.name + '\n\n' + bullets.join('\n') + image);
  }
}
assert(seen.size === ids.size, 'Every feature must belong to exactly one group');
const pkg = JSON.parse(read('package.json'));
const header = read('plugin.php');
const field = (name) => {
  const match = header.match(new RegExp('^\\s*\\* ' + name + ': (.+)$', 'm'));
  assert(match, 'Missing plugin metadata: ' + name);
  return match[1].trim();
};
assert(field('Version') === pkg.version, 'Plugin and package version mismatch');
const badge = (label, value) => '![' + label + '](https://img.shields.io/badge/' + encodeURIComponent(label) + '-' + encodeURIComponent(value.replaceAll('-', '--')) + '-blue)';
const metadata = [badge('version', pkg.version).replace('![version]', '![Version]'), badge('WordPress', field('Requires at least') + '+').replace('![WordPress]', '![WordPress requirement]'), badge('PHP', field('Requires PHP') + '+').replace('![PHP]', '![PHP requirement]')].join('\n');
const original = read('README.md');
function replaceSection(content, name, body) {
  const start = '<!-- BEGIN GENERATED ' + name + ' -->';
  const end = '<!-- END GENERATED ' + name + ' -->';
  assert(content.split(start).length === 2 && content.split(end).length === 2 && content.indexOf(start) < content.indexOf(end), 'Invalid generated markers: ' + name);
  return content.slice(0, content.indexOf(start) + start.length) + '\n' + body + '\n' + content.slice(content.indexOf(end));
}
const demo = media.published
  ? '[![Pigment product walkthrough](' + media.baseUrl + 'walkthrough.gif)](' + media.baseUrl + 'walkthrough.mp4)\n\n[Watch the full video](' + media.baseUrl + 'walkthrough.mp4)'
  : '[Explore the live demo](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip)';
const generated = replaceSection(replaceSection(replaceSection(original, 'FEATURES', sections.join('\n\n')), 'METADATA', metadata), 'DEMO', demo);
const behaviours = generateBehaviours(map, root);
if (process.argv.includes('--check')) {
  assert(read('docs/BEHAVIOURS.md') === behaviours, 'Behavioural contracts are stale; run pnpm run docs:generate');
  assert(original === generated, 'README is stale; run pnpm run docs:generate');
  // Check public media only in CI so offline development remains possible.
  if (media.published && process.env.CI === 'true') {
    execFileSync('git', ['fetch', '--no-tags', '--depth=1', 'origin', 'refs/heads/playground-build'], { cwd: root, stdio: 'inherit' });
    const published = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'FETCH_HEAD', 'readme'], { cwd: root, encoding: 'utf8' }).trim().split('\n'));
    const required = ['BUILD.txt', 'walkthrough.gif', 'walkthrough.mp4', ...map.groups.flatMap((group) => group.image ? [group.image.file] : [])];
    for (const file of required) assert(published.has('readme/' + file), 'Missing published README media: ' + file);
  }
  console.log('Feature map and README are current (' + ids.size + ' features, ' + abilities.size + ' declared abilities).');
} else {
  writeFileSync(resolve(root, 'README.md'), generated);
  writeFileSync(resolve(root, 'docs/BEHAVIOURS.md'), behaviours);
}
