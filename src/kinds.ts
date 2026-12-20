import type { Result } from 'neverthrow';
import { readColor, readNumber, readSize, readString, type AttributeReader } from './attributeTypes.ts';
import type { Diagnostic, Span } from './diagnostic.ts';

interface KindDefinition {
  readonly attributes: Readonly<Record<string, AttributeReader<unknown>>>;
  readonly children: 'none' | 'one';
}

export const KINDS = {
  scene: {
    attributes: { size: readSize, background: readColor, inset: readNumber },
    children: 'one',
  },
  label: {
    attributes: { text: readString, color: readColor },
    children: 'none',
  },
} as const satisfies Readonly<Record<string, KindDefinition>>;

export type KindName = keyof typeof KINDS;

type ReadValue<R> = R extends (...args: never[]) => Result<infer T, Diagnostic> ? T : never;

type Attributes<K extends KindName> = {
  readonly [A in keyof (typeof KINDS)[K]['attributes']]: ReadValue<(typeof KINDS)[K]['attributes'][A]>;
};

export type CheckedNode = {
  [K in KindName]: {
    readonly kind: K;
    readonly attributes: Attributes<K>;
    readonly children: readonly CheckedNode[];
    readonly span: Span;
  };
}[KindName];

export type SceneNode = Extract<CheckedNode, { readonly kind: 'scene' }>;

export const isKindName = (name: string): name is KindName => Object.hasOwn(KINDS, name);
