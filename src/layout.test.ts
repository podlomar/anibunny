import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { check } from './check.ts';
import { layOut } from './layout.ts';
import { parse } from './parser.ts';

const boxes = (sceneAttributes: string): readonly object[] => {
  const text = `scene(${sceneAttributes}) { label(text: "anibunny", color: white) }`;
  const scene = layOut(parse(text).andThen(check)._unsafeUnwrap());
  return [scene.box, ...scene.children.map(({ box }) => box)];
};

describe('layOut', () => {
  it('gives the scene its size and the child the scene moved in by inset', () => {
    assert.deepEqual(boxes('size: 720p, background: black, inset: 80'), [
      { x: 0, y: 0, width: 1280, height: 720 },
      { x: 80, y: 80, width: 1120, height: 560 },
    ]);
  });

  it('gives the child the whole scene without an inset', () => {
    assert.deepEqual(boxes('size: 640x360, background: black, inset: 0'), [
      { x: 0, y: 0, width: 640, height: 360 },
      { x: 0, y: 0, width: 640, height: 360 },
    ]);
  });

  it('shrinks the child box to nothing when the inset is too large', () => {
    assert.deepEqual(boxes('size: 640x360, background: black, inset: 200'), [
      { x: 0, y: 0, width: 640, height: 360 },
      { x: 200, y: 200, width: 240, height: 0 },
    ]);
  });
});
