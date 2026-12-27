import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyCommit, nextRelease } from '../scripts/release-tag.mjs';

test('classifyCommit maps conventional commits to semver bumps', () => {
  assert.equal(classifyCommit('feat: add a thing'), 'minor');
  assert.equal(classifyCommit('feat(scope): add a thing'), 'minor');
  assert.equal(classifyCommit('fix: correct a thing'), 'patch');
  assert.equal(classifyCommit('perf: faster thing'), 'patch');
  assert.equal(classifyCommit('hotfix: urgent production fix'), 'patch');
  assert.equal(classifyCommit('hotfix(price): urgent production fix'), 'patch');
  assert.equal(classifyCommit('docs: write a thing'), null);
  assert.equal(classifyCommit('chore: tidy a thing'), null);
  assert.equal(classifyCommit('refactor(page): move a thing'), null);
  assert.equal(classifyCommit('Merge branch develop into main'), null);
  assert.equal(classifyCommit('feat!: breaking thing'), 'major');
  assert.equal(classifyCommit('fix: thing', 'body\n\nBREAKING CHANGE: the api'), 'major');
});

test('nextRelease bumps the highest relevant change since the last tag', () => {
  const commits = subjects => subjects.map(s => ({ subject: s, body: '' }));
  assert.deepEqual(nextRelease('v0.1.0', commits(['docs: notes'])), null);
  assert.deepEqual(nextRelease('v0.1.0', commits(['fix: bug'])), { bump: 'patch', version: '0.1.1' });
  assert.deepEqual(nextRelease('v0.1.0', commits(['hotfix: urgent'])), { bump: 'patch', version: '0.1.1' });
  assert.deepEqual(nextRelease('v1.2.3', commits(['hotfix: urgent'])), { bump: 'patch', version: '1.2.4' });
  assert.deepEqual(nextRelease('v0.1.0', commits(['docs: notes', 'fix: bug', 'feat: new'])), { bump: 'minor', version: '0.2.0' });
  assert.deepEqual(nextRelease('v0.1.0', commits(['feat: new', 'feat!: break'])), { bump: 'major', version: '1.0.0' });
});

test('the first release starts below 1.0.0 unless it is breaking', () => {
  const commits = subjects => subjects.map(s => ({ subject: s, body: '' }));
  assert.deepEqual(nextRelease(null, commits(['feat: initial app'])), { bump: 'minor', version: '0.1.0' });
  assert.deepEqual(nextRelease(null, commits(['fix: initial tweak'])), { bump: 'patch', version: '0.0.1' });
  assert.deepEqual(nextRelease(null, commits(['docs: only notes'])), null);
});
