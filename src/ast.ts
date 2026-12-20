import type { Span } from './diagnostic.ts';

export interface Identifier {
  readonly name: string;
  readonly span: Span;
}

export type ValueAst =
  | { readonly kind: 'number'; readonly value: number; readonly span: Span }
  | { readonly kind: 'string'; readonly value: string; readonly span: Span }
  | { readonly kind: 'size'; readonly width: number; readonly height: number; readonly span: Span }
  | { readonly kind: 'preset'; readonly name: string; readonly span: Span }
  | { readonly kind: 'identifier'; readonly name: string; readonly span: Span };

export interface PairAst {
  readonly key: Identifier;
  readonly value: ValueAst;
}

export interface NodeAst {
  readonly kind: Identifier;
  readonly attributes: readonly PairAst[];
  readonly children: readonly NodeAst[] | null;
  readonly span: Span;
}
