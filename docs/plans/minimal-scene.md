# Minimal scene

The smallest working Anibunny: a file with one `scene` that holds one `label` compiles to a single SVG frame. It builds the whole pipeline (lex, parse, check, lay out, render) end to end before data, expressions and layouts are added. The spec changes with it: names switch from kebab-case to camelCase, sizes get presets, the data block becomes optional, and `font` and `size` get defaults.

## Supported subset

```text
scene(size: 720p, background: black, inset: 80) {
  label(text: "anibunny", color: white)
}
```

```ebnf
file   = node ;
node   = identifier , "(" , [ pairs ] , ")" , [ "{" , { node } , "}" ] ;
pairs  = pair , { "," , pair } , [ "," ] ;
pair   = identifier , ":" , value ;
value  = number | string | size | preset | identifier ;
```

| Kind | Attributes | Children |
|---|---|---|
| `scene` | `size`: a size, `background`: a CSS color name, `inset`: a number, zero or more | exactly one node |
| `label` | `text`: a string, `color`: a CSS color name | none |

- A size is written as `1280x720` or as a preset:

  | Preset | Size |
  |---|---|
  | `480p` | `854x480` |
  | `720p` | `1280x720` |
  | `1080p` | `1920x1080` |
  | `1440p` | `2560x1440` |
  | `2160p` | `3840x2160` |

- `label` draws in its default font and size: Inter Regular at 64. It sits at the top-left of the box that the scene imposes, as proposed in spec §7.4.
- The SVG draws text as `<text>` and embeds Inter's Latin subset as a base64 `@font-face`, taken from the `@fontsource/inter` package. A frame then looks the same on every machine, without font files in the repo.
- Nothing needs a natural size until a layout kind arrives, so there are no font metrics yet.
- Not in this version: the data block, node names, `at`, `each`, operators, hex colors, layout kinds and `glyph`.
- Tooling: Node with ESM, TypeScript `strict`, `tsx` to run, `tsc` to build, `neverthrow` for errors, `node:test` run with `tsx --test`.

## Setup

Directly on `main`, before PR 1:

1. `git init -b main`, add `.gitignore`, commit `docs/anibunny-language.md` and this plan: `chore: add language spec and minimal scene plan`.
2. Add the remote `git@github.com:podlomar/anibunny.git` and push `main`.

## PRs

Each PR is built on its own branch off `main`, named `minimal-scene-<topic>`. Once its last commit is in and its Done when checks pass, push the branch and open the PR on GitHub with `gh pr create --base main`, without waiting to be asked. The PR's title is its heading here, and its description says what it adds, anything built differently from this plan, and how the Done when checks were run.

### [x] 1. Update the language spec for the minimal scene

The spec records the four decisions the minimal scene depends on. Docs only.

Built differently: the grammar needed no change for presets, since a size is a single token. §11 gained a Tokens group for an unknown preset, §2 a rule that built-in names are camelCase, and the grammar rule `data-block` became `dataBlock`.

Commits:

1. `docs: switch identifiers to camelCase in the language spec` - `docs/anibunny-language.md`: §2 token table and rules, §5.5, §7.1 anchors, every example and the grammar. An identifier is a letter or `_` followed by letters, digits or `_`, so `a-b` is always subtraction. The anchors become `topLeft`, `top`, `topRight`, `left`, `center`, `right`, `bottomLeft`, `bottom` and `bottomRight`
2. `docs: add size presets to the language spec` - §2 token table, §5.1 and the grammar: the presets above next to `1920x1080`
3. `docs: make the data block optional` - §3 and the grammar: `file = [ data-block ] , node`
4. `docs: give font and size defaults in the language spec` - §1 notes the exception to "no defaults", §9.7 and §9.8 make `font` optional with Inter as its default and `size` optional with 64 as its default
5. Mark PR 1 done in docs/plans/minimal-scene.md
6. Update README.md and docs for the state after PR 1 - short, replace rather than add, keep it a step-by-step guide for newcomers. The README is new: what Anibunny is, and a link to the spec

Done when: no hyphenated identifier is left in the spec's examples, anchor tables or grammar, §2's hyphen rules are gone, and the grammar and §14 open questions match the four changes.

### [x] 2. Project scaffold and lexer

A TypeScript project whose CLI turns a file into tokens, with diagnostics that point at line and column.

Built differently: TypeScript is 7, and imports use `.ts` extensions, rewritten by `rewriteRelativeImportExtensions`. The scaffold has a stub `src/cli.ts` so it typechecks from the first commit. `.gitignore` already came with Setup. Identifiers accept ASCII letters only, where spec §2 says "a letter". The lexer leaves presets unresolved: `720p` is a `preset` token holding its name, and the unknown-preset error moved from §11 Tokens to Expressions.

Commits:

