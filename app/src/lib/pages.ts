// Pure helpers for the page list (S5). Photos exist only in this in-memory array.
import type { PreparedImage } from "./image-prep";

export interface Page {
  id: number;
  image: PreparedImage;
}

/** Swap page i with its neighbour (dir -1 earlier, +1 later). Out-of-range moves return the list unchanged. */
export function movePage<T>(pages: readonly T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  const out = [...pages];
  if (i < 0 || i >= out.length || j < 0 || j >= out.length) return out;
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

export const previewSrc = (p: PreparedImage): string => `data:${p.media_type};base64,${p.data}`;
