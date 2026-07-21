/**
 * Generate simple colored PNG icons for PWA.
 * Pure Node.js — no external dependencies.
 *
 * Usage: node scripts/generate-icons.mjs
 */

import { writeFileSync, mkdirSync } from 'fs';
import { createDeflate } from 'zlib';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';

// Minimal PNG generator — creates a solid orange circle on white bg
function createPNG(width, height) {
  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = createChunk('IHDR', ihdrData);

  // Image data (raw)
  const rawData = Buffer.alloc(height * (1 + width * 4));
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(cx, cy) * 0.8;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    rawData[rowOffset] = 0; // filter byte: None
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const pixelOffset = rowOffset + 1 + x * 4;

      if (dist <= r) {
        // Orange fill with slight gradient
        const shade = 1 - (dist / r) * 0.15;
        rawData[pixelOffset] = Math.round(249 * shade);     // R
        rawData[pixelOffset + 1] = Math.round(115 * shade); // G
        rawData[pixelOffset + 2] = Math.round(22 * shade);  // B
        rawData[pixelOffset + 3] = 255;                     // A
      } else {
        // White background
        rawData[pixelOffset] = 255;
        rawData[pixelOffset + 1] = 255;
        rawData[pixelOffset + 2] = 255;
        rawData[pixelOffset + 3] = 255;
      }
    }
  }

  // Compress image data
  const deflated = deflateSync(rawData);
  const idat = createChunk('IDAT', deflated);

  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc, 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function deflateSync(data) {
  // Simple manual deflate implementation
  // We'll write a minimal zlib stream manually
  const ZLIB_CMF = 0x78; // deflate, window size 32K
  const ZLIB_FLG = 0x01; // check bits
  const adler32 = adler32Checksum(data);

  // Raw deflate: fixed Huffman codes, stored block
  // For simplicity, use no compression (BTYPE=00 stored blocks)
  const blocks = [];
  let offset = 0;
  while (offset < data.length) {
    const isFinal = (offset + 65535 >= data.length) ? 1 : 0;
    const chunkSize = Math.min(65535, data.length - offset);
    const blockHeader = Buffer.alloc(5);
    blockHeader[0] = isFinal; // BFINAL=isFinal, BTYPE=00
    blockHeader.writeUInt16LE(chunkSize & 0xffff, 1);
    blockHeader.writeUInt16LE((~chunkSize) & 0xffff, 3);
    blocks.push(blockHeader, data.slice(offset, offset + chunkSize));
    offset += chunkSize;
  }

  const compressed = Buffer.concat(blocks);

  // Zlib wrapper
  const zlibHeader = Buffer.from([ZLIB_CMF, ZLIB_FLG]);
  const adlerBuf = Buffer.alloc(4);
  adlerBuf.writeUInt32BE(adler32, 0);

  return Buffer.concat([zlibHeader, compressed, adlerBuf]);
}

function adler32Checksum(data) {
  let a = 1, b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// --- Main ---
const sizes = [192, 512];
const outDir = new URL('../public/', import.meta.url);

for (const size of sizes) {
  const png = createPNG(size, size);
  writeFileSync(new URL(`pwa-${size}x${size}.png`, outDir), png);
  console.log(`Generated public/pwa-${size}x${size}.png`);
}

console.log('Done!');
