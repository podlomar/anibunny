import { readFile } from 'node:fs/promises';
import { ResultAsync } from 'neverthrow';
import { formatDiagnostic, locate, type Diagnostic } from './diagnostic.ts';
import { tokenize, type Token } from './lexer.ts';

const USAGE = 'usage: anibunny tokens <file>';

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

const showTokens = (path: string): ResultAsync<string, string> =>
  readSource(path).andThen((text) =>
    tokenize(text)
      .map((tokens) => formatTokens(text, tokens))
      .mapErr((diagnostics) => formatDiagnostics(path, text, diagnostics)),
  );

const main = async (args: readonly string[]): Promise<number> => {
  const [command, path, ...rest] = args;
  if (command !== 'tokens' || path === undefined || rest.length > 0) {
    console.error(USAGE);
    return 2;
  }
  return showTokens(path).match(
    (output) => {
      console.log(output);
      return 0;
    },
    (message) => {
      console.error(message);
      return 1;
    },
  );
};

process.exitCode = await main(process.argv.slice(2));
