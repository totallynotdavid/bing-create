import { describe, expect, test } from "bun:test";
import {
  extractThidFromUrl,
  normalizeImageUrl,
  normalizeUrls,
} from "../src/image/url.ts";

const real = "https://tse1.mm.bing.net/th/id/OIG4.real?pid=ImgGn";
const realNormalized = "https://www.bing.com/th/id/OIG4.real?pid=ImgGn";

describe("normalizeUrls", () => {
  test.each([
    [
      "rewrites the CDN host, decodes entities and keeps only pid",
      [
        "https://tse3.mm.bing.net/th/id/OIG4.a?w=270&amp;h=270&amp;c=6&amp;r=0&amp;o=5&amp;pid=ImgGn",
      ],
      ["https://www.bing.com/th/id/OIG4.a?pid=ImgGn"],
    ],
    [
      "decodes the JSON escape of an ampersand",
      [`/th/id/OIG4.json?w=1${"\\"}${"u0026"}pid=ImgGn`],
      ["https://www.bing.com/th/id/OIG4.json?pid=ImgGn"],
    ],
    [
      "makes a relative URL absolute",
      ["/th/id/OIG4.relative?pid=ImgGn"],
      ["https://www.bing.com/th/id/OIG4.relative?pid=ImgGn"],
    ],
    [
      "preserves th.bing.com host and strips resize params",
      [
        "https://th.bing.com/th/id/OIG3.boat.5?w=1248&h=832&qlt=70&o=4&pid=ImgGn",
      ],
      ["https://th.bing.com/th/id/OIG3.boat.5?pid=ImgGn"],
    ],
    [
      "adds pid=ImgGn when missing",
      ["https://www.bing.com/th/id/OIG4.nopid"],
      ["https://www.bing.com/th/id/OIG4.nopid?pid=ImgGn"],
    ],
    ["removes duplicates", [real, real], [realNormalized]],
    [
      "drops .js and .svg files",
      [
        "https://r.bing.com/script.br.js",
        "https://www.bing.com/th/id/script.js",
        "/th/id/icon.SVG",
        real,
      ],
      [realNormalized],
    ],
    [
      "drops URLs outside https bing.com/th/id/",
      [
        "https://evilbing.com/th/id/OIG4.fake?pid=ImgGn",
        "https://www.bing.com/rp/OIG4.fake?pid=ImgGn",
        "http://www.bing.com/th/id/OIG4.plain",
        "/static/logo.png",
        real,
      ],
      [realNormalized],
    ],
  ])("%s", (_name, raw, expected) => {
    expect(normalizeUrls(raw)).toEqual(expected);
  });

  test("normalizeImageUrl returns null for non-image URLs", () => {
    expect(normalizeImageUrl("https://evil.example/th/id/OIG1.x")).toBeNull();
  });
});

describe("extractThidFromUrl", () => {
  test.each([
    [
      "https://www.bing.com/th/id/OIG3.c21c6FUrOUiXYejvqq.5?pid=ImgGn",
      "OIG3.c21c6FUrOUiXYejvqq.5",
    ],
    [
      "https://th.bing.com/th/id/OIG1.Oz_aq.98O9PECsxzw3KF?w=1248&h=832&pid=ImgGn",
      "OIG1.Oz_aq.98O9PECsxzw3KF",
    ],
    [
      "https://tse2.mm.bing.net/th/id/OIG2.ecGVfH_7wbU2rZCMYIHe?pid=ImgGn",
      "OIG2.ecGVfH_7wbU2rZCMYIHe",
    ],
    ["/th/id/OIG4.relative?pid=ImgGn", "OIG4.relative"],
    ["https://www.bing.com/th?id=OIG3.queryId&pid=ImgGn", "OIG3.queryId"],
  ])("extracts thid from %s", (input, expected) => {
    expect(extractThidFromUrl(input)).toBe(expected);
  });

  test.each([
    "https://evilbing.com/th/id/OIG3.fake?pid=ImgGn",
    "http://www.bing.com/th/id/OIG3.plain",
    "https://www.bing.com/th/id/icon.svg",
    "https://www.bing.com/th/id/script.js",
    "https://www.bing.com/th/id/",
    "https://www.bing.com/th/id/nested/segment",
    "./local-photo.png",
    "not a url",
  ])("returns null for %s", (input) => {
    expect(extractThidFromUrl(input)).toBeNull();
  });
});
