import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";

const root = resolve(import.meta.dirname, "..");
const iconsDir = resolve(root, "public", "icons");
const sizes = [16, 32, 48, 128];

await mkdir(iconsDir, { recursive: true });

for (const size of sizes) {
  const pngBuffer = createIconPng(size);
  await writeFile(resolve(iconsDir, `icon-${size}.png`), pngBuffer);
}

function createIconPng(size) {
  const pixels = new Uint8Array(size * size * 4);

  fillRoundedRect(pixels, size, 0, 0, size, size, Math.max(2, Math.round(size * 0.22)), [248, 242, 230, 255]);

  fillRoundedRect(
    pixels,
    size,
    Math.round(size * 0.16),
    Math.round(size * 0.18),
    Math.round(size * 0.54),
    Math.round(size * 0.48),
    Math.max(2, Math.round(size * 0.09)),
    [15, 118, 110, 255]
  );

  fillRoundedRect(
    pixels,
    size,
    Math.round(size * 0.28),
    Math.round(size * 0.32),
    Math.round(size * 0.56),
    Math.round(size * 0.44),
    Math.max(2, Math.round(size * 0.1)),
    [23, 33, 45, 255]
  );

  drawLines(pixels, size, Math.round(size * 0.36), Math.round(size * 0.43), Math.round(size * 0.36), [
    [Math.round(size * 0.08), [245, 237, 224, 255]],
    [Math.round(size * 0.16), [245, 237, 224, 255]],
    [Math.round(size * 0.24), [245, 237, 224, 255]]
  ]);

  fillCircle(
    pixels,
    size,
    Math.round(size * 0.7),
    Math.round(size * 0.34),
    Math.max(2, Math.round(size * 0.1)),
    [185, 28, 28, 255]
  );

  drawCross(
    pixels,
    size,
    Math.round(size * 0.7),
    Math.round(size * 0.34),
    Math.max(1, Math.round(size * 0.04)),
    Math.max(2, Math.round(size * 0.06)),
    [255, 250, 241, 255]
  );

  return encodePng(size, size, pixels);
}

function drawLines(pixels, size, x, y, width, lines) {
  const height = Math.max(1, Math.round(size * 0.02));

  for (const [offset, color] of lines) {
    fillRoundedRect(pixels, size, x, y + offset, width, height, height, color);
  }
}

function drawCross(pixels, size, centerX, centerY, halfLength, thickness, color) {
  for (let delta = -halfLength; delta <= halfLength; delta += 1) {
    fillRoundedRect(
      pixels,
      size,
      centerX + delta - Math.floor(thickness / 2),
      centerY + delta - Math.floor(thickness / 2),
      thickness,
      thickness,
      Math.floor(thickness / 2),
      color
    );
    fillRoundedRect(
      pixels,
      size,
      centerX + delta - Math.floor(thickness / 2),
      centerY - delta - Math.floor(thickness / 2),
      thickness,
      thickness,
      Math.floor(thickness / 2),
      color
    );
  }
}

function fillCircle(pixels, size, centerX, centerY, radius, color) {
  for (let y = centerY - radius; y <= centerY + radius; y += 1) {
    for (let x = centerX - radius; x <= centerX + radius; x += 1) {
      if (!isInBounds(size, x, y)) {
        continue;
      }

      const dx = x - centerX;
      const dy = y - centerY;

      if (dx * dx + dy * dy <= radius * radius) {
        setPixel(pixels, size, x, y, color);
      }
    }
  }
}

function fillRoundedRect(pixels, size, x, y, width, height, radius, color) {
  const xEnd = x + width;
  const yEnd = y + height;
  const limitedRadius = Math.max(0, Math.min(radius, Math.floor(Math.min(width, height) / 2)));

  for (let py = y; py < yEnd; py += 1) {
    for (let px = x; px < xEnd; px += 1) {
      if (!isInBounds(size, px, py)) {
        continue;
      }

      const insideX = px >= x + limitedRadius && px < xEnd - limitedRadius;
      const insideY = py >= y + limitedRadius && py < yEnd - limitedRadius;

      if (insideX || insideY) {
        setPixel(pixels, size, px, py, color);
        continue;
      }

      const cornerX = px < x + limitedRadius ? x + limitedRadius : xEnd - limitedRadius - 1;
      const cornerY = py < y + limitedRadius ? y + limitedRadius : yEnd - limitedRadius - 1;
      const dx = px - cornerX;
      const dy = py - cornerY;

      if (dx * dx + dy * dy <= limitedRadius * limitedRadius) {
        setPixel(pixels, size, px, py, color);
      }
    }
  }
}

function isInBounds(size, x, y) {
  return x >= 0 && y >= 0 && x < size && y < size;
}

function setPixel(pixels, size, x, y, [r, g, b, a]) {
  const index = (y * size + x) * 4;
  pixels[index] = r;
  pixels[index + 1] = g;
  pixels[index + 2] = b;
  pixels[index + 3] = a;
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    raw.set(pixels.subarray(y * stride, y * stride + stride), rowStart + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw);

  return Buffer.concat([signature, createChunk("IHDR", ihdr), createChunk("IDAT", compressed), createChunk("IEND", Buffer.alloc(0))]);
}

function createChunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buffer) {
  let crc = 0xffffffff;

  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];

    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}
