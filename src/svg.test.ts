import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { check } from './check.ts';
import { layOut } from './layout.ts';
import { parse } from './parser.ts';
import { renderSvg } from './svg.ts';

const font = { family: 'Inter', woff2: new Uint8Array([1, 2, 3]) };

const render = (text: string): string => renderSvg(layOut(parse(text).andThen(check)._unsafeUnwrap()), font);

describe('renderSvg', () => {
  it('draws the background, embeds the font and places the label at the top-left of its box', () => {
    const svg = render('scene(size: 720p, background: black, inset: 80) { label(text: "anibunny", color: white) }');
    assert.equal(
      svg,
      [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">',
        '  <style>@font-face { font-family: "Inter"; src: url(data:font/woff2;base64,AQID) format("woff2"); }</style>',
        '  <rect x="0" y="0" width="1280" height="720" fill="black"/>',
        '  <text x="80" y="80" font-family="Inter" font-size="64" fill="white" ' +
          'dominant-baseline="text-before-edge" xml:space="preserve">anibunny</text>',
        '</svg>',
        '',
      ].join('\n'),
    );
  });

  it('escapes the text', () => {
    const svg = render('scene(size: 720p, background: black, inset: 0) { label(text: "a < b & \\"c\\"", color: red) }');
    assert.match(svg, />a &lt; b &amp; &quot;c&quot;<\/text>/);
  });
});
