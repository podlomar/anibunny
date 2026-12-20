import type { CheckedNode, SceneNode } from './kinds.ts';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

type Resolve<N> = N extends CheckedNode
  ? Omit<N, 'children'> & { readonly box: Box; readonly children: readonly ResolvedNode[] }
  : never;

export type ResolvedNode = Resolve<CheckedNode>;

export type ResolvedScene = Resolve<SceneNode>;

const insetBox = (box: Box, inset: number): Box => ({
  x: box.x + inset,
  y: box.y + inset,
  width: Math.max(0, box.width - 2 * inset),
  height: Math.max(0, box.height - 2 * inset),
});

const arrangeChildren = (node: CheckedNode, box: Box): readonly ResolvedNode[] => {
  switch (node.kind) {
    case 'scene': {
      const childBox = insetBox(box, node.attributes.inset);
      return node.children.map((child) => arrange(child, childBox));
    }
    case 'label':
      return [];
  }
};

const arrange = (node: CheckedNode, box: Box): ResolvedNode =>
  ({ ...node, box, children: arrangeChildren(node, box) });

export const layOut = (scene: SceneNode): ResolvedScene => {
  const { width, height } = scene.attributes.size;
  const box = { x: 0, y: 0, width, height };
  return { ...scene, box, children: arrangeChildren(scene, box) };
};
