import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parse } from './parser.ts';

const withoutSpans = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (key: string, field: unknown) => (key === 'span' ? undefined : field)));

const tree = (text: string): unknown => withoutSpans(parse(text)._unsafeUnwrap());

const errors = (text: string): readonly string[] =>
  parse(text)
    ._unsafeUnwrapErr()
    .map(({ message, span }) => `${span.start}-${span.end} ${message}`);

describe('parse', () => {
  it('parses the minimal scene', () => {
    const text = 'scene(size: 720p, background: black, inset: 80) {\n  label(text: "anibunny", color: white)\n}\n';
    assert.deepEqual(tree(text), {
      kind: { name: 'scene' },
      attributes: [
        { key: { name: 'size' }, value: { kind: 'preset', name: '720p' } },
        { key: { name: 'background' }, value: { kind: 'identifier', name: 'black' } },
        { key: { name: 'inset' }, value: { kind: 'number', value: 80 } },
      ],
      children: [
        {
          kind: { name: 'label' },
          attributes: [
            { key: { name: 'text' }, value: { kind: 'string', value: 'anibunny' } },
            { key: { name: 'color' }, value: { kind: 'identifier', name: 'white' } },
          ],
          children: null,
        },
      ],
    });
  });

  it('spans a node from its kind to its last token', () => {
    const root = parse('scene() { label() }\n')._unsafeUnwrap();
    assert.deepEqual(root.span, { start: 0, end: 19 });
    assert.deepEqual(root.children?.[0]?.span, { start: 10, end: 17 });
  });

  it('tells empty braces from no braces', () => {
    assert.deepEqual(tree('free() {}'), { kind: { name: 'free' }, attributes: [], children: [] });
    assert.deepEqual(tree('free()'), { kind: { name: 'free' }, attributes: [], children: null });
  });

  it('accepts a trailing comma', () => {
    assert.deepEqual(tree('label(size: 1920x1080,)'), {
      kind: { name: 'label' },
      attributes: [{ key: { name: 'size' }, value: { kind: 'size', width: 1920, height: 1080 } }],
      children: null,
    });
  });

  it('reports a missing closing parenthesis', () => {
    assert.deepEqual(errors('scene(size: 720p {'), ["17-18 expected ',' or ')', found '{'"]);
  });

  it('reports a missing value', () => {
    assert.deepEqual(errors('scene(size: )'), ["12-13 expected a value, found ')'"]);
  });

  it('reports a missing closing brace', () => {
    assert.deepEqual(errors('scene() { label()'), ["17-17 expected '}', found end of file"]);
  });

  it('reports anything after the root node', () => {
    assert.deepEqual(errors('scene() scene()'), ["8-13 expected end of file, found 'scene'"]);
  });

  it('reports lexical errors before parsing', () => {
    assert.deepEqual(errors('scene(@, #)'), ["6-7 unexpected character '@'", "9-10 unexpected character '#'"]);
  });
});
