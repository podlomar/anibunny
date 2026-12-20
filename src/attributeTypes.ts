import { err, ok, type Result } from 'neverthrow';
import type { ValueAst } from './ast.ts';
import { CSS_COLOR_NAMES } from './cssColors.ts';
import type { Diagnostic } from './diagnostic.ts';

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Color {
  readonly css: string;
}

export type AttributeReader<T> = (value: ValueAst) => Result<T, Diagnostic>;

const SIZE_PRESETS: ReadonlyMap<string, Size> = new Map([
  ['480p', { width: 854, height: 480 }],
  ['720p', { width: 1280, height: 720 }],
  ['1080p', { width: 1920, height: 1080 }],
  ['1440p', { width: 2560, height: 1440 }],
  ['2160p', { width: 3840, height: 2160 }],
]);

const PRESET_NAMES = Array.from(SIZE_PRESETS.keys()).join(', ');

const describeValue = (value: ValueAst): string => {
  switch (value.kind) {
    case 'number':
      return 'a number';
    case 'string':
      return 'a string';
    case 'size':
    case 'preset':
      return 'a size';
    case 'identifier':
      return `'${value.name}'`;
  }
};

const mismatch = (expected: string, value: ValueAst): Diagnostic => ({
  message: `expected ${expected}, found ${describeValue(value)}`,
  span: value.span,
});

export const readNumber: AttributeReader<number> = (value) =>
  value.kind === 'number' ? ok(value.value) : err(mismatch('a number', value));

export const readString: AttributeReader<string> = (value) =>
  value.kind === 'string' ? ok(value.value) : err(mismatch('a string', value));

export const readSize: AttributeReader<Size> = (value) => {
  if (value.kind === 'size') {
    return ok({ width: value.width, height: value.height });
  }
  if (value.kind !== 'preset') {
    return err(mismatch('a size', value));
  }
  const size = SIZE_PRESETS.get(value.name);
  if (size === undefined) {
    const message = `unknown size preset '${value.name}', expected one of ${PRESET_NAMES}`;
    return err({ message, span: value.span });
  }
  return ok(size);
};

export const readColor: AttributeReader<Color> = (value) => {
  if (value.kind !== 'identifier') {
    return err(mismatch('a color', value));
  }
  const css = value.name.toLowerCase();
  if (!CSS_COLOR_NAMES.has(css)) {
    return err({ message: `unknown color '${value.name}'`, span: value.span });
  }
  return ok({ css });
};
