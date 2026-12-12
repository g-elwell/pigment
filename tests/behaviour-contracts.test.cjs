const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('behaviour traceability rejects unknown, missing and mis-scoped test references', async () => {
  const { generateBehaviours } = await import('../scripts/behaviours.mjs');
  const root = mkdtempSync(join(tmpdir(), 'pigment-contracts-'));
  try {
    for (const dir of ['tests', 'design', 'playground']) mkdirSync(join(root, dir));
    const path = join(root, 'tests/example.test.cjs');
    const feature = { id: 'design.example', name: 'Example', tests: ['tests/example.test.cjs'], behaviours: [
      { id: 'TEST-001', description: 'Example behaviour.', evidence: 'linked' },
      { id: 'TEST-002', description: 'Native integration gap.', evidence: 'gap' },
    ] };
    const map = { features: [feature] };
    writeFileSync(path, "test( '[TEST-001] validates example', () => {} );\n");
    assert.match(generateBehaviours(map, root), /1 of 2 contracts have direct automated evidence/);
    writeFileSync(path, "test( '[TEST-999] unknown', () => {} );\n");
    assert.throws(() => generateBehaviours(map, root), /Unknown behaviour/);
    writeFileSync(path, '');
    assert.throws(() => generateBehaviours(map, root), /evidence status does not match/);
    writeFileSync(path, "test( '[TEST-001] validates example', () => {} );\n");
    feature.tests = [];
    assert.throws(() => generateBehaviours(map, root), /feature test paths/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
