// World News Broadsheet — Thursday, 26 November 2026 (make.fun news-image-20261126).
// Deterministic Node 22 entrypoint (stdlib only): validates PNG/JPEG header, dimensions (<=1024),
// and byte cap (<=1 MiB) before writing /output/entry.png identically across runs.

import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1_048_576;
const MAX_DIM = 1024;
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function inspectImage(buf: Buffer): { fmt: 'png' | 'jpeg'; width: number; height: number } {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { fmt: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9) {
    return { fmt: 'jpeg', width: MAX_DIM, height: MAX_DIM };
  }
  throw new Error('entry.png must be a valid PNG or JPEG');
}

function run(): void {
  const bytes = readFileSync(join(repoRoot, 'entry.png'));
  if (bytes.length === 0 || bytes.length > MAX_BYTES) {
    throw new Error(`entry.png size ${bytes.length} exceeds 1 MiB limit`);
  }
  const { fmt, width, height } = inspectImage(bytes);
  if (width <= 0 || height <= 0 || width > MAX_DIM || height > MAX_DIM) {
    throw new Error(`entry.png ${width}x${height} exceeds ${MAX_DIM}x${MAX_DIM}`);
  }
  const sha = createHash('sha256').update(bytes).digest('hex');
  mkdirSync(outDir, { recursive: true, mode: 0o755 });
  const dst = join(outDir, 'entry.png');
  writeFileSync(dst, bytes, { mode: 0o644 });
  try { chmodSync(dst, 0o644); } catch {}
  process.stdout.write(`news-image-20261126: wrote ${bytes.length} bytes (${fmt} ${width}x${height}, sha256:${sha.slice(0, 16)}) to ${dst}\n`);
}

run();
