// On-device image prep: decode (applying EXIF orientation), downscale, re-encode as JPEG through a canvas.
// The canvas re-encode drops EXIF/GPS/XMP. Photos live in memory only; nothing here touches storage.
import { MAX_EXTRACT_BODY_BYTES, MAX_IMAGES, MAX_IMAGE_BYTES } from "../../netlify/functions/lib/config";

/** Long-edge target (docs/04, react-pwa-camera skill). */
export const MAX_LONG_EDGE = 1600;
/**
 * Per-page byte cap. The server allows 5 MiB per image but only ~5.9 MB for the whole request body,
 * and base64 adds 4/3, so 3 pages must each stay under this to fit together.
 */
export const MAX_PAGE_BYTES = Math.min(MAX_IMAGE_BYTES, Math.floor(((MAX_EXTRACT_BODY_BYTES - 2_000) * 3) / 4 / MAX_IMAGES));
export const MAX_PAGES = MAX_IMAGES;
const QUALITIES = [0.8, 0.7, 0.6, 0.5];

export type PrepErrorCode = "not_image" | "decode_failed" | "too_large";
export class ImagePrepError extends Error {
  constructor(readonly code: PrepErrorCode, message: string) {
    super(message);
    this.name = "ImagePrepError";
  }
}

export interface PreparedImage {
  media_type: "image/jpeg";
  /** base64 without the data: prefix, ready for the /extract body. */
  data: string;
  width: number;
  height: number;
  bytes: number;
}

/** Scale (w,h) so the long edge is at most `max`; never upscales. */
export function fitWithin(w: number, h: number, max = MAX_LONG_EDGE): { width: number; height: number } {
  const long = Math.max(w, h);
  if (long <= max) return { width: w, height: h };
  const s = max / long;
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

/** Injectable browser primitives so the logic is testable without a real canvas. */
export interface PrepDeps {
  decode(file: Blob): Promise<{ width: number; height: number; draw: unknown; close?: () => void }>;
  encode(src: unknown, width: number, height: number, quality: number): Promise<Blob>;
}

export const browserDeps: PrepDeps = {
  async decode(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { width: bmp.width, height: bmp.height, draw: bmp, close: () => bmp.close() };
  },
  async encode(src, width, height, quality) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.fillStyle = "#fff"; // JPEG has no alpha
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(src as CanvasImageSource, 0, 0, width, height);
    return new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/jpeg", quality),
    );
  },
};

export function bytesToBase64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Decode, downscale to the long-edge limit, re-encode JPEG; lowers quality then size until under the page cap. */
export async function prepareImage(file: Blob, deps: PrepDeps = browserDeps): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) throw new ImagePrepError("not_image", "Not an image.");
  let img;
  try {
    img = await deps.decode(file);
  } catch {
    throw new ImagePrepError("decode_failed", "Could not read this image.");
  }
  try {
    let { width, height } = fitWithin(img.width, img.height);
    for (let shrink = 0; shrink < 3; shrink++) {
      for (const q of QUALITIES) {
        const blob = await deps.encode(img.draw, width, height, q);
        if (blob.size <= MAX_PAGE_BYTES) {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff))
            throw new ImagePrepError("decode_failed", "Encoder did not produce a JPEG.");
          return { media_type: "image/jpeg", data: bytesToBase64(bytes), width, height, bytes: bytes.length };
        }
      }
      ({ width, height } = fitWithin(width, height, Math.round(Math.max(width, height) * 0.8)));
    }
    throw new ImagePrepError("too_large", "Image is still too large after shrinking.");
  } finally {
    img.close?.();
  }
}
