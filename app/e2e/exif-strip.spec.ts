// C5: a JPEG carrying EXIF GPS must reach /extract with no APP1/Exif segment and no GPS IFD (photos' location never leaves the device).
// Same mocked NDJSON pattern as happy-path.spec.ts; the request body is captured, not forwarded.
import { expect, test, type Page } from "@playwright/test";

const nd = (...lines: unknown[]) => lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
const EMPTY_MENU = {
  schema_version: "1.1", status: "ok", status_reason: null, menu_language: "en", cuisine_guess: [], currency: "USD",
  menu_allergen_notices: [], sections: [],
};

async function makeJpeg(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 120; c.height = 160;
    const g = c.getContext("2d") as CanvasRenderingContext2D;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 120, 160);
    g.fillStyle = "#000"; g.font = "14px sans-serif"; g.fillText("Pad Thai 10", 8, 40);
    return c.toDataURL("image/jpeg", 0.8).split(",")[1] ?? "";
  });
  return Buffer.from(b64, "base64");
}

/** Insert an APP1 "Exif\0\0" segment (little-endian TIFF, IFD0 -> GPSInfo IFD with LatitudeRef + Latitude) right after SOI. */
function withExifGps(jpeg: Buffer): Buffer {
  const tiff = Buffer.alloc(80);
  tiff.write("II", 0, "ascii"); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8); // IFD0: 1 entry
  tiff.writeUInt16LE(0x8825, 10); tiff.writeUInt16LE(4, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt32LE(26, 18); // GPSInfo -> offset 26
  tiff.writeUInt32LE(0, 22); // no next IFD
  tiff.writeUInt16LE(2, 26); // GPS IFD: 2 entries
  tiff.writeUInt16LE(0x0001, 28); tiff.writeUInt16LE(2, 30); tiff.writeUInt32LE(2, 32); tiff.write("N\0", 36, "ascii"); // GPSLatitudeRef
  tiff.writeUInt16LE(0x0002, 40); tiff.writeUInt16LE(5, 42); tiff.writeUInt32LE(3, 44); tiff.writeUInt32LE(56, 48); // GPSLatitude -> offset 56
  tiff.writeUInt32LE(0, 52);
  [48, 51, 30].forEach((deg, n) => { tiff.writeUInt32LE(deg, 56 + n * 8); tiff.writeUInt32LE(1, 60 + n * 8); }); // 48/1, 51/1, 30/1
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const seg = Buffer.concat([Buffer.from([0xff, 0xe1]), Buffer.from([(payload.length + 2) >> 8, (payload.length + 2) & 0xff]), payload]);
  expect(jpeg.subarray(0, 2).equals(Buffer.from([0xff, 0xd8]))).toBe(true);
  return Buffer.concat([jpeg.subarray(0, 2), seg, jpeg.subarray(2)]);
}

/** Walk JPEG marker segments up to SOS; return each segment's marker and payload. */
function segments(jpeg: Buffer): { marker: number; data: Buffer }[] {
  const out: { marker: number; data: Buffer }[] = [];
  let i = 2;
  while (i + 4 <= jpeg.length && jpeg[i] === 0xff) {
    const marker = jpeg[i + 1] as number;
    if (marker === 0xda) break;
    const len = jpeg.readUInt16BE(i + 2);
    out.push({ marker, data: jpeg.subarray(i + 4, i + 2 + len) });
    i += 2 + len;
  }
  return out;
}
const hasExif = (j: Buffer) => segments(j).some((s) => s.marker === 0xe1 && s.data.subarray(0, 6).equals(Buffer.from("Exif\0\0", "binary")));

test("EXIF GPS is stripped before /extract", async ({ page }) => {
  const bodies: { images: { media_type: string; data: string }[] }[] = [];
  await page.route("**/.netlify/functions/extract", (r) => {
    bodies.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, contentType: "application/x-ndjson", body: nd({ type: "progress" }, { type: "menu", menu: EMPTY_MENU }) });
  });
  await page.route("**/.netlify/functions/enrich", (r) => r.fulfill({ status: 200, contentType: "application/x-ndjson", body: nd({ type: "meta", meta: { model: "claude-opus-5-5", status: "ok" } }) }));
  await page.goto("/");

  const input = withExifGps(await makeJpeg(page));
  expect(hasExif(input), "test input must carry APP1 Exif").toBe(true);
  expect(input.includes(Buffer.from([0x25, 0x88])), "test input must carry the GPSInfo tag").toBe(true);

  await page.getByRole("button", { name: "I understand, continue" }).click();
  await page.getByText("Peanuts", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByTestId("gallery-input").setInputFiles({ name: "menu.jpg", mimeType: "image/jpeg", buffer: input });
  await page.getByRole("button", { name: "Read menu" }).click();
  await expect.poll(() => bodies.length).toBeGreaterThan(0);

  const images = bodies[0]?.images ?? [];
  expect(images.length).toBeGreaterThan(0);
  for (const img of images) {
    const bytes = Buffer.from(img.data, "base64");
    expect(bytes.subarray(0, 2).equals(Buffer.from([0xff, 0xd8])), "decoded image is a JPEG").toBe(true);
    expect(hasExif(bytes), "no APP1 Exif segment").toBe(false);
    expect(segments(bytes).some((s) => s.marker === 0xe1), "no APP1 segment at all").toBe(false);
    expect(bytes.includes(Buffer.from("Exif\0\0", "binary")), "no Exif marker bytes anywhere").toBe(false);
    expect(bytes.includes(Buffer.from("GPS", "ascii")), "no GPS text").toBe(false);
  }
});
