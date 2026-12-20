import { err, ok, type Result } from 'neverthrow';
import type { AttributeReader } from './attributeTypes.ts';
import type { NodeAst } from './ast.ts';
import type { Diagnostic, Span } from './diagnostic.ts';
import { isKindName, KINDS, type CheckedNode, type KindName, type SceneNode } from './kinds.ts';

interface OwnPart {
  readonly kind: KindName;
  readonly attributes: Readonly<Record<string, unknown>>;
}

const KIND_NAMES = Object.keys(KINDS).join(', ');

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

class Checker {
  private readonly diagnostics: Diagnostic[];

  public constructor() {
    this.diagnostics = [];
  }

  public checkRoot(root: NodeAst): Result<SceneNode, readonly Diagnostic[]> {
    const checked = this.checkNode(root, true);
    if (checked?.kind !== 'scene' || this.diagnostics.length > 0) {
      return err(this.diagnostics);
    }
    return ok(checked);
  }

  private checkNode(node: NodeAst, isRoot: boolean): CheckedNode | undefined {
    const before = this.diagnostics.length;
    const own = this.checkOwnPart(node, isRoot);
    const children = (node.children ?? []).map((child) => this.checkNode(child, false));
    if (own === undefined || this.diagnostics.length > before) {
      return undefined;
    }
    // Each attribute was read by the reader its kind declares, so the values match CheckedNode.
    return { ...own, children: children.filter(isDefined), span: node.span } as unknown as CheckedNode;
  }

  private checkOwnPart(node: NodeAst, isRoot: boolean): OwnPart | undefined {
    const name = node.kind.name;
    if (!isKindName(name)) {
      this.report(`unknown kind '${name}', expected one of ${KIND_NAMES}`, node.kind.span);
      return undefined;
    }
    if (isRoot && name !== 'scene') {
      this.report(`the root must be a scene, found '${name}'`, node.kind.span);
    }
    if (!isRoot && name === 'scene') {
      this.report('a scene can only be the root', node.kind.span);
    }
    const attributes = this.checkAttributes(node, name);
    this.checkChildCount(node, name);
    return { kind: name, attributes };
  }

  private checkAttributes(node: NodeAst, kind: KindName): Readonly<Record<string, unknown>> {
    const readers: Readonly<Record<string, AttributeReader<unknown>>> = KINDS[kind].attributes;
    const given = new Set<string>();
    const values = new Map<string, unknown>();
    for (const { key, value } of node.attributes) {
      const read = Object.hasOwn(readers, key.name) ? readers[key.name] : undefined;
      if (read === undefined) {
        this.report(`${kind} has no attribute '${key.name}'`, key.span);
      } else if (given.has(key.name)) {
        this.report(`'${key.name}' is given twice`, key.span);
      } else {
        given.add(key.name);
        const result = read(value);
        if (result.isOk()) {
          values.set(key.name, result.value);
        } else {
          this.diagnostics.push(result.error);
        }
      }
    }
    for (const name of Object.keys(readers)) {
      if (!given.has(name)) {
        this.report(`${kind} is missing '${name}'`, node.kind.span);
      }
    }
    return Object.fromEntries(values);
  }

  private checkChildCount(node: NodeAst, kind: KindName): void {
    const count = node.children?.length ?? 0;
    if (KINDS[kind].children === 'none' && node.children !== null) {
      this.report(`a ${kind} takes no children`, node.kind.span);
    }
    if (KINDS[kind].children === 'one' && count !== 1) {
      this.report(`a ${kind} holds exactly one node, found ${count}`, node.kind.span);
    }
  }

  private report(message: string, span: Span): void {
    this.diagnostics.push({ message, span });
  }
}

export const check = (root: NodeAst): Result<SceneNode, readonly Diagnostic[]> =>
  new Checker().checkRoot(root);
