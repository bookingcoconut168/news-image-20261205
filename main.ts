import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The image lives next to this program; locate it from this file's own path.
const folder = dirname(fileURLToPath(import.meta.url));
const png = readFileSync(join(folder, "entry.png"));

// PNG magic bytes: 137 80 78 71 13 10 26 10.
const magic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (png.length < 8 || !png.subarray(0, 8).equals(magic)) {
  throw new Error("entry.png does not start with the PNG signature");
}

// The first chunk must be IHDR: a 4-byte length of 13, the letters IHDR,
// then width and height as 4-byte big-endian numbers.
if (png.length < 33) {
  throw new Error("entry.png is too short to contain an IHDR chunk");
}
if (png.readUInt32BE(8) !== 13 || png.toString("latin1", 12, 16) !== "IHDR") {
  throw new Error("entry.png has no IHDR chunk first");
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width > 1024 || height > 1024) {
  throw new Error(`entry.png is ${width}x${height}, over the 1024x1024 limit`);
}
if (png.length > 1024 * 1024) {
  throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB limit`);
}

// The file must end with the IEND chunk: zero length, the letters IEND,
// and its fixed CRC.
const iend = Buffer.concat([
  Buffer.from([0, 0, 0, 0]),
  Buffer.from("IEND", "latin1"),
  Buffer.from([0xae, 0x42, 0x60, 0x82]),
]);
if (!png.subarray(png.length - 12).equals(iend)) {
  throw new Error("entry.png does not end with an IEND chunk");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, "entry.png");
writeFileSync(outPath, png);
console.log(`OK ${outPath} ${width}x${height} ${png.length} bytes`);
