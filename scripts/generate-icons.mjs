import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "..", "public");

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

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sdRoundedBox(px, py, bx, by, r) {
  const dx = Math.abs(px) - bx + r;
  const dy = Math.abs(py) - by + r;
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return out + inside - r;
}

function sdEllipse(px, py, cx, cy, rx, ry, angleRad) {
  const dx = px - cx;
  const dy = py - cy;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const ux = (dx * c + dy * s) / rx;
  const uy = (-dx * s + dy * c) / ry;
  return (Math.hypot(ux, uy) - 1) * Math.min(rx, ry);
}

function sdCapsule(px, py, ax, ay, bx, by, r) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}

function sdStar4(px, py, cx, cy, r) {
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  const d = (dx * 0.7 + dy * 0.7) - r * 0.35;
  const cross = Math.min(Math.max(dx - r * 0.22, dy - r), Math.max(dy - r * 0.22, dx - r));
  return Math.min(d, cross);
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const aa = 1.4 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized 0..1 coordinates
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;

      // Background rounded rect in [-0.5, 0.5]
      const boxDist = sdRoundedBox(u - 0.5, v - 0.5, 0.46, 0.46, 0.12);
      const bgAlpha = 1 - smoothstep(-aa, aa, boxDist);

      // Diagonal rich gradient (#4361ee -> #8338ec -> #ff5d73)
      const t = clamp(u * 0.65 + v * 0.55 - 0.1, 0, 1);
      let r, g, b;
      if (t < 0.55) {
        const k = t / 0.55;
        r = mix(67, 131, k);
        g = mix(97, 56, k);
        b = mix(238, 236, k);
      } else {
        const k = (t - 0.55) / 0.45;
        r = mix(131, 255, k);
        g = mix(56, 93, k);
        b = mix(236, 115, k);
      }

      // Soft inner glow circle
      const glowDist = Math.hypot(u - 0.42, v - 0.44);
      const glow = Math.max(0, 1 - glowDist * 1.9) * 0.16;
      r = clamp(r + glow * 255, 0, 255);
      g = clamp(g + glow * 255, 0, 255);
      b = clamp(b + glow * 255, 0, 255);

      // Musical eighth note in center
      const headDist = sdEllipse(u, v, 0.39, 0.68, 0.135, 0.098, -0.32);
      const stemDist = sdCapsule(u, v, 0.495, 0.65, 0.495, 0.25, 0.032);
      // Curved flag made of two overlapping capsules + arc
      const flag1 = sdCapsule(u, v, 0.495, 0.25, 0.67, 0.35, 0.036);
      const flag2 = sdCapsule(u, v, 0.67, 0.35, 0.62, 0.49, 0.026);
      const noteDist = Math.min(headDist, stemDist, flag1, flag2);
      const noteAlpha = 1 - smoothstep(-aa, aa, noteDist);

      // Gold star accent top-right
      const starDist = sdStar4(u, v, 0.76, 0.24, 0.07);
      const starAlpha = 1 - smoothstep(-aa, aa, starDist);

      // Subtle small dot top-left
      const dotDist = Math.hypot(u - 0.24, v - 0.27) - 0.026;
      const dotAlpha = (1 - smoothstep(-aa, aa, dotDist)) * 0.65;

      // Composite white dot
      r = mix(r, 255, dotAlpha);
      g = mix(g, 255, dotAlpha);
      b = mix(b, 255, dotAlpha);

      // Composite gold star (#ffd34d)
      r = mix(r, 255, starAlpha);
      g = mix(g, 211, starAlpha);
      b = mix(b, 77, starAlpha);

      // Composite white note
      r = mix(r, 255, noteAlpha);
      g = mix(g, 255, noteAlpha);
      b = mix(b, 255, noteAlpha);

      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(r);
      buf[idx + 1] = Math.round(g);
      buf[idx + 2] = Math.round(b);
      buf[idx + 3] = Math.round(bgAlpha * 255);
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(publicDir, { recursive: true });
const targets = [
  { file: "pwa-192x192.png", size: 192 },
  { file: "pwa-512x512.png", size: 512 },
  { file: "apple-touch-icon.png", size: 180 }
];

for (const t of targets) {
  const outPath = path.join(publicDir, t.file);
  const png = renderIcon(t.size);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${t.file} (${png.length} bytes)`);
}
