import test from 'node:test';
import assert from 'node:assert/strict';
import { moveBy, fitZoom } from '../site/core.mjs';

test('reorder: moveBy moves an item one step and reports success', () => {
  const list = ['a', 'b', 'c'];
  assert.equal(moveBy(list, 1, -1), true);
  assert.deepEqual(list, ['b', 'a', 'c']);
  assert.equal(moveBy(list, 1, 1), true);
  assert.deepEqual(list, ['b', 'c', 'a']);
});

test('reorder: moveBy ignores out-of-range moves and leaves the list untouched', () => {
  const first = ['a', 'b', 'c'];
  assert.equal(moveBy(first, 0, -1), false);
  assert.deepEqual(first, ['a', 'b', 'c']);
  assert.equal(moveBy(first, 2, 1), false);
  assert.deepEqual(first, ['a', 'b', 'c']);
  const bad = ['a'];
  assert.equal(moveBy(bad, 5, 1), false);
  assert.equal(moveBy(bad, 0, 0), false);
  assert.deepEqual(bad, ['a']);
});

test('preview-fit: fitZoom keeps the zoom when the spread fits and shrinks it otherwise', () => {
  assert.equal(fitZoom(1, 400, 600), 1);
  assert.equal(fitZoom(0.5, 400, 200), 0.5);
  assert.equal(fitZoom(1, 800, 400), 0.5);
  assert.equal(fitZoom(0.75, 800, 300), 0.375);
});

test('preview-fit: fitZoom tolerates degenerate inputs', () => {
  assert.equal(fitZoom(1, 0, 400), 1);
  assert.equal(fitZoom(1, 800, 0), 1);
});
