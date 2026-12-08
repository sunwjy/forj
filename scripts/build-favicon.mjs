// Renders docs/design/favicon/*.svg into src/app/favicon.ico and src/app/apple-icon.png.
// Run from the repo root: node scripts/build-favicon.mjs
// It rasterizes with next/og (Satori + resvg), so it needs no extra dependencies.
import { readFileSync, writeFileSync } from "node:fs";
import { ImageResponse } from "next/og.js";
import React from "react";

const src = "docs/design/favicon";
const out = "src/app";

async function png(file, size) {
  const uri = "data:image/svg+xml;base64," + readFileSync(`${src}/${file}`).toString("base64");
  const res = new ImageResponse(React.createElement("img", { src: uri, width: size, height: size }), {
    width: size,
    height: size,
  });
  return Buffer.from(await res.arrayBuffer());
}

// 16px has its own pixel-aligned drawing; the detailed drawing blurs at that size.
const entries = [
  [16, await png("icon-16.svg", 16)],
  [32, await png("icon.svg", 32)],
  [48, await png("icon.svg", 48)],
];

// ICO container with PNG-encoded entries.
const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(entries.length, 4);
let offset = 6 + 16 * entries.length;
const dir = entries.map(([size, data]) => {
  const d = Buffer.alloc(16);
  d.writeUInt8(size, 0);
  d.writeUInt8(size, 1);
  d.writeUInt16LE(1, 4);
  d.writeUInt16LE(32, 6);
  d.writeUInt32LE(data.length, 8);
  d.writeUInt32LE(offset, 12);
  offset += data.length;
  return d;
});
writeFileSync(`${out}/favicon.ico`, Buffer.concat([header, ...dir, ...entries.map(([, data]) => data)]));
writeFileSync(`${out}/apple-icon.png`, await png("apple-icon.svg", 180));
