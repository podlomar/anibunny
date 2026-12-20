# Anibunny

Anibunny is a declarative language for animated educational videos. A file
describes a scene: the data it shows and how that data is laid out.

The language is defined in
[docs/anibunny-language.md](docs/anibunny-language.md). Its first
implementation is planned in
[docs/plans/minimal-scene.md](docs/plans/minimal-scene.md).

## Setup

Install Node 22 or later, then run:

```sh
npm install
```

## Usage

Only the lexer and the parser exist so far. `tokens` prints the tokens of a
file, one per line, after its line and column:

```sh
npm run -s anibunny -- tokens examples/hello.anb
```

```text
1:1 identifier scene
1:6 punctuation (
1:7 identifier size
1:11 punctuation :
1:13 preset 720p
...
3:2 end
```

`parse` prints the syntax tree as JSON, without source positions:

```sh
npm run -s anibunny -- parse examples/hello.anb
```

```text
{
  "kind": {
    "name": "scene"
  },
  "attributes": [
...
```

On a malformed file both commands print the errors with their locations and
exit with code 1. `parse` stops at the first syntax error.

## Development

```sh
npm test
npm run typecheck
```
