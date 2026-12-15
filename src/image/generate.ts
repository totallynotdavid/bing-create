import { getText, pollUntil } from "../shared/http.ts";
import type { ResolvedTimeouts } from "../shared/options.ts";
import { startGeneration } from "../shared/request.ts";
import type { Restyle } from "../types.ts";
import { type ParsedImage, parsePollResponse } from "./parse.ts";
import type { ImageAttachment } from "./upload.ts";

export type GenerationParams =
  | {
      kind: "prompt";
      prompt: string;
      mdl: number;
      ar: number;
      watermark?: boolean;
      attachment?: ImageAttachment;
      templateId?: number;
    }
  | {
      kind: "restyle";
      cnthid: string;
      style: Restyle;
      ar: number;
    };

export function buildGenerationUrl(params: GenerationParams): string {
  const url = new URL("https://www.bing.com/images/create/ai-image-generator");
  const search = url.searchParams;
  search.set("FORM", "GENCRE");

  if (params.kind === "restyle") {
    search.set("cnthid", params.cnthid);
    search.set("style", params.style);
    search.set("scenario", "restyle");
    search.set("ar", String(params.ar));
    return url.toString();
  }

  search.set("q", params.prompt);
  search.set("ctype", "image");
  search.set("mdl", String(params.mdl));
  search.set("ar", String(params.ar));
  search.set("rt", "4");

  if (params.watermark !== undefined) {
    search.set("apw", params.watermark ? "1" : "0");
  }

  if (params.attachment) {
    search.set("edt", "1");
    if (params.attachment.kind === "bcid") {
      search.set("bcid", params.attachment.bcid);
    } else {
      search.set("cnthid", params.attachment.cnthid);
    }
  }

  if (params.templateId !== undefined) {
    search.set("tmplid", String(params.templateId));
  }

  return url.toString();
}

export function initiateGeneration(
  params: GenerationParams,
  cookie: string,
  timeoutMs: number,
): Promise<string> {
  return startGeneration(buildGenerationUrl(params), cookie, timeoutMs);
}

export function pollForResults(
  requestId: string,
  cookie: string,
  timeouts: ResolvedTimeouts,
  cnthid?: string,
): Promise<ParsedImage[]> {
  const url = new URL(
    `https://www.bing.com/images/create/ai-image-generator/async/results/${encodeURIComponent(requestId)}`,
  );
  if (cnthid) {
    url.searchParams.set("cnthid", cnthid);
  }
  const pollingUrl = url.toString();

  return pollUntil("Image", timeouts, async (nextRequestMs) => {
    const body = await getText(pollingUrl, cookie, nextRequestMs());
    return parsePollResponse(body);
  });
}
