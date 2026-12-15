import { describe, expect, test } from "bun:test";
import { parsePollResponse } from "../src/image/parse.ts";

describe("parsePollResponse", () => {
  test.each([
    ["empty body", ""],
    ["whitespace body", "   \n "],
    ["status 0 pending", JSON.stringify({ status: 0, pollingEventId: "e1" })],
    [
      "status 1 in progress",
      JSON.stringify({ status: 1, records: [{ mediaItems: [] }] }),
    ],
  ])("returns undefined for %s", (_label, body) => {
    expect(parsePollResponse(body)).toBeUndefined();
  });

  test("extracts normalized URLs and thids on status 2", () => {
    const body = JSON.stringify({
      status: 2,
      records: [
        {
          requestId: "1-abc",
          requestStatus: 2,
          mediaItems: [
            {
              thid: "OIG3.first.1",
              src: "https://tse1.mm.bing.net/th/id/OIG3.first.1?w=1248&h=832&qlt=70&pid=ImgGn",
            },
            {
              src: "/th/id/OIG3.second",
            },
            {
              thid: "OIG3.first.1",
              src: "https://www.bing.com/th/id/OIG3.first.1?pid=ImgGn",
            },
          ],
        },
      ],
    });

    expect(parsePollResponse(body)).toEqual([
      {
        url: "https://www.bing.com/th/id/OIG3.first.1?pid=ImgGn",
        thid: "OIG3.first.1",
      },
      {
        url: "https://www.bing.com/th/id/OIG3.second?pid=ImgGn",
        thid: "OIG3.second",
      },
    ]);
  });

  test("filters out .svg, .js, and non-Bing media items", () => {
    const body = JSON.stringify({
      status: 2,
      records: [
        {
          mediaItems: [
            { src: "https://www.bing.com/th/id/icon.svg" },
            { src: "https://www.bing.com/th/id/bundle.br.js?pid=ImgGn" },
            { src: "https://evil.example/th/id/OIG3.fake?pid=ImgGn" },
            { src: "https://tse2.mm.bing.net/th/id/OIG3.valid?pid=ImgGn" },
          ],
        },
      ],
    });

    expect(parsePollResponse(body)).toEqual([
      {
        url: "https://www.bing.com/th/id/OIG3.valid?pid=ImgGn",
        thid: "OIG3.valid",
      },
    ]);
  });

  test("throws when status 2 carries no valid images", () => {
    const body = JSON.stringify({
      status: 2,
      records: [{ mediaItems: [{ src: "https://www.bing.com/th/id/x.svg" }] }],
    });

    expect(() => parsePollResponse(body)).toThrow(
      "No images found in response",
    );
  });

  test.each([
    [
      "explicit errorMessage",
      { errorMessage: "blocked prompt" },
      "Bing error: blocked prompt",
    ],
    [
      "backend timeout status 6",
      { status: 6, errorScenario: 4 },
      "Bing error: generation timed out on Bing",
    ],
    [
      "vague prompt scenario",
      { status: 3, errorScenario: 3 },
      "Bing error: prompt is too vague",
    ],
    [
      "rate limit scenario",
      { status: 3, errorScenario: 6 },
      "Bing error: rate limit reached",
    ],
    [
      "blocked by model scenario",
      { status: 3, errorScenario: 16 },
      "Bing error: blocked by model",
    ],
    [
      "unknown status code without scenario",
      { status: 99 },
      "Bing error: request failed with status 99",
    ],
  ])("throws on %s", (_label, payload, expected) => {
    expect(() => parsePollResponse(JSON.stringify(payload))).toThrow(expected);
  });

  test("throws on non-JSON responses", () => {
    expect(() => parsePollResponse("<html>error</html>")).toThrow(
      "Unexpected response from Bing: <html>error</html>",
    );
  });

  test("throws on JSON without status or errorMessage", () => {
    expect(() => parsePollResponse(JSON.stringify({ foo: "bar" }))).toThrow(
      "Unexpected JSON response from Bing",
    );
  });
});
