import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { tokenize } from './lexer.ts';

const lex = (text: string): readonly object[] =>
  tokenize(text)
    ._unsafeUnwrap()
    .map(({ span, ...token }) => token);

const errors = (text: string): readonly string[] =>
  tokenize(text)
    ._unsafeUnwrapErr()
    .map(({ message, span }) => `${span.start}-${span.end} ${message}`);

describe('tokenize', () => {
  it('lexes the minimal scene', () => {
    const text = 'scene(size: 720p, background: black, inset: 80) {\n  label(text: "anibunny", color: white)\n}\n';
    assert.deepEqual(lex(text), [
      { kind: 'identifier', name: 'scene' },
      { kind: 'punctuation', symbol: '(' },
      { kind: 'identifier', name: 'size' },
      { kind: 'punctuation', symbol: ':' },
      { kind: 'size', width: 1280, height: 720 },
      { kind: 'punctuation', symbol: ',' },
      { kind: 'identifier', name: 'background' },
      { kind: 'punctuation', symbol: ':' },
      { kind: 'identifier', name: 'black' },
      { kind: 'punctuation', symbol: ',' },
      { kind: 'identifier', name: 'inset' },
      { kind: 'punctuation', symbol: ':' },
      { kind: 'number', value: 80 },
      { kind: 'punctuation', symbol: ')' },
      { kind: 'punctuation', symbol: '{' },
      { kind: 'identifier', name: 'label' },
      { kind: 'punctuation', symbol: '(' },
      { kind: 'identifier', name: 'text' },
      { kind: 'punctuation', symbol: ':' },
      { kind: 'string', value: 'anibunny' },
      { kind: 'punctuation', symbol: ',' },
      { kind: 'identifier', name: 'color' },
      { kind: 'punctuation', symbol: ':' },
      { kind: 'identifier', name: 'white' },
      { kind: 'punctuation', symbol: ')' },
      { kind: 'punctuation', symbol: '}' },
      { kind: 'end' },
    ]);
  });

  it('records spans', () => {
    const spans = tokenize(' size: 720p')._unsafeUnwrap().map(({ span }) => span);
    assert.deepEqual(spans, [
      { start: 1, end: 5 },
      { start: 5, end: 6 },
      { start: 7, end: 11 },
      { start: 11, end: 11 },
    ]);
  });

  it('lexes camelCase identifiers', () => {
    assert.deepEqual(lex('topLeft row_2 _x'), [
      { kind: 'identifier', name: 'topLeft' },
      { kind: 'identifier', name: 'row_2' },
      { kind: 'identifier', name: '_x' },
      { kind: 'end' },
    ]);
  });

  it('lexes numbers and sizes', () => {
    assert.deepEqual(lex('10 0.5 1920x1080 2160p'), [
      { kind: 'number', value: 10 },
      { kind: 'number', value: 0.5 },
      { kind: 'size', width: 1920, height: 1080 },
      { kind: 'size', width: 3840, height: 2160 },
      { kind: 'end' },
    ]);
  });

  it('decodes escapes in strings', () => {
    assert.deepEqual(lex(String.raw`"a\"b\\c\nd\'"`), [
      { kind: 'string', value: 'a"b\\c\nd\'' },
      { kind: 'end' },
    ]);
  });

  it('skips comments', () => {
    assert.deepEqual(lex('// a comment\nscene // another'), [
      { kind: 'identifier', name: 'scene' },
      { kind: 'end' },
    ]);
  });

  it('reports an unknown preset', () => {
    assert.deepEqual(errors('100p'), [
      "0-4 unknown size preset '100p', expected one of 480p, 720p, 1080p, 1440p, 2160p",
    ]);
  });

  it('reports a number followed by letters', () => {
    assert.deepEqual(errors('3a 1920x 720px'), [
      "0-2 invalid number '3a'",
      "3-8 invalid number '1920x'",
      "9-14 invalid number '720px'",
    ]);
  });

  it('reports an unterminated string at the end of its line', () => {
    assert.deepEqual(errors('"abc\nscene'), ['0-4 unterminated string']);
  });

  it('reports an unknown escape', () => {
    assert.deepEqual(errors(String.raw`"a\qb"`), [String.raw`2-4 unknown escape '\q'`]);
  });

  it('reports every unexpected character', () => {
    assert.deepEqual(errors('scene @ 😀'), ["6-7 unexpected character '@'", "8-10 unexpected character '😀'"]);
  });
});
