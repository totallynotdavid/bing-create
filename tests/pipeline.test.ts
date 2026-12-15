import { describe, expect, test } from "bun:test";
import {
  applyTemplate,
  applyTool,
  createImages,
  restyleImages,
  uploadImage,
} from "../src/client.ts";
import { pollResult, redirect, stalledBody, stubBing } from "./stub-bing.ts";

const cookie = "valid_cookie";
const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function stubImages(resultBody: () => string) {
  return stubBing((url, method) => {
    if (method === "POST" && url.pathname === "/images/create/upload") {
      return Response.json({ bcid: "bcid-123", error: null });
    }
    if (
      method === "POST" &&
      url.pathname === "/images/create/ai-image-generator"
    ) {
      return redirect("1-abc");
    }
    if (
      url.pathname === "/images/create/ai-image-generator/async/results/1-abc"
    ) {
      return new Response(resultBody());
    }
    return new Response("unexpected", { status: 500 });
  });
}

describe("createImages", () => {
  test("returns normalized image URLs, thids, and filenames", async () => {
    const { calls } = stubImages(() =>
      pollResult(
        "https://tse1.mm.bing.net/th/id/OIG4.one?w=1248&h=832&qlt=70&pid=ImgGn",
        "/th/id/OIG4.two",
      ),
    );

    const results = await createImages("A cat!", {
      cookie,
      aspectRatio: "landscape",
      watermark: false,
    });

    expect(results).toEqual([
      {
        url: "https://www.bing.com/th/id/OIG4.one?pid=ImgGn",
        thid: "OIG4.one",
        suggestedFilename: "a-cat_0.jpg",
      },
      {
        url: "https://www.bing.com/th/id/OIG4.two?pid=ImgGn",
        thid: "OIG4.two",
        suggestedFilename: "a-cat_1.jpg",
      },
    ]);

    const postUrl = calls[0]?.url;
    expect(postUrl?.searchParams.get("mdl")).toBe("12");
    expect(postUrl?.searchParams.get("ar")).toBe("4");
    expect(postUrl?.searchParams.get("apw")).toBe("0");
    expect(postUrl?.searchParams.get("ctype")).toBe("image");
  });

  test("uploads binary sample image and sends edt=1 and bcid", async () => {
    const { calls } = stubImages(() => pollResult("/th/id/OIG3.edited"));

    const results = await createImages("make it yellow", {
      cookie,
      image: sampleBytes,
    });

    expect(results[0]?.thid).toBe("OIG3.edited");
    expect(calls[0]?.url.pathname).toBe("/images/create/upload");
    expect(calls[1]?.url.searchParams.get("edt")).toBe("1");
    expect(calls[1]?.url.searchParams.get("bcid")).toBe("bcid-123");
  });

  test("passes existing Bing creation thid directly without uploading", async () => {
    const { calls } = stubImages(() => pollResult("/th/id/OIG3.next"));

    await createImages("add a star", {
      cookie,
      image: "https://www.bing.com/th/id/OIG3.prev.5?pid=ImgGn",
    });

    expect(calls).toHaveLength(2);
    expect(calls[0]?.url.pathname).toBe("/images/create/ai-image-generator");
    expect(calls[0]?.url.searchParams.get("edt")).toBe("1");
    expect(calls[0]?.url.searchParams.get("cnthid")).toBe("OIG3.prev.5");
    expect(calls[1]?.url.searchParams.get("cnthid")).toBe("OIG3.prev.5");
  });

  test("polls across status 0 and empty bodies until status 2 arrives", async () => {
    let calls = 0;
    const { requests } = stubImages(() => {
      calls++;
      if (calls === 1) return "";
      if (calls === 2) return JSON.stringify({ status: 0 });
      if (calls === 3) return JSON.stringify({ status: 1 });
      return pollResult("/th/id/OIG4.late");
    });

    const results = await createImages("test", {
      cookie,
      timeouts: { pollingMs: 1 },
    });

    expect(results).toHaveLength(1);
    expect(requests.filter((r) => r.startsWith("GET"))).toHaveLength(4);
  });

  test("surfaces Bing error scenarios from polling", () => {
    stubImages(() => JSON.stringify({ status: 3, errorScenario: 12 }));

    return expect(createImages("test", { cookie })).rejects.toThrow(
      "Bing error: content policy warning",
    );
  });

  test("times out when status stays pending", () => {
    stubImages(() => JSON.stringify({ status: 0 }));

    return expect(
      createImages("test", {
        cookie,
        timeouts: { generationMs: 30, pollingMs: 5 },
      }),
    ).rejects.toThrow("Image generation timed out after 0.03s");
  });

  test("times out when the body stalls after the headers", () => {
    stubBing((_url, method, signal) =>
      method === "POST" ? redirect("1-abc") : stalledBody(signal),
    );

    return expect(
      createImages("test", { cookie, timeouts: { requestMs: 30 } }),
    ).rejects.toThrow("Request timed out after 30ms");
  });

  test("stops at generationMs instead of sleeping a full polling interval", () => {
    stubImages(() => JSON.stringify({ status: 0 }));

    return expect(
      createImages("test", {
        cookie,
        timeouts: { generationMs: 30, pollingMs: 60_000 },
      }),
    ).rejects.toThrow("Image generation timed out after 0.03s");
  });

  test("rejects when Bing does not redirect", () => {
    stubBing(() => new Response("<html>home</html>"));

    return expect(createImages("test", { cookie })).rejects.toThrow(
      "No redirect from Bing",
    );
  });

  test.each([
    ["/images/create/ai-image-generator?q=x&id=1-abc&FORM=GENCRE"],
    ["?id=1-abc&q=x"],
  ])("reads the request ID from the redirect %s", async (location) => {
    const { requests } = stubBing((_url, method) =>
      method === "POST"
        ? new Response(null, { status: 302, headers: { location } })
        : new Response(pollResult("/th/id/OIG4.one")),
    );

    await createImages("test", { cookie });

    expect(requests).toContain(
      "GET /images/create/ai-image-generator/async/results/1-abc",
    );
  });

  test.each([["/images/create/ai-image-generator?sm=1&hva=4"], ["?id=&q=x"]])(
    "rejects the redirect %s that carries no request ID",
    (location) => {
      stubBing(
        () => new Response(null, { status: 302, headers: { location } }),
      );

      return expect(createImages("test", { cookie })).rejects.toThrow(
        "Failed to extract request ID",
      );
    },
  );
});

