import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDiagnostic, locate } from './diagnostic.ts';

describe('locate', () => {
  it('counts lines and columns from one', () => {
    assert.deepEqual(locate('ab\ncd', 0), { line: 1, column: 1 });
    assert.deepEqual(locate('ab\ncd', 4), { line: 2, column: 2 });
  });

  it('counts columns in code points', () => {
    assert.deepEqual(locate('a😀b', 3), { line: 1, column: 3 });
  });
});

describe('formatDiagnostic', () => {
  it('points at the span within its line', () => {
    const text = 'scene(\n  label(text: "hi\n)';
    const diagnostic = { message: 'unterminated string', span: { start: 21, end: 24 } };
    assert.equal(
      formatDiagnostic('hello.anb', text, diagnostic),
      'hello.anb:2:15: unterminated string\n    label(text: "hi\n                ^^^',
    );
  });

  it('marks an empty span with one caret', () => {
    const diagnostic = { message: 'unexpected end of file', span: { start: 2, end: 2 } };
    assert.equal(
      formatDiagnostic('hello.anb', 'ab', diagnostic),
      'hello.anb:1:3: unexpected end of file\n  ab\n    ^',
    );
  });
});
