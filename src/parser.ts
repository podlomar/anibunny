import { err, ok, safeTry, type Result } from 'neverthrow';
import type { Identifier, NodeAst, PairAst, ValueAst } from './ast.ts';
import type { Diagnostic, Span } from './diagnostic.ts';
import { tokenize, type Punctuation, type Token } from './lexer.ts';

class Cursor {
  private readonly tokens: readonly Token[];
  private readonly end: Token;
  private position: number;
  private previousEnd: number;

  public constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
    this.end = tokens.at(-1) ?? { kind: 'end', span: { start: 0, end: 0 } };
    this.position = 0;
    this.previousEnd = 0;
  }

  public peek(): Token {
    return this.tokens[this.position] ?? this.end;
  }

  public advance(): void {
    this.previousEnd = this.peek().span.end;
    this.position += 1;
  }

  public isAt(symbol: Punctuation): boolean {
    const token = this.peek();
    return token.kind === 'punctuation' && token.symbol === symbol;
  }

  public isAtEnd(): boolean {
    return this.peek().kind === 'end';
  }

  public spanFrom(start: number): Span {
    return { start, end: this.previousEnd };
  }
}

const quoteToken = (token: Token): string => {
  switch (token.kind) {
    case 'identifier':
    case 'preset':
      return `'${token.name}'`;
    case 'number':
      return `'${token.value}'`;
    case 'size':
      return `'${token.width}x${token.height}'`;
    case 'string':
      return JSON.stringify(token.value);
    case 'punctuation':
      return `'${token.symbol}'`;
    case 'end':
      return 'end of file';
  }
};

const unexpected = (token: Token, expected: string): Diagnostic => ({
  message: `expected ${expected}, found ${quoteToken(token)}`,
  span: token.span,
});

const expectPunctuation = (
  cursor: Cursor,
  symbol: Punctuation,
  expected = `'${symbol}'`,
): Result<void, Diagnostic> => {
  if (!cursor.isAt(symbol)) {
    return err(unexpected(cursor.peek(), expected));
  }
  cursor.advance();
  return ok();
};

const expectIdentifier = (cursor: Cursor, expected: string): Result<Identifier, Diagnostic> => {
  const token = cursor.peek();
  if (token.kind !== 'identifier') {
    return err(unexpected(token, expected));
  }
  cursor.advance();
  return ok({ name: token.name, span: token.span });
};

const parseValue = (cursor: Cursor): Result<ValueAst, Diagnostic> => {
  const token = cursor.peek();
  if (token.kind === 'punctuation' || token.kind === 'end') {
    return err(unexpected(token, 'a value'));
  }
  cursor.advance();
  return ok(token);
};

const parsePair = (cursor: Cursor): Result<PairAst, Diagnostic> =>
  safeTry(function* () {
    const key = yield* expectIdentifier(cursor, 'an attribute name');
    yield* expectPunctuation(cursor, ':');
    const value = yield* parseValue(cursor);
    return ok({ key, value });
  });

const parsePairs = (cursor: Cursor): Result<readonly PairAst[], Diagnostic> =>
  safeTry(function* () {
    const pairs: PairAst[] = [];
    while (!cursor.isAt(')')) {
      pairs.push(yield* parsePair(cursor));
      if (!cursor.isAt(')')) {
        yield* expectPunctuation(cursor, ',', "',' or ')'");
      }
    }
    return ok(pairs);
  });

const parseChildren = (cursor: Cursor): Result<readonly NodeAst[], Diagnostic> =>
  safeTry(function* () {
    yield* expectPunctuation(cursor, '{');
    const children: NodeAst[] = [];
    while (!cursor.isAt('}') && !cursor.isAtEnd()) {
      children.push(yield* parseNode(cursor));
    }
    yield* expectPunctuation(cursor, '}');
    return ok(children);
  });

const parseNode = (cursor: Cursor): Result<NodeAst, Diagnostic> =>
  safeTry(function* () {
    const kind = yield* expectIdentifier(cursor, 'a node kind');
    yield* expectPunctuation(cursor, '(');
    const attributes = yield* parsePairs(cursor);
    yield* expectPunctuation(cursor, ')');
    let children: readonly NodeAst[] | null = null;
    if (cursor.isAt('{')) {
      children = yield* parseChildren(cursor);
    }
    return ok({ kind, attributes, children, span: cursor.spanFrom(kind.span.start) });
  });

const parseFile = (cursor: Cursor): Result<NodeAst, Diagnostic> =>
  safeTry(function* () {
    const root = yield* parseNode(cursor);
    if (!cursor.isAtEnd()) {
      return err(unexpected(cursor.peek(), 'end of file'));
    }
    return ok(root);
  });

export const parse = (text: string): Result<NodeAst, readonly Diagnostic[]> =>
  tokenize(text).andThen((tokens) => parseFile(new Cursor(tokens)).mapErr((diagnostic) => [diagnostic]));