1. `chore: set up the TypeScript project` - `package.json` (scripts `build`, `typecheck`, `test`, `anibunny`), `tsconfig.json`, `.gitignore`
2. `feat: add source spans and diagnostics` - `src/diagnostic.ts`: `Span`, `Diagnostic`, formatting as `file:line:col` with the source line
3. `feat: add the lexer` - `src/lexer.ts` and its tests: camelCase identifiers, numbers, sizes (`1280x720` and the presets), strings with escapes, `( ) { } : ,`, `//` comments, errors for unknown characters, unknown presets and unterminated strings
4. `feat: add the tokens command` - `src/cli.ts`, `examples/hello.anb`: `anibunny tokens <file>` prints one token per line, or the diagnostics and exit code 1
5. Mark PR 2 done in docs/plans/minimal-scene.md
6. Update README.md and docs for the state after PR 2 - short, replace rather than add, keep it a step-by-step guide for newcomers

Done when: `npm run typecheck` and `npm test` pass, `npm run anibunny -- tokens examples/hello.anb` lists the tokens with `720p` as one size token, and an unterminated string reports its line and column.

### [x] 3. Parser

The CLI turns a file into a syntax tree.

Built differently: `parse` takes source text and returns lexical errors as well as the first syntax error. `NodeAst.children` is `null` without braces and `[]` with empty ones, so PR 4 can report braces on a leaf. The `parse` command leaves spans out of its JSON, and the CLI now picks commands from a table.

Commits:

1. `feat: add the syntax tree` - `src/ast.ts`: `NodeAst`, `PairAst`, `ValueAst` (number, string, size, preset, identifier), each with a span
2. `feat: add the parser` - `src/parser.ts` and its tests: recursive descent over the grammar above, stopping at the first syntax error
3. `feat: add the parse command` - `src/cli.ts`: `anibunny parse <file>` prints the tree as JSON
4. Mark PR 3 done in docs/plans/minimal-scene.md
5. Update README.md and docs for the state after PR 3 - short, replace rather than add, keep it a step-by-step guide for newcomers

Done when: `npm run typecheck` and `npm test` pass, `npm run anibunny -- parse examples/hello.anb` prints the tree, and a missing `)` reports the right line and column.

### [x] 4. Kinds and checking

The CLI checks a file against the `scene` and `label` kinds and reports every error at once.

Built differently: attribute types are reader functions (`readSize`, `readColor`, ...). The CSS color names live in `src/cssColors.ts` and match in any case, so `darkSlateGray` works. `inset` takes any number, since without unary minus a number cannot be negative. An attribute given twice is an error, which §11 now lists. `check` returns a `CheckedNode` tree whose attribute types follow from `KINDS`, ready for layout.

Commits:

1. `feat: add attribute types` - `src/attributeTypes.ts` and its tests: number (zero or more), string, size (`1280x720` or a preset from the table above, reporting an unknown one), CSS color name, each turning a `ValueAst` into a typed value or a diagnostic
2. `feat: define the scene and label kinds` - `src/kinds.ts`: the attributes and children of each kind
3. `feat: check the tree against its kinds` - `src/check.ts` and its tests: unknown kind, missing or undeclared attribute, wrong type, a leaf with children, the root not a `scene` or a `scene` below the root, a `scene` without exactly one child
4. `feat: add the check command` - `src/cli.ts`: `anibunny check <file>` prints nothing and exits 0, or prints every diagnostic and exits 1
5. Mark PR 4 done in docs/plans/minimal-scene.md
6. Update README.md and docs for the state after PR 4 - short, replace rather than add, keep it a step-by-step guide for newcomers

Done when: `npm run typecheck` and `npm test` pass, `check` accepts `examples/hello.anb`, and a file with several mistakes gets all of them reported.

### [x] 5. Layout and SVG rendering

The CLI renders a file to an SVG frame.

Built differently: `check` now returns the root typed as a scene, so layout starts from its size without checking again. Loading the font lives in `src/font.ts`, which also holds the default family and size, and `renderSvg` takes the font bytes, so it stays pure. `<text>` uses `dominant-baseline="text-before-edge"` to put the top of the em box at the top of the label's box. An inset larger than half the scene shrinks the child box to zero rather than below. `-o` works for every command, and without it the output goes to stdout. Checked in headless Chrome on a machine without Inter installed.

Commits:

1. `feat: lay out the scene` - `src/layout.ts` and its tests: the scene's box from its size, the child's box moved in by `inset`, giving a resolved tree of kind, attributes, box and children
2. `feat: render the resolved tree to SVG` - `src/svg.ts` and its tests, `@fontsource/inter`: a background rectangle, Inter embedded as `@font-face`, and each label as `<text>` at its box's top-left in Inter at size 64 and its color
3. `feat: add the render command` - `src/cli.ts`: `anibunny render <file> -o <out.svg>`
4. Mark PR 5 done in docs/plans/minimal-scene.md
5. Update README.md and docs for the state after PR 5 - short, replace rather than add, keep it a step-by-step guide for newcomers

Done when: `npm run typecheck` and `npm test` pass, and `npm run anibunny -- render examples/hello.anb -o hello.svg` gives a 1280x720 black frame with "anibunny" in white Inter at (80, 80) when opened in a browser.
