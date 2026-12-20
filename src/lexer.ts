import { err, ok, type Result } from 'neverthrow';
import type { Diagnostic, Span } from './diagnostic.ts';

export type Punctuation = '(' | ')' | '{' | '}' | ':' | ',';

export type Token =
  | { readonly kind: 'identifier'; readonly name: string; readonly span: Span }
  | { readonly kind: 'number'; readonly value: number; readonly span: Span }
  | { readonly kind: 'size'; readonly width: number; readonly height: number; readonly span: Span }
  | { readonly kind: 'string'; readonly value: string; readonly span: Span }
  | { readonly kind: 'punctuation'; readonly symbol: Punctuation; readonly span: Span }
  | { readonly kind: 'end'; readonly span: Span };

const SIZE_PRESETS: ReadonlyMap<string, { readonly width: number; readonly height: number }> = new Map([
  ['480', { width: 854, height: 480 }],
  ['720', { width: 1280, height: 720 }],
  ['1080', { width: 1920, height: 1080 }],
  ['1440', { width: 2560, height: 1440 }],
  ['2160', { width: 3840, height: 2160 }],
]);

const PRESET_NAMES = Array.from(SIZE_PRESETS.keys(), (key) => `${key}p`).join(', ');

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['\\', '\\'],
  ["'", "'"],
  ['"', '"'],
  ['n', '\n'],
]);

const PUNCTUATION: ReadonlySet<string> = new Set(['(', ')', '{', '}', ':', ',']);

const TRIVIA = /(?:[ \t\r\n]+|\/\/[^\n]*)*/y;
const IDENTIFIER = /[A-Za-z_][A-Za-z0-9_]*/y;
const IDENTIFIER_PARTS = /[A-Za-z0-9_]+/y;
const NUMERIC = /(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?)|(p))?/y;
const STRING_RUN = /[^"\\\n]+/y;
const NOT_LINE_BREAK = /[^\n]/uy;
const CODE_POINT = /./suy;

const isPunctuation = (char: string): char is Punctuation => PUNCTUATION.has(char);

class Lexer {
  private readonly text: string;
  private position: number;
  private readonly tokens: Token[];
  private readonly diagnostics: Diagnostic[];

  public constructor(text: string) {
    this.text = text;
    this.position = 0;
    this.tokens = [];
    this.diagnostics = [];
  }

  public tokenize(): Result<readonly Token[], readonly Diagnostic[]> {
    this.match(TRIVIA);
    while (this.position < this.text.length) {
      this.scanToken();
      this.match(TRIVIA);
    }
    this.tokens.push({ kind: 'end', span: this.spanFrom(this.position) });
    return this.diagnostics.length === 0 ? ok(this.tokens) : err(this.diagnostics);
  }

  private scanToken(): void {
    const scanned =
      this.scanPunctuation() || this.scanIdentifier() || this.scanNumeric() || this.scanString();
    if (!scanned) {
      this.scanUnexpected();
    }
  }

  private scanPunctuation(): boolean {
    const start = this.position;
    const char = this.text.charAt(start);
    if (!isPunctuation(char)) {
      return false;
    }
    this.position += 1;
    this.tokens.push({ kind: 'punctuation', symbol: char, span: this.spanFrom(start) });
    return true;
  }

  private scanIdentifier(): boolean {
    const start = this.position;
    const match = this.match(IDENTIFIER);
    if (match === null) {
      return false;
    }
    this.tokens.push({ kind: 'identifier', name: match[0], span: this.spanFrom(start) });
    return true;
  }

  private scanNumeric(): boolean {
    const start = this.position;
    const match = this.match(NUMERIC);
    if (match === null) {
      return false;
    }
    const [, first = '', second, preset] = match;
    if (this.match(IDENTIFIER_PARTS) !== null) {
      this.report(`invalid number '${this.text.slice(start, this.position)}'`, start);
    } else if (second !== undefined) {
      const span = this.spanFrom(start);
      this.tokens.push({ kind: 'size', width: Number(first), height: Number(second), span });
    } else if (preset !== undefined) {
      this.pushPreset(first, start);
    } else {
      this.tokens.push({ kind: 'number', value: Number(first), span: this.spanFrom(start) });
    }
    return true;
  }

  private pushPreset(name: string, start: number): void {
    const size = SIZE_PRESETS.get(name);
    if (size === undefined) {
      this.report(`unknown size preset '${name}p', expected one of ${PRESET_NAMES}`, start);
    } else {
      this.tokens.push({ kind: 'size', ...size, span: this.spanFrom(start) });
    }
  }

  private scanString(): boolean {
    const start = this.position;
    if (!this.consume('"')) {
      return false;
    }
    let value = '';
    while (!this.consume('"')) {
      const run = this.match(STRING_RUN);
      if (run !== null) {
        value += run[0];
      } else if (this.consume('\\')) {
        value += this.scanEscape();
      } else {
        this.report('unterminated string', start);
        return true;
      }
    }
    this.tokens.push({ kind: 'string', value, span: this.spanFrom(start) });
    return true;
  }

  private scanEscape(): string {
    const start = this.position - 1;
    const escaped = ESCAPES.get(this.text.charAt(this.position));
    if (escaped !== undefined) {
      this.position += 1;
      return escaped;
    }
    if (this.match(NOT_LINE_BREAK) !== null) {
      this.report(`unknown escape '${this.text.slice(start, this.position)}'`, start);
    }
    return '';
  }

  private scanUnexpected(): void {
    const start = this.position;
    this.match(CODE_POINT);
    this.report(`unexpected character '${this.text.slice(start, this.position)}'`, start);
  }

  private match(pattern: RegExp): RegExpExecArray | null {
    pattern.lastIndex = this.position;
    const match = pattern.exec(this.text);
    if (match !== null) {
      this.position = pattern.lastIndex;
    }
    return match;
  }

  private consume(char: string): boolean {
    if (this.text.charAt(this.position) !== char) {
      return false;
    }
    this.position += 1;
    return true;
  }

  private report(message: string, start: number): void {
    this.diagnostics.push({ message, span: this.spanFrom(start) });
  }

  private spanFrom(start: number): Span {
    return { start, end: this.position };
  }
}

export const tokenize = (text: string): Result<readonly Token[], readonly Diagnostic[]> =>
  new Lexer(text).tokenize();
