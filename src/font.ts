import { readFile } from 'node:fs/promises';
import { ResultAsync } from 'neverthrow';

export interface EmbeddedFont {
  readonly family: string;
  readonly woff2: Uint8Array;
}

export const DEFAULT_FONT_FAMILY = 'Inter';
export const DEFAULT_FONT_SIZE = 64;

const DEFAULT_FONT_URL = new URL(import.meta.resolve('@fontsource/inter/files/inter-latin-400-normal.woff2'));

export const loadDefaultFont = (): ResultAsync<EmbeddedFont, string> =>
  ResultAsync.fromPromise(readFile(DEFAULT_FONT_URL), (error) =>
    error instanceof Error ? error.message : 'cannot read the default font',
  ).map((woff2) => ({ family: DEFAULT_FONT_FAMILY, woff2 }));
