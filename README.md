# Anibunny

Anibunny is a declarative language for animated educational videos. A file
describes a scene: the data it shows and how that data is laid out.

The language is defined in
[docs/anibunny-language.md](docs/anibunny-language.md). Its first
implementation was built from
[docs/plans/minimal-scene.md](docs/plans/minimal-scene.md).

## Setup

Install Node 22 or later, then run:

```sh
npm install
```

## Usage

So far a file holds one `scene` with one `label`, as in
[examples/hello.anb](examples/hello.anb):

```text
scene(size: 720p, background: black, inset: 80) {
  label(text: "anibunny", color: white)
}
```

`render` draws it as an SVG frame. Open the result in a browser:

```sh
npm run -s anibunny -- render examples/hello.anb -o hello.svg
```

The label is drawn in Inter at size 64, at the top-left of the scene moved in
by `inset`. The SVG embeds the font, so it looks the same everywhere. Without
`-o`, any command writes to stdout.

`check` checks a file without drawing it and prints nothing when it is valid:

```sh
npm run -s anibunny -- check examples/hello.anb
```

On a malformed file both commands print every error with its location and
exit with code 1:

```text
mistakes.anb:1:13: unknown size preset '100p', expected one of 480p, 720p, 1080p, 1440p, 2160p
  scene(size: 100p, background: blurple, inset: 80) {
              ^^^^

mistakes.anb:1:31: unknown color 'blurple'
  scene(size: 100p, background: blurple, inset: 80) {
                                ^^^^^^^
...
```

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

`parse` prints the syntax tree as JSON, without source positions. It stops at
the first syntax error.

## Development

```sh
npm test
npm run typecheck
```
