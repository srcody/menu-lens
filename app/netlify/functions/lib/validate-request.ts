// Boundary validation for function inputs. Unknown fields are rejected (zod .strict()).
import { z } from "zod";
import { DISH_ID_RE, MAX_ENRICH_DISHES } from "./request-limits.js";
import { validateMenu, type Menu } from "../../../shared/schema.js";
import { MAX_IMAGES, MAX_IMAGE_BYTES } from "./config.js";
import { ALLOWED_MEDIA_TYPES, sniffImageType, stripJpegMetadata } from "./image.js";
import type { ImageMediaType } from "./types.js";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

const LANG = z.string().regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/).max(20);
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_BASE64_CHARS = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4;

const imageEntry = z.object({ media_type: z.string(), data: z.string().min(1) }).strict();
const extractBody = z
  .object({ images: z.array(imageEntry).min(1).max(MAX_IMAGES), user_language: LANG })
  .strict();

export interface ValidImage {
  media_type: ImageMediaType;
  data: string; // base64 after metadata strip
}
export interface ExtractInput {
  images: ValidImage[];
  user_language: string;
}

export function parseExtractBody(raw: unknown): ExtractInput {
  const rawImages = (raw as { images?: unknown } | null)?.images;
  if (Array.isArray(rawImages) && rawImages.length > MAX_IMAGES)
    throw new HttpError(400, "too_many_images", `At most ${MAX_IMAGES} images.`);
  const p = extractBody.safeParse(raw);
  if (!p.success) throw new HttpError(400, "invalid_request", "Request body is not valid.");
  const images = p.data.images.map((img): ValidImage => {
    if (!(ALLOWED_MEDIA_TYPES as readonly string[]).includes(img.media_type))
      throw new HttpError(415, "unsupported_media_type", "Only JPEG, PNG or WebP images are accepted.");
    if (img.data.length > MAX_BASE64_CHARS) throw new HttpError(413, "image_too_large", "Image is too large.");
    if (img.data.length % 4 !== 0 || !BASE64.test(img.data))
      throw new HttpError(400, "invalid_request", "Request body is not valid.");
    const bytes = new Uint8Array(Buffer.from(img.data, "base64"));
    if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, "image_too_large", "Image is too large.");
    const sniffed = sniffImageType(bytes);
    if (sniffed === null || sniffed !== img.media_type)
      throw new HttpError(415, "unsupported_media_type", "Only JPEG, PNG or WebP images are accepted.");
    if (sniffed === "image/jpeg") {
      const stripped = stripJpegMetadata(bytes);
      if (stripped === null)
        throw new HttpError(415, "unsupported_media_type", "Only JPEG, PNG or WebP images are accepted.");
      return { media_type: sniffed, data: Buffer.from(stripped).toString("base64") };
    }
    return { media_type: sniffed, data: img.data };
  });
  return { images, user_language: p.data.user_language };
}

const enrichBody = z
  .object({
    user_language: LANG,
    menu: z.unknown(), // validated by the shared menu schema below
    batch_dish_ids: z.array(z.string().regex(DISH_ID_RE)).min(1).max(MAX_ENRICH_DISHES),
  })
  .strict(); // no profile, no allergen list: privacy rule, only rank/ask/card get them

export interface EnrichInput {
  user_language: string;
  menu: Menu;
  batch_dish_ids: string[];
}

export function parseEnrichBody(raw: unknown): EnrichInput {
  const bad = () => new HttpError(400, "invalid_request", "Request body is not valid.");
  const p = enrichBody.safeParse(raw);
  if (!p.success) throw bad();
  const m = validateMenu(p.data.menu);
  if (!m.ok || m.value.status !== "ok") throw bad();
  const ids = p.data.batch_dish_ids;
  const known = new Set(m.value.sections.flatMap((s) => s.dishes.map((d) => d.id)));
  if (new Set(ids).size !== ids.length || ids.some((id) => !known.has(id))) throw bad();
  return { user_language: p.data.user_language, menu: m.value, batch_dish_ids: ids };
}
