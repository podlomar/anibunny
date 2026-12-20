import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { err, fromThrowable, ok, okAsync, ResultAsync, type Result } from 'neverthrow';
import type { NodeAst } from './ast.ts';
import { check } from './check.ts';
import { formatDiagnostic, locate, type Diagnostic } from './diagnostic.ts';
import { loadDefaultFont } from './font.ts';
import type { SceneNode } from './kinds.ts';
import { layOut } from './layout.ts';
import { tokenize, type Token } from './lexer.ts';
import { parse } from './parser.ts';
import { renderSvg } from './svg.ts';

interface Source {
  readonly path: string;
  readonly text: string;
}

type Command = (source: Source) => Result<string, string> | ResultAsync<string, string>;

interface Invocation {
  readonly command: Command;
  readonly path: string;
  readonly output: string | undefined;
}

const describeError = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const readSource = (path: string): ResultAsync<string, string> =>
  ResultAsync.fromPromise(readFile(path, 'utf8'), describeError);

const writeOutput = (output: string, path: string | undefined): ResultAsync<void, string> => {
  const content = output === '' ? '' : `${output}\n`;
  if (path === undefined) {
    process.stdout.write(content);
    return okAsync(undefined);
  }
  return ResultAsync.fromPromise(writeFile(path, content), describeError);
};

const reportErrors = <T>(source: Source, result: Result<T, readonly Diagnostic[]>): Result<T, string> =>
  result.mapErr((diagnostics) =>
    diagnostics.map((diagnostic) => formatDiagnostic(source.path, source.text, diagnostic)).join('\n\n'),
  );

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

const checkSource = (source: Source): Result<SceneNode, string> =>
  reportErrors(source, parse(source.text).andThen(check));

const COMMANDS: ReadonlyMap<string, Command> = new Map<string, Command>([
  ['tokens', (source) => reportErrors(source, tokenize(source.text)).map((tokens) => formatTokens(source.text, tokens))],
  ['parse', (source) => reportErrors(source, parse(source.text)).map(formatTree)],
  ['check', (source) => checkSource(source).map(() => '')],
  [
    'render',
    (source) =>
      checkSource(source).asyncAndThen((scene) => loadDefaultFont().map((font) => renderSvg(layOut(scene), font))),
  ],
]);

const USAGE = `usage: anibunny <${Array.from(COMMANDS.keys()).join('|')}> <file> [-o <output>]`;

const parseCommandLine = (args: readonly string[]): Result<Invocation, string> =>
  fromThrowable(
    () => parseArgs({ args: [...args], allowPositionals: true, options: { output: { type: 'string', short: 'o' } } }),
    (error) => `${describeError(error)}\n${USAGE}`,
  )().andThen(({ positionals, values }) => {
    const [name = '', path, ...rest] = positionals;
    const command = COMMANDS.get(name);
    if (command === undefined || path === undefined || rest.length > 0) {
      return err(USAGE);
    }
    return ok({ command, path, output: values.output });
  });

const main = async (args: readonly string[]): Promise<number> => {
  const invocation = parseCommandLine(args);
  if (invocation.isErr()) {
    console.error(invocation.error);
    return 2;
  }
  const { command, path, output } = invocation.value;
  return readSource(path)
    .andThen((text) => command({ path, text }))
    .andThen((result) => writeOutput(result, output))
    .match(
      () => 0,
      (message) => {
        console.error(message);
        return 1;
      },
    );
};

process.exitCode = await main(process.argv.slice(2));
