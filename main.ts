// news-image-20261205 entry: copies the front-page image to the output dir.
// Node 22, stdlib only. Deterministic: same input bytes -> same output bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
const out = join(outDir, "entry.png");

const buf = readFileSync(src);

// Validate before writing: PNG signature + IHDR dimensions (<= 1024 px).
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!buf.subarray(0, 8).equals(PNG_SIG)) throw new Error("entry.png is not a PNG");
if (buf.toString("ascii", 12, 16) !== "IHDR") throw new Error("entry.png has no IHDR chunk");
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
if (width > 1024 || height > 1024) throw new Error(`image too large: ${width}x${height}`);
if (buf.length > 1048576) throw new Error(`image over 1 MiB: ${buf.length} bytes`);
// Whole-file check: must end with the IEND chunk (12 bytes: length 0, "IEND", CRC).
const IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (!buf.subarray(buf.length - 12).equals(IEND)) throw new Error("entry.png does not end with IEND");

mkdirSync(outDir, { recursive: true });
writeFileSync(out, buf);
console.log(`OK ${out} (${width}x${height}, ${buf.length} bytes)`);
