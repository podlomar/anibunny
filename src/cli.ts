import { readFile } from 'node:fs/promises';
import { ResultAsync, type Result } from 'neverthrow';
import type { NodeAst } from './ast.ts';
import { check } from './check.ts';
import { formatDiagnostic, locate, type Diagnostic } from './diagnostic.ts';
import { tokenize, type Token } from './lexer.ts';
import { parse } from './parser.ts';

type Command = (text: string) => Result<string, readonly Diagnostic[]>;

const readSource = (path: string): ResultAsync<string, string> =>
  ResultAsync.fromPromise(readFile(path, 'utf8'), (error) =>
    error instanceof Error ? error.message : `cannot read ${path}`,
  );

const formatDiagnostics = (path: string, text: string, diagnostics: readonly Diagnostic[]): string =>
  diagnostics.map((diagnostic) => formatDiagnostic(path, text, diagnostic)).join('\n\n');

const describeToken = (token: Token): string => {
  switch (token.kind) {
    case 'identifier':
      return `identifier ${token.name}`;
    case 'number':
      return `number ${token.value}`;
    case 'size':
      return `size ${token.width}x${token.height}`;
    case 'preset':
      return `preset ${token.name}`;
    case 'string':
      return `string ${JSON.stringify(token.value)}`;
    case 'punctuation':
      return `punctuation ${token.symbol}`;
    case 'end':
      return 'end';
  }
};

const formatTokens = (text: string, tokens: readonly Token[]): string =>
  tokens
    .map((token) => {
      const { line, column } = locate(text, token.span.start);
      return `${line}:${column} ${describeToken(token)}`;
    })
    .join('\n');

const formatTree = (root: NodeAst): string =>
  JSON.stringify(root, (key: string, value: unknown) => (key === 'span' ? undefined : value), 2);

const COMMANDS: ReadonlyMap<string, Command> = new Map<string, Command>([
  ['tokens', (text) => tokenize(text).map((tokens) => formatTokens(text, tokens))],
  ['parse', (text) => parse(text).map(formatTree)],
  ['check', (text) => parse(text).andThen(check).map(() => '')],
]);

const USAGE = `usage: anibunny <${Array.from(COMMANDS.keys()).join('|')}> <file>`;

const runCommand = (command: Command, path: string): ResultAsync<string, string> =>
  readSource(path).andThen((text) =>
    command(text).mapErr((diagnostics) => formatDiagnostics(path, text, diagnostics)),
  );

const main = async (args: readonly string[]): Promise<number> => {
  const [name = '', path, ...rest] = args;
  const command = COMMANDS.get(name);
  if (command === undefined || path === undefined || rest.length > 0) {
    console.error(USAGE);
    return 2;
  }
  return runCommand(command, path).match(
    (output) => {
      if (output !== '') {
        console.log(output);
      }
      return 0;
    },
    (message) => {
      console.error(message);
      return 1;
    },
  );
};

process.exitCode = await main(process.argv.slice(2));
