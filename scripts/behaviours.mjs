import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const idPattern = /^[A-Z][A-Z0-9]+-\d{3}$/;

export function generateBehaviours(map, root) {
  const contracts = new Map();
  for (const feature of map.features) {
    if (!Array.isArray(feature.behaviours) || !feature.behaviours.length) throw Error(feature.id + ': missing behaviours');
    for (const behaviour of feature.behaviours) {
      if (!idPattern.test(behaviour.id) || contracts.has(behaviour.id)) throw Error('Invalid or duplicate behaviour: ' + behaviour.id);
      if (typeof behaviour.description !== 'string' || !behaviour.description.trim() || /[\r\n]/.test(behaviour.description)) throw Error('Invalid description: ' + behaviour.id);
      if (!['linked', 'gap'].includes(behaviour.evidence)) throw Error('Invalid evidence status: ' + behaviour.id);
      contracts.set(behaviour.id, { ...behaviour, feature, tests: [] });
    }
  }

  const suites = [
    ['tests', /\.(?:test\.cjs|php)$/, 'unit or PHP smoke'],
    ['design', /\.spec\.mjs$/, 'Storybook fixture'],
    ['playground', /\.spec\.mjs$/, 'WordPress integration'],
  ];
  for (const [directory, extension, scope] of suites) {
    for (const file of readdirSync(resolve(root, directory)).sort()) {
      if (!extension.test(file)) continue;
      const path = directory + '/' + file;
      const source = readFileSync(resolve(root, path), 'utf8');
      // Behaviour IDs belong in literal test names or PHP smoke assertion messages.
      const pattern = file.endsWith('.php')
        ? /['"]\[([A-Z][A-Z0-9]+-\d{3})\] ([^'"\r\n]+)['"]/g
        : /^\s*test\(\s*['"]\[([A-Z][A-Z0-9]+-\d{3})\] ([^'"\r\n]+)['"]/gm;
      for (const match of source.matchAll(pattern)) {
        const contract = contracts.get(match[1]);
        if (!contract) throw Error('Unknown behaviour ' + match[1] + ' in ' + path);
        if (!contract.feature.tests.includes(path)) throw Error(contract.id + ': add ' + path + ' to the feature test paths');
        contract.tests.push({ path, title: match[2], scope });
      }
    }
  }
  const rows = [...contracts.values()];
  for (const contract of rows) {
    if ((contract.evidence === 'linked') !== (contract.tests.length > 0)) throw Error(contract.id + ': evidence status does not match tagged tests');
  }
  const linked = rows.filter(c => c.tests.length).length;
  const output = [
    '# Behavioural contracts',
    '',
    'Generated from [the feature map](features.json) and tagged test declarations. Edit the source, not this file.',
    '',
    linked + ' of ' + rows.length + ' contracts have direct automated evidence; ' + (rows.length - linked) + ' have explicitly recorded gaps.',
    '',
    'Linked means a test declaration exists, not that CI passed or that runtime coverage is exhaustive. Unit tests, PHP smoke tests, Storybook fixtures and native WordPress integration provide different levels of evidence.',
  ];
  for (const feature of map.features) {
    output.push('', '## ' + feature.name, '', 'Feature: \x60' + feature.id + '\x60');
    for (const item of feature.behaviours) {
      const contract = contracts.get(item.id);
      output.push('', '### ' + contract.id, '', contract.description, '');
      if (!contract.tests.length) output.push('**Gap:** no directly linked automated test.');
      else for (const test of contract.tests) output.push('- [' + test.path + '](../' + test.path + ') — ' + test.title + ' (' + test.scope + ')');
    }
  }
  return output.join('\n') + '\n';
}
