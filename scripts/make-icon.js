'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const assetsDir = path.resolve(__dirname, '..', 'assets');
const sourceSvg = path.join(assetsDir, 'icon.svg');
const pngPath = path.join(assetsDir, 'icon.png');
const icoPath = path.join(assetsDir, 'icon.ico');
const icoSizes = [16, 24, 32, 48, 64, 128, 256];

function createIco(images) {
  const headerSize = 6;
  const entrySize = 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = headerSize + entrySize * images.length;
  const entries = images.map(({ size, buffer }) => {
    const entry = Buffer.alloc(entrySize);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)]);
}

async function main() {
  const pngBuffer = await sharp(sourceSvg, { density: 192 })
    .resize(512, 512, { fit: 'contain' })
    .png()
    .toBuffer();
  fs.writeFileSync(pngPath, pngBuffer);

  const images = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      buffer: await sharp(sourceSvg, { density: 192 })
        .resize(size, size, { fit: 'contain' })
        .png()
        .toBuffer(),
    })),
  );

  fs.writeFileSync(icoPath, createIco(images));
  console.log(`Generated ${path.relative(process.cwd(), pngPath)} and icon.ico`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
