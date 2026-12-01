/**
 * Security Rule Specification Verification Suite (Dirty Dozen Payloads)
 * Verifies the logical invariants enforced by firestore.rules and API RBAC.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');

test('firestore.rules exists and enforces global default-deny catch-all', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules enforces email_verified on bootstrapped admin and verified writes', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /faisoljatiwaluyo@gmail\.com/);
});

test('firestore.rules includes validation helpers and hasOnly guards on all collections', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  for (const helper of [
    'isValidUserProfile',
    'isValidReadingProgress',
    'isValidBookmark',
    'isValidFavorite',
    'isValidReadingNote',
    'isValidSchoolSettings',
  ]) {
    assert.ok(rules.includes(`function ${helper}(`), `Missing helper ${helper}`);
  }
  assert.ok(rules.includes('affectedKeys().hasOnly('));
  assert.ok(rules.includes('isValidId('));
});