describe("uploadImage", () => {
  test("sends matching sid query, _EDGE_S cookie, Referer, and base64 form field", async () => {
    const { calls } = stubBing(() =>
      Response.json({ bcid: "sUploaded1", error: null }),
    );

    const uploaded = await uploadImage(new Uint8Array([1, 2, 3]).buffer, {
      cookie,
    });

    expect(uploaded).toEqual({ bcid: "sUploaded1" });
    const call = calls[0];
    const sid = call?.url.searchParams.get("sid") ?? "";
    expect(sid).toMatch(/^[0-9A-F]{32}$/);
    expect(call?.headers.get("cookie")).toBe(
      `_U=${cookie}; _EDGE_S=F=1&SID=${sid}`,
    );
    expect(call?.headers.get("referer")).toBe(
      "https://www.bing.com/images/create/ai-image-generator",
    );
    const form = call?.body as FormData;
    expect(form.get("imageBase64")).toBe("AQID");
  });

  test("accepts Blob and data URI inputs", async () => {
    stubBing(() => Response.json({ bcid: "sBlob1", error: null }));

    expect(
      await uploadImage(new Blob([sampleBytes], { type: "image/png" }), {
        cookie,
      }),
    ).toEqual({ bcid: "sBlob1" });
    expect(await uploadImage("data:image/png;base64,AQID", { cookie })).toEqual(
      { bcid: "sBlob1" },
    );
  });

  test("surfaces Bing upload error message", () => {
    stubBing(() => Response.json({ bcid: null, error: "unsupported image" }));

    return expect(uploadImage(sampleBytes, { cookie })).rejects.toThrow(
      "Bing upload error: unsupported image",
    );
  });
});

describe("applyTool, applyTemplate, and restyleImages", () => {
  test("applyTool sends tool tmplid and tool default aspect ratio", async () => {
    const { calls } = stubImages(() => pollResult("/th/id/OIG4.expanded"));

    const results = await applyTool(
      "image-expander",
      { bcid: "b-sample" },
      { cookie, watermark: false },
    );

    expect(results[0]?.suggestedFilename).toBe("image-expander_0.jpg");
    const params = calls[0]?.url.searchParams;
    expect(params?.get("tmplid")).toBe("12");
    expect(params?.get("ar")).toBe("4");
    expect(params?.get("edt")).toBe("1");
    expect(params?.get("bcid")).toBe("b-sample");
    expect(params?.get("q")).toBe("Image Expander");
  });

  test("applyTemplate uses template defaults and supports prompt override", async () => {
    const { calls } = stubImages(() => pollResult("/th/id/OIG3.retro"));

    const results = await applyTemplate(
      "back-to-the-80s",
      { bcid: "b-sample" },
      { cookie, prompt: "neon arcade jacket" },
    );

    expect(results[0]?.suggestedFilename).toBe("neon-arcade-jacket_0.jpg");
    const params = calls[0]?.url.searchParams;
    expect(params?.get("tmplid")).toBe("70");
    expect(params?.get("ar")).toBe("5");
    expect(params?.get("q")).toBe("neon arcade jacket");
  });

  test("restyleImages sends scenario=restyle, style, and cnthid", async () => {
    const { calls } = stubImages(() => pollResult("/th/id/OIG2.anime"));

    const results = await restyleImages({ thid: "OIG3.source.1" }, "anime", {
      cookie,
      aspectRatio: "landscape",
    });

    expect(results).toEqual([
      {
        url: "https://www.bing.com/th/id/OIG2.anime?pid=ImgGn",
        thid: "OIG2.anime",
        suggestedFilename: "anime_0.jpg",
      },
    ]);
    const postParams = calls[0]?.url.searchParams;
    expect(postParams?.get("scenario")).toBe("restyle");
    expect(postParams?.get("style")).toBe("anime");
    expect(postParams?.get("cnthid")).toBe("OIG3.source.1");
    expect(postParams?.get("ar")).toBe("4");
    expect(calls[1]?.url.searchParams.get("cnthid")).toBe("OIG3.source.1");
  });
});
