import { BINARY_EXTS } from '../config/types.js';

// magic bytes for common binary formats
const SIGNATURES: number[][] = [
  [0x89, 0x50, 0x4e, 0x47],       // PNG
  [0xff, 0xd8, 0xff],              // JPEG
  [0x47, 0x49, 0x46, 0x38],       // GIF
  [0x50, 0x4b, 0x03, 0x04],       // ZIP/JAR
  [0x1f, 0x8b],                    // GZIP
  [0x7f, 0x45, 0x4c, 0x46],       // ELF
  [0x4d, 0x5a],                    // PE/EXE
  [0x00, 0x61, 0x73, 0x6d],       // WASM
  [0x25, 0x50, 0x44, 0x46],       // PDF
  [0xfd, 0x37, 0x7a, 0x58],       // XZ
  [0x52, 0x61, 0x72, 0x21],       // RAR
];

export function isBinaryExt(path: string): boolean {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return BINARY_EXTS.has(ext);
}

export async function isBinaryContent(path: string): Promise<boolean> {
  try {
    const { createReadStream } = await import('node:fs');
    const buf = Buffer.alloc(8192);

    return new Promise((resolve) => {
      const stream = createReadStream(path, { start: 0, end: 8191 });
      let n = 0;

      stream.on('data', (chunk: Buffer | string) => {
        const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        b.copy(buf, n);
        n += b.length;
      });

      stream.on('end', () => {
        // null byte = binary
        for (let i = 0; i < n; i++) {
          if (buf[i] === 0x00) return resolve(true);
        }
        // check magic bytes
        for (const sig of SIGNATURES) {
          if (n >= sig.length && sig.every((b, i) => buf[i] === b)) {
            return resolve(true);
          }
        }
        resolve(false);
      });

      stream.on('error', () => resolve(false));
    });
  } catch {
    return false;
  }
}

export async function isBinary(path: string): Promise<boolean> {
  return isBinaryExt(path) || isBinaryContent(path);
}
