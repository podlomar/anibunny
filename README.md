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

Only the lexer exists so far. `tokens` prints the tokens of a file, one per
line, after its line and column:

```sh
npm run -s anibunny -- tokens examples/hello.anb
```

```text
1:1 identifier scene
1:6 punctuation (
1:7 identifier size
1:11 punctuation :
1:13 size 1280x720
...
3:2 end
```

On a malformed file it prints every error with its location and exits with
code 1.

## Development

```sh
npm test
npm run typecheck
```
