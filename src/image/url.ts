import { decodeEscapes } from "../shared/text.ts";
import { isBingUrl } from "../shared/url.ts";

export function normalizeUrls(rawUrls: string[]): string[] {
  const normalized: string[] = [];
  for (const raw of rawUrls) {
    const url = normalizeImageUrl(raw);
    if (url && !normalized.includes(url)) {
      normalized.push(url);
    }
  }
  return normalized;
}

export function normalizeImageUrl(rawUrl: string): string | null {
  const candidate = normalizeUrl(decodeEscapes(rawUrl));
  return isImageUrl(candidate) ? candidate : null;
}

export function extractThidFromUrl(rawUrl: string): string | null {
  const rewritten = rewriteRelativeOrCdn(decodeEscapes(rawUrl).trim());
  let parsed: URL;
  try {
    parsed = new URL(rewritten);
  } catch {
    return null;
  }

  if (!isBingUrl(parsed) || isAssetPath(parsed.pathname)) {
    return null;
  }

  if (parsed.pathname.startsWith("/th/id/")) {
    const rest = parsed.pathname.slice("/th/id/".length);
    if (!rest || rest.includes("/")) {
      return null;
    }
    return decodeSafe(rest);
  }

  if (parsed.pathname === "/th") {
    const id = parsed.searchParams.get("id")?.trim();
    return id && !isAssetPath(id) ? id : null;
  }

  return null;
}

function rewriteRelativeOrCdn(url: string): string {
  if (url.startsWith("/th/id/") || url.startsWith("/th?")) {
    return `https://www.bing.com${url}`;
  }
  // CDN hosts (tse*.mm.bing.net) sometimes return 403 outside a browser session.
  if (url.includes(".mm.bing.net/th/id/")) {
    return url.replace(
      /^https:\/\/tse\d+\.mm\.bing\.net\/th\/id\//,
      "https://www.bing.com/th/id/",
    );
  }
  return url;
}

function normalizeUrl(raw: string): string {
  const url = rewriteRelativeOrCdn(raw);

  if (url.includes("?")) {
    const [base, query] = url.split("?");
    if (!base) return url;

    const params = new URLSearchParams(query || "");
    const pid = params.get("pid");
    return pid ? `${base}?pid=${pid}` : `${base}?pid=ImgGn`;
  }

  return `${url}?pid=ImgGn`;
}

function isAssetPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return lower.endsWith(".js") || lower.endsWith(".svg");
}

function isImageUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (isAssetPath(parsed.pathname)) {
    return false;
  }

  return isBingUrl(parsed) && parsed.pathname.startsWith("/th/id/");
}

function decodeSafe(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}
