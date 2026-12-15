import { crc32, deflateSync } from "node:zlib";
import { describe, expect, test } from "bun:test";
import {
  applyTemplate,
  applyTool,
  createImages,
  restyleImages,
  uploadImage,
} from "../src/client.ts";

const cookie = process.env["BING_COOKIE"];
const shouldRun = Boolean(cookie);

/** Builds a valid 256x256 RGB PNG sample image (red circle on white background). */
function createSamplePng(size = 256): Uint8Array {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function chunk(type: string, data: Buffer): Buffer {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, checksum]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const stride = 1 + size * 3;
  const raw = Buffer.alloc(size * stride);
  const radiusSq = (size * 0.3) ** 2;
  const center = size / 2;

  for (let y = 0; y < size; y++) {
    const row = y * stride;
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const inside = (x - center) ** 2 + (y - center) ** 2 <= radiusSq;
      const px = row + 1 + x * 3;
      raw[px] = inside ? 220 : 255;
      raw[px + 1] = inside ? 38 : 255;
      raw[px + 2] = inside ? 38 : 255;
    }
  }

  return new Uint8Array(
    Buffer.concat([
      signature,
      chunk("IHDR", ihdr),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

describe.skipIf(!shouldRun)("integration: Bing Image Creator API", () => {
  test(
    "creates images, restyles a creation, and verifies image URLs",
    async () => {
      if (!cookie) throw new Error("BING_COOKIE not set");

      const results = await createImages("a small blue paper boat on water", {
        cookie,
        aspectRatio: "landscape",
        watermark: false,
        timeouts: { pollingMs: 2_000 },
      });

      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results.length).toBeLessThanOrEqual(4);

      for (const result of results) {
        expect(result.url).toMatch(
          /^https:\/\/(www|th)\.bing\.com\/th\/id\/.+\?pid=ImgGn$/,
        );
        expect(result.thid.length).toBeGreaterThan(4);
        expect(result.suggestedFilename).toMatch(
          /^a-small-blue-paper-boat-on-water_\d+\.jpg$/,
        );

        const response = await fetch(result.url, { method: "HEAD" });
        expect(response.ok).toBe(true);
        expect(response.headers.get("content-type")).toContain("image");
      }

      const first = results[0];
      if (!first) throw new Error("expected at least one image");

      const restyled = await restyleImages(first, "sketch", {
        cookie,
        aspectRatio: "landscape",
        timeouts: { pollingMs: 2_000 },
      });
      expect(restyled.length).toBeGreaterThan(0);
      expect(restyled[0]?.suggestedFilename).toBe("sketch_0.jpg");
    },
    { timeout: 180_000 },
  );

  test(
    "uploads a sample image and edits it with prompts, tools, and templates",
    async () => {
      if (!cookie) throw new Error("BING_COOKIE not set");

      const samplePng = createSamplePng();
      const uploaded = await uploadImage(samplePng, { cookie });
      expect(uploaded.bcid.length).toBeGreaterThan(4);

      const [edited, removedBg, bricked] = await Promise.all([
        createImages("turn the red circle into a glossy golden sphere", {
          cookie,
          image: uploaded,
          watermark: false,
          timeouts: { pollingMs: 2_000 },
        }),
        applyTool("background-remover", uploaded, {
          cookie,
          watermark: false,
          timeouts: { pollingMs: 2_000 },
        }),
        applyTemplate("built-with-bricks", uploaded, {
          cookie,
          watermark: false,
          timeouts: { pollingMs: 2_000 },
        }),
      ]);

      expect(edited.length).toBeGreaterThan(0);
      expect(removedBg.length).toBeGreaterThan(0);
      expect(removedBg[0]?.suggestedFilename).toBe("background-remover_0.jpg");
      expect(bricked.length).toBeGreaterThan(0);
      expect(bricked[0]?.suggestedFilename).toBe("built-with-bricks_0.jpg");
    },
    { timeout: 240_000 },
  );
});
