import { describe, expect, test } from "bun:test";
import {
  applyTemplate,
  applyTool,
  createImages,
  restyleImages,
  uploadImage,
} from "../src/client.ts";
import { redirect, stubBing } from "./stub-bing.ts";

const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

describe("createImages validation", () => {
  test("rejects a blank prompt", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("   ", { cookie: "valid_cookie" }),
    ).rejects.toThrow("Prompt must be a non-empty string");
    expect(requests).toEqual([]);
  });

  test("rejects a prompt that is not a string", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages(5 as never, { cookie: "valid_cookie" }),
    ).rejects.toThrow("Prompt must be a non-empty string");
    expect(requests).toEqual([]);
  });

  test("rejects a blank cookie", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("test prompt", { cookie: "   " }),
    ).rejects.toThrow("options.cookie is required");
    expect(requests).toEqual([]);
  });

  test("rejects missing options", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("test prompt", undefined as never),
    ).rejects.toThrow("options.cookie is required");
    expect(requests).toEqual([]);
  });

  test.each([
    ["NaN", Number.NaN],
    ["a negative number", -1],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["a string", "100"],
  ])("rejects a timeout that is %s", async (_case, value) => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("test prompt", {
        cookie: "valid_cookie",
        timeouts: { pollingMs: value as never },
      }),
    ).rejects.toThrow(
      "options.timeouts.pollingMs must be a finite number of 0 or more",
    );
    expect(requests).toEqual([]);
  });

  test("rejects non-object timeouts", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("test prompt", {
        cookie: "valid_cookie",
        timeouts: null as never,
      }),
    ).rejects.toThrow("options.timeouts must be an object");
    expect(requests).toEqual([]);
  });

  test.each([
    [
      "model",
      { model: "bogus" },
      "options.model must be one of: mai, dalle3, gpt4o",
    ],
    [
      "model on the prototype",
      { model: "toString" },
      "options.model must be one of",
    ],
    [
      "aspectRatio",
      { aspectRatio: "wide" },
      "options.aspectRatio must be one of: square, landscape, portrait",
    ],
    ["watermark", { watermark: "no" }, "options.watermark must be a boolean"],
    ["empty image bytes", { image: new Uint8Array(0) }, "must not be empty"],
    [
      "local file path string",
      { image: "./sample.png" },
      "options.image string must be a data:image/...;base64,... URI or a Bing image URL",
    ],
    [
      "both bcid and thid",
      { image: { bcid: "b1", thid: "OIG1.a" } },
      "cannot specify both bcid and thid",
    ],
    [
      "blank bcid",
      { image: { bcid: "  " } },
      "bcid must be a non-empty string",
    ],
    ["blank thid", { image: { thid: "" } }, "thid must be a non-empty string"],
  ])("rejects invalid %s before any request", async (_case, extra, message) => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      createImages("test", { cookie: "valid_cookie", ...extra } as never),
    ).rejects.toThrow(message);
    expect(requests).toEqual([]);
  });
});

describe("uploadImage validation", () => {
  test.each([
    ["empty Uint8Array", new Uint8Array(0), "image must not be empty"],
    ["empty ArrayBuffer", new ArrayBuffer(0), "image must not be empty"],
    ["empty Blob", new Blob([]), "image must not be empty"],
    [
      "non-image data URI",
      "data:text/plain;base64,YWJj",
      "image string must be a data:image/...;base64,... URI",
    ],
    [
      "Bing URL instead of binary data",
      "https://www.bing.com/th/id/OIG1.x?pid=ImgGn",
      "image string must be a data:image/...;base64,... URI",
    ],
    [
      "number",
      42,
      "image must be a Uint8Array, ArrayBuffer, Blob, or data:image/...;base64,... URI",
    ],
  ])("rejects %s before any request", async (_case, input, message) => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      uploadImage(input as never, { cookie: "valid_cookie" }),
    ).rejects.toThrow(message);
    expect(requests).toEqual([]);
  });

  test("rejects missing cookie", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(uploadImage(sampleBytes, { cookie: "" })).rejects.toThrow(
      "options.cookie is required",
    );
    expect(requests).toEqual([]);
  });
});

describe("applyTool, applyTemplate, and restyleImages validation", () => {
  test("applyTool rejects an unknown tool", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      applyTool("sharpen" as never, sampleBytes, { cookie: "valid_cookie" }),
    ).rejects.toThrow("tool must be one of: background-remover");
    expect(requests).toEqual([]);
  });

  test("applyTemplate rejects an unknown template", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      applyTemplate("unknown-style" as never, sampleBytes, {
        cookie: "valid_cookie",
      }),
    ).rejects.toThrow("template must be one of:");
    expect(requests).toEqual([]);
  });

  test("applyTemplate rejects a blank custom prompt", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      applyTemplate("built-with-bricks", sampleBytes, {
        cookie: "valid_cookie",
        prompt: "   ",
      }),
    ).rejects.toThrow("Prompt must be a non-empty string");
    expect(requests).toEqual([]);
  });

  test("restyleImages rejects a non-creation image", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      restyleImages({ bcid: "s123" } as never, "anime", {
        cookie: "valid_cookie",
      }),
    ).rejects.toThrow("image must be a Bing image URL or { thid }");
    expect(requests).toEqual([]);
  });

  test("restyleImages rejects an unknown style", async () => {
    const { requests } = stubBing(() => redirect("1-abc"));
    await expect(
      restyleImages({ thid: "OIG3.one" }, "cyberpunk" as never, {
        cookie: "valid_cookie",
      }),
    ).rejects.toThrow("style must be one of: photoreal, anime");
    expect(requests).toEqual([]);
  });
});
