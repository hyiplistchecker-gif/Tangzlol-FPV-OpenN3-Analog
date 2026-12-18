// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: a tiny PNG writer (RGB, no dependencies) so the PC renderer's PPM screens can be viewed
// and shown. Node's zlib does the compression; this adds the PNG chunks and CRCs.
import zlib from "node:zlib";

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typed = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed), 0);
  return Buffer.concat([len, typed, crc]);
}

/** RGB pixels (width*height*3 bytes) to a PNG buffer. */
export function encodePng(width, height, rgb) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0)
    throw new Error("encodePng: width and height must be positive integers");
  if (rgb.length !== width * height * 3) throw new Error("encodePng: rgb length does not match width*height*3");
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // 8 bits per channel
  ihdr[9] = 2;   // colour type 2 = truecolour RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;   // filter: none
    rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** a binary PPM (P6) buffer to a PNG buffer. */
export function ppmToPng(ppm) {
  // header: "P6\n<w> <h>\n<max>\n" then raw RGB
  let i = 0;
  const token = () => {
    while (ppm[i] === 0x20 || ppm[i] === 0x0a || ppm[i] === 0x0d || ppm[i] === 0x09) i++;
    const start = i;
    while (i < ppm.length && ppm[i] !== 0x20 && ppm[i] !== 0x0a && ppm[i] !== 0x0d && ppm[i] !== 0x09) i++;
    return ppm.toString("latin1", start, i);
  };
  if (token() !== "P6") throw new Error("not a P6 PPM");
  const width = Number(token()), height = Number(token()), max = Number(token());
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0)
    throw new Error("PPM width/height must be positive integers");
  if (max !== 255) throw new Error("PPM maxval must be 255");
  const ws = ppm[i];
  if (ws !== 0x20 && ws !== 0x0a && ws !== 0x0d && ws !== 0x09) throw new Error("PPM: expected whitespace after maxval");
  i++;   // the single whitespace after maxval
  const rgb = ppm.subarray(i, i + width * height * 3);
  if (rgb.length !== width * height * 3) throw new Error("PPM body is the wrong size");
  return encodePng(width, height, rgb);
}
