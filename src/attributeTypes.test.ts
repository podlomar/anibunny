import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ValueAst } from './ast.ts';
import { readColor, readNumber, readSize, readString } from './attributeTypes.ts';

const span = { start: 0, end: 1 };
const number: ValueAst = { kind: 'number', value: 80, span };
const string: ValueAst = { kind: 'string', value: 'anibunny', span };
const identifier = (name: string): ValueAst => ({ kind: 'identifier', name, span });
const preset = (name: string): ValueAst => ({ kind: 'preset', name, span });

describe('readNumber', () => {
  it('reads a number', () => {
    assert.equal(readNumber(number)._unsafeUnwrap(), 80);
  });

  it('rejects anything else', () => {
    assert.equal(readNumber(preset('720p'))._unsafeUnwrapErr().message, 'expected a number, found a size');
  });
});

describe('readString', () => {
  it('reads a string', () => {
    assert.equal(readString(string)._unsafeUnwrap(), 'anibunny');
  });

  it('rejects anything else', () => {
    assert.equal(readString(identifier('black'))._unsafeUnwrapErr().message, "expected a string, found 'black'");
  });
});

describe('readSize', () => {
  it('reads a size', () => {
    const value: ValueAst = { kind: 'size', width: 1920, height: 1080, span };
    assert.deepEqual(readSize(value)._unsafeUnwrap(), { width: 1920, height: 1080 });
  });

  it('resolves a preset', () => {
    assert.deepEqual(readSize(preset('720p'))._unsafeUnwrap(), { width: 1280, height: 720 });
    assert.deepEqual(readSize(preset('2160p'))._unsafeUnwrap(), { width: 3840, height: 2160 });
  });

  it('rejects an unknown preset', () => {
    assert.equal(
      readSize(preset('100p'))._unsafeUnwrapErr().message,
      "unknown size preset '100p', expected one of 480p, 720p, 1080p, 1440p, 2160p",
    );
  });

  it('rejects anything else', () => {
    assert.equal(readSize(number)._unsafeUnwrapErr().message, 'expected a size, found a number');
  });
});

describe('readColor', () => {
  it('reads a CSS color name in any case', () => {
    assert.deepEqual(readColor(identifier('white'))._unsafeUnwrap(), { css: 'white' });
    assert.deepEqual(readColor(identifier('darkSlateGray'))._unsafeUnwrap(), { css: 'darkslategray' });
  });

  it('rejects an unknown color', () => {
    assert.equal(readColor(identifier('blurple'))._unsafeUnwrapErr().message, "unknown color 'blurple'");
  });

  it('rejects anything else', () => {
    assert.equal(readColor(string)._unsafeUnwrapErr().message, 'expected a color, found a string');
  });
});
