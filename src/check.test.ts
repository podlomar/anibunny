import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { check } from './check.ts';
import { parse } from './parser.ts';

const SCENE = 'scene(size: 720p, background: black, inset: 80)';
const LABEL = 'label(text: "anibunny", color: white)';

const checkText = (text: string) => parse(text).andThen(check);

const errors = (text: string): readonly string[] =>
  checkText(text)
    ._unsafeUnwrapErr()
    .map(({ message }) => message);

describe('check', () => {
  it('accepts the minimal scene and reads its attributes', () => {
    const scene = checkText(`${SCENE} { ${LABEL} }`)._unsafeUnwrap();
    assert.equal(scene.kind, 'scene');
    assert.deepEqual(scene.attributes, {
      size: { width: 1280, height: 720 },
      background: { css: 'black' },
      inset: 80,
    });
    assert.deepEqual(
      scene.children.map(({ kind, attributes }) => ({ kind, attributes })),
      [{ kind: 'label', attributes: { text: 'anibunny', color: { css: 'white' } } }],
    );
  });

  it('reports an unknown kind', () => {
    assert.deepEqual(errors(`${SCENE} { lable(text: "anibunny") }`), [
      "unknown kind 'lable', expected one of scene, label",
    ]);
  });

  it('reports undeclared, repeated and missing attributes', () => {
    assert.deepEqual(errors(`${SCENE} { label(text: "a", font: "Inter", text: "b") }`), [
      "label has no attribute 'font'",
      "'text' is given twice",
      "label is missing 'color'",
    ]);
  });

  it('reports values of the wrong type', () => {
    assert.deepEqual(errors(`scene(size: "big", background: 80, inset: black) { ${LABEL} }`), [
      'expected a size, found a string',
      'expected a color, found a number',
      "expected a number, found 'black'",
    ]);
  });

  it('reports braces after a leaf, even empty ones', () => {
    assert.deepEqual(errors(`${SCENE} { ${LABEL} {} }`), ['a label takes no children']);
  });

  it('reports a root that is not a scene', () => {
    assert.deepEqual(errors(LABEL), ["the root must be a scene, found 'label'"]);
  });

  it('reports a scene below the root', () => {
    assert.deepEqual(errors(`${SCENE} { ${SCENE} { ${LABEL} } }`), ['a scene can only be the root']);
  });

  it('reports a scene without exactly one child', () => {
    assert.deepEqual(errors(SCENE), ['a scene holds exactly one node, found 0']);
    assert.deepEqual(errors(`${SCENE} { ${LABEL} ${LABEL} }`), ['a scene holds exactly one node, found 2']);
  });

  it('reports every mistake at once, where it is', () => {
    const text = 'scene(size: 100p, background: blurple, inset: 80) {\n  label(text: 42)\n}\n';
    const spans = checkText(text)
      ._unsafeUnwrapErr()
      .map(({ message, span }) => `${text.slice(span.start, span.end)}: ${message}`);
    assert.deepEqual(spans, [
      "100p: unknown size preset '100p', expected one of 480p, 720p, 1080p, 1440p, 2160p",
      "blurple: unknown color 'blurple'",
      '42: expected a string, found a number',
      "label: label is missing 'color'",
    ]);
  });
});
