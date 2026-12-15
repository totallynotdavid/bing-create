import { request } from "../shared/http.ts";
import { extractThidFromUrl } from "./url.ts";

const DATA_URI_PATTERN = /^data:image\/[a-z0-9.+-]+;base64,([a-z0-9+/=\s]+)$/i;

export type UploadSource =
  | { kind: "bytes"; bytes: Uint8Array }
  | { kind: "blob"; blob: Blob }
  | { kind: "base64"; base64: string };

export type ParsedAttachment =
  | { kind: "upload"; source: UploadSource }
  | { kind: "bcid"; bcid: string }
  | { kind: "cnthid"; cnthid: string };

export type ImageAttachment =
  { kind: "bcid"; bcid: string } | { kind: "cnthid"; cnthid: string };

export function parseUploadInput(label: string, image: unknown): UploadSource {
  if (image instanceof Uint8Array) {
    if (image.byteLength === 0) {
      throw new Error(`${label} must not be empty`);
    }
    return { kind: "bytes", bytes: image };
  }

  if (image instanceof ArrayBuffer) {
    if (image.byteLength === 0) {
      throw new Error(`${label} must not be empty`);
    }
    return { kind: "bytes", bytes: new Uint8Array(image) };
  }

  if (image instanceof Blob) {
    if (image.size === 0) {
      throw new Error(`${label} must not be empty`);
    }
    return { kind: "blob", blob: image };
  }

  if (typeof image === "string") {
    const match = DATA_URI_PATTERN.exec(image.trim());
    if (!match?.[1]) {
      throw new Error(
        `${label} string must be a data:image/...;base64,... URI`,
      );
    }
    const base64 = match[1].replace(/\s+/g, "");
    if (!base64) {
      throw new Error(`${label} must not be empty`);
    }
    return { kind: "base64", base64 };
  }

  throw new Error(
    `${label} must be a Uint8Array, ArrayBuffer, Blob, or data:image/...;base64,... URI`,
  );
}

export function parseImageAttachment(
  label: string,
  image: unknown,
): ParsedAttachment {
  if (
    image instanceof Uint8Array ||
    image instanceof ArrayBuffer ||
    image instanceof Blob
  ) {
    return { kind: "upload", source: parseUploadInput(label, image) };
  }

  if (typeof image === "string") {
    if (image.trim().toLowerCase().startsWith("data:")) {
      return { kind: "upload", source: parseUploadInput(label, image) };
    }
    const thid = extractThidFromUrl(image);
    if (thid) {
      return { kind: "cnthid", cnthid: thid };
    }
    throw new Error(
      `${label} string must be a data:image/...;base64,... URI or a Bing image URL`,
    );
  }

  if (typeof image === "object" && image !== null) {
    const hasBcid = Object.hasOwn(image, "bcid");
    const hasThid = Object.hasOwn(image, "thid");

    if (hasBcid && hasThid) {
      throw new Error(`${label} cannot specify both bcid and thid`);
    }
    if (hasBcid) {
      const bcid = (image as { bcid: unknown }).bcid;
      if (typeof bcid !== "string" || !bcid.trim()) {
        throw new Error(`${label}.bcid must be a non-empty string`);
      }
      return { kind: "bcid", bcid: bcid.trim() };
    }
    if (hasThid) {
      const thid = (image as { thid: unknown }).thid;
      if (typeof thid !== "string" || !thid.trim()) {
        throw new Error(`${label}.thid must be a non-empty string`);
      }
      return { kind: "cnthid", cnthid: thid.trim() };
    }
  }

  throw new Error(
    `${label} must be binary image data, a data URI, a Bing image URL, { bcid }, or { thid }`,
  );
}

export function parseCreationThid(label: string, image: unknown): string {
  if (typeof image === "string") {
    const thid = extractThidFromUrl(image);
    if (thid) {
      return thid;
    }
    throw new Error(`${label} must be a Bing image URL or { thid }`);
  }

  if (
    typeof image === "object" &&
    image !== null &&
    Object.hasOwn(image, "thid")
  ) {
    const thid = (image as { thid: unknown }).thid;
    if (typeof thid !== "string" || !thid.trim()) {
      throw new Error(`${label}.thid must be a non-empty string`);
    }
    return thid.trim();
  }

  throw new Error(`${label} must be a Bing image URL or { thid }`);
}

export async function resolveAttachment(
  parsed: ParsedAttachment,
  cookie: string,
  timeoutMs: number,
): Promise<ImageAttachment> {
  if (parsed.kind !== "upload") {
    return parsed;
  }
  const bcid = await uploadSource(parsed.source, cookie, timeoutMs);
  return { kind: "bcid", bcid };
}

export async function uploadSource(
  source: UploadSource,
  cookie: string,
  timeoutMs: number,
): Promise<string> {
  const base64 = await toBase64(source);
  const sid = generateSessionId();
  const form = new FormData();
  form.append("imageBase64", base64);

  // Bing's upload endpoint checks that `sid` matches `_EDGE_S` and `Referer` is on bing.com.
  return request(
    `https://www.bing.com/images/create/upload?sid=${sid}`,
    cookie,
    timeoutMs,
    "POST",
    readUploadResponse,
    {
      body: form,
      headers: {
        cookie: `_U=${cookie}; _EDGE_S=F=1&SID=${sid}`,
        accept: "application/json",
        referer: "https://www.bing.com/images/create/ai-image-generator",
      },
    },
  );
}

async function readUploadResponse(response: Response): Promise<string> {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const text = await response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `Unexpected upload response from Bing: ${text.slice(0, 200)}`,
    );
  }

  const payload =
    typeof parsed === "object" && parsed !== null
      ? (parsed as { bcid?: unknown; error?: unknown })
      : {};

  if (typeof payload.error === "string" && payload.error.trim()) {
    throw new Error(`Bing upload error: ${payload.error}`);
  }

  if (typeof payload.bcid !== "string" || !payload.bcid.trim()) {
    throw new Error("Bing upload error: missing bcid in response");
  }

  return payload.bcid.trim();
}

async function toBase64(source: UploadSource): Promise<string> {
  if (source.kind === "base64") {
    return source.base64;
  }
  const bytes =
    source.kind === "bytes"
      ? source.bytes
      : new Uint8Array(await source.blob.arrayBuffer());
  return bytesToBase64(bytes);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function generateSessionId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}
