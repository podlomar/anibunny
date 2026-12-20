export interface Span {
  readonly start: number;
  readonly end: number;
}

export interface Diagnostic {
  readonly message: string;
  readonly span: Span;
}

export interface Location {
  readonly line: number;
  readonly column: number;
}

interface Line {
  readonly number: number;
  readonly start: number;
  readonly end: number;
}

const countCodePoints = (text: string): number => Array.from(text).length;

const findLine = (text: string, offset: number): Line => {
  const before = text.slice(0, offset);
  const nextBreak = text.indexOf('\n', offset);
  return {
    number: before.split('\n').length,
    start: before.lastIndexOf('\n') + 1,
    end: nextBreak === -1 ? text.length : nextBreak,
  };
};

export const locate = (text: string, offset: number): Location => {
  const line = findLine(text, offset);
  return {
    line: line.number,
    column: countCodePoints(text.slice(line.start, offset)) + 1,
  };
};

export const formatDiagnostic = (path: string, text: string, diagnostic: Diagnostic): string => {
  const { start, end } = diagnostic.span;
  const line = findLine(text, start);
  const { column } = locate(text, start);
  const width = Math.max(1, countCodePoints(text.slice(start, Math.min(end, line.end))));
  return [
    `${path}:${line.number}:${column}: ${diagnostic.message}`,
    `  ${text.slice(line.start, line.end)}`,
    `  ${' '.repeat(column - 1)}${'^'.repeat(width)}`,
  ].join('\n');
};
