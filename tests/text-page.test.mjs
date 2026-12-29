import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapLines } from '../site/core.mjs';

const ctx = { measureText: s => ({ width: String(s).length * 10 }) };

test('wrapLines: text without newlines wraps by words at the given width', () => {
  assert.deepEqual(wrapLines(ctx, 'aa bb cc dd ee', 50), ['aa bb', 'cc dd', 'ee']);
  assert.deepEqual(wrapLines(ctx, 'abcdefghij', 50), ['abcdefghij'], 'long words are not split');
});

test('wrapLines: newlines split paragraphs and empty paragraphs stay as empty lines', () => {
  assert.deepEqual(wrapLines(ctx, 'a\nb', 50), ['a', 'b']);
  assert.deepEqual(wrapLines(ctx, 'a\n\nb', 50), ['a', '', 'b']);
});

test('wrapLines: newline paragraphs wrap by words too', () => {
  assert.deepEqual(wrapLines(ctx, 'aa bb cc\ndd', 50), ['aa bb', 'cc', 'dd']);
  assert.deepEqual(wrapLines(ctx, 'aa bb cc\nxx yy zz', 50), ['aa bb', 'cc', 'xx yy', 'zz']);
});

test('wrapLines: empty text and lone newline do not break', () => {
  assert.deepEqual(wrapLines(ctx, '', 50), []);
  assert.deepEqual(wrapLines(ctx, '\n', 50), ['', '']);
});
