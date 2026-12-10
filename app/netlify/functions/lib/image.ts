// Magic-byte checks and JPEG metadata stripping. Pure functions, no I/O, nothing is written anywhere.
import type { ImageMediaType } from "./types.js";

export const ALLOWED_MEDIA_TYPES: readonly ImageMediaType[] = ["image/jpeg", "image/png", "image/webp"];

export function sniffImageType(b: Uint8Array): ImageMediaType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (
    b.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)
  )
    return "image/png";
  if (
    b.length >= 12 &&
    String.fromCharCode(b[0]!, b[1]!, b[2]!, b[3]!) === "RIFF" &&
    String.fromCharCode(b[8]!, b[9]!, b[10]!, b[11]!) === "WEBP"
  )
    return "image/webp";
  return null;
}

/**
 * Defense in depth for PD §3 (the device already re-encodes through canvas). Walks JPEG segments up to
 * the start-of-scan and drops APP1 (EXIF/XMP), APP13 (IPTC) and COM (free text). Returns null if the
 * header structure is malformed, which also rejects polyglots that hide payloads in odd headers.
 * PNG `eXIf` and WebP `EXIF` chunks are NOT stripped here: owner/ai-pipeline decision pending (see report).
 */
export function stripJpegMetadata(b: Uint8Array): Uint8Array | null {
  if (!(b[0] === 0xff && b[1] === 0xd8)) return null;
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    while (b[i] === 0xff && i < b.length) i++; // fill bytes
    const marker = b[i];
    if (marker === undefined) return null;
    i++;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue; // no length
    if (marker === 0xd9) {
      parts.push(Uint8Array.of(0xff, 0xd9));
      return concat(parts);
    }
    if (i + 2 > b.length) return null;
    const len = (b[i]! << 8) | b[i + 1]!;
    if (len < 2 || i + len > b.length) return null;
    const segStart = i - 2;
    if (marker === 0xda) {
      // Start of scan: entropy-coded data follows to the end of file; keep it verbatim.
      parts.push(b.subarray(segStart));
      return concat(parts);
    }
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) parts.push(b.subarray(segStart, i + len));
    i += len;
  }
  return null; // never reached SOS
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
