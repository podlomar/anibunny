import type { Color } from './attributeTypes.ts';
import { DEFAULT_FONT_SIZE, type EmbeddedFont } from './font.ts';
import type { Box, ResolvedNode, ResolvedScene } from './layout.ts';

const escapeXml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const renderFontFace = (font: EmbeddedFont): string => {
  const data = Buffer.from(font.woff2).toString('base64');
  return `<style>@font-face { font-family: "${font.family}"; src: url(data:font/woff2;base64,${data}) format("woff2"); }</style>`;
};

const renderRect = (box: Box, fill: Color): string =>
  `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${fill.css}"/>`;

const renderText = (box: Box, text: string, fill: Color, family: string): string =>
  `<text x="${box.x}" y="${box.y}" font-family="${family}" font-size="${DEFAULT_FONT_SIZE}" fill="${fill.css}" ` +
  `dominant-baseline="text-before-edge" xml:space="preserve">${escapeXml(text)}</text>`;

const renderNode = (node: ResolvedNode, family: string): readonly string[] => {
  switch (node.kind) {
    case 'scene':
      return [
        renderRect(node.box, node.attributes.background),
        ...node.children.flatMap((child) => renderNode(child, family)),
      ];
    case 'label':
      return [renderText(node.box, node.attributes.text, node.attributes.color, family)];
  }
};

export const renderSvg = (scene: ResolvedScene, font: EmbeddedFont): string => {
  const { width, height } = scene.box;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  ${renderFontFace(font)}`,
    ...renderNode(scene, font.family).map((line) => `  ${line}`),
    '</svg>',
    '',
  ].join('\n');
};
