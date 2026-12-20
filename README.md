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

A file can be checked but not yet rendered. `check` checks a file against
the language and prints nothing when it is valid:

```sh
npm run -s anibunny -- check examples/hello.anb
```

On a malformed file it prints every error with its location and exits with
code 1:

```text
mistakes.anb:1:13: unknown size preset '100p', expected one of 480p, 720p, 1080p, 1440p, 2160p
  scene(size: 100p, background: blurple, inset: 80) {
              ^^^^

mistakes.anb:1:31: unknown color 'blurple'
  scene(size: 100p, background: blurple, inset: 80) {
                                ^^^^^^^
...
```

Only `scene` and `label` exist so far, as in
[examples/hello.anb](examples/hello.anb).

Two commands show the earlier stages. `tokens` prints the tokens of a file,
one per line, after its line and column:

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

`parse` stops at the first syntax error, while `tokens` and `check` report
every error they find.

## Development

```sh
npm test
npm run typecheck
```
