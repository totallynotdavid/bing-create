import { ERROR_SCENARIOS } from "../constants.ts";
import { extractThidFromUrl, normalizeImageUrl } from "./url.ts";

export interface ParsedImage {
  url: string;
  thid: string;
}

interface PollMediaItem {
  src?: unknown;
  thid?: unknown;
}

interface PollRecord {
  mediaItems?: unknown;
}

interface PollPayload {
  status?: unknown;
  errorScenario?: unknown;
  errorMessage?: unknown;
  records?: unknown;
}

/**
 * Parses one poll response from `/images/create/ai-image-generator/async/results/{id}`.
 * Returns `undefined` while Bing is still generating.
 */
export function parsePollResponse(body: string): ParsedImage[] | undefined {
  const trimmed = body.trim();
  if (!trimmed) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(`Unexpected response from Bing: ${trimmed.slice(0, 200)}`);
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(
      `Unexpected JSON response from Bing: ${trimmed.slice(0, 200)}`,
    );
  }

  const payload = parsed as PollPayload;

  if (typeof payload.errorMessage === "string" && payload.errorMessage.trim()) {
    throw new Error(`Bing error: ${payload.errorMessage}`);
  }

  if (payload.status === 0 || payload.status === 1) {
    return undefined;
  }

  if (payload.status === 2) {
    return readMediaItems(payload.records);
  }

  if (typeof payload.status === "number") {
    if (payload.status === 6) {
      throw new Error("Bing error: generation timed out on Bing");
    }
    const scenario =
      typeof payload.errorScenario === "number"
        ? ERROR_SCENARIOS[payload.errorScenario]
        : undefined;
    const reason =
      scenario ?? `request failed with status ${String(payload.status)}`;
    throw new Error(`Bing error: ${reason}`);
  }

  throw new Error(
    `Unexpected JSON response from Bing: ${trimmed.slice(0, 200)}`,
  );
}

function readMediaItems(records: unknown): ParsedImage[] {
  const firstRecord = Array.isArray(records)
    ? (records[0] as PollRecord | undefined)
    : undefined;
  const items = Array.isArray(firstRecord?.mediaItems)
    ? (firstRecord.mediaItems as PollMediaItem[])
    : [];

  const seen = new Set<string>();
  const results: ParsedImage[] = [];

  for (const item of items) {
    if (typeof item?.src !== "string") {
      continue;
    }
    const url = normalizeImageUrl(item.src);
    if (!url || seen.has(url)) {
      continue;
    }
    const thid =
      typeof item.thid === "string" && item.thid.trim()
        ? item.thid.trim()
        : extractThidFromUrl(url);
    if (!thid) {
      continue;
    }
    seen.add(url);
    results.push({ url, thid });
  }

  if (results.length === 0) {
    throw new Error("No images found in response");
  }

  return results;
}
