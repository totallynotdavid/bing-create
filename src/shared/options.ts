import type { Timeouts } from "../types.ts";

export type ResolvedTimeouts = Required<Timeouts>;

const DEFAULT_TIMEOUTS: ResolvedTimeouts = {
  generationMs: 300_000,
  pollingMs: 1_000,
  requestMs: 30_000,
};

export function validatePrompt(prompt: unknown): string {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("Prompt must be a non-empty string");
  }
  return prompt;
}

export function validateCookie(cookie: unknown): string {
  if (typeof cookie !== "string" || !cookie.trim()) {
    throw new Error(
      "options.cookie is required and must be a non-empty string",
    );
  }
  return cookie;
}

export function validateWatermark(watermark: unknown): boolean | undefined {
  if (watermark === undefined) {
    return undefined;
  }
  if (typeof watermark !== "boolean") {
    throw new Error("options.watermark must be a boolean");
  }
  return watermark;
}

/** Returns `value`, or `fallback` when `value` is `undefined` and `fallback` is given. Throws otherwise. */
export function oneOf<T extends string>(
  label: string,
  value: unknown,
  allowed: readonly T[],
  fallback?: T,
): T {
  if (value === undefined && fallback !== undefined) {
    return fallback;
  }
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined) {
    throw new Error(`${label} must be one of: ${allowed.join(", ")}`);
  }
  return match;
}

export function resolveTimeouts(timeouts?: Timeouts): ResolvedTimeouts {
  if (
    timeouts !== undefined &&
    (typeof timeouts !== "object" ||
      timeouts === null ||
      Array.isArray(timeouts))
  ) {
    throw new Error("options.timeouts must be an object");
  }
  const resolved = { ...DEFAULT_TIMEOUTS };
  for (const key of Object.keys(DEFAULT_TIMEOUTS) as (keyof Timeouts)[]) {
    const value = timeouts?.[key];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new Error(
        `options.timeouts.${key} must be a finite number of 0 or more`,
      );
    }
    resolved[key] = value;
  }
  return resolved;
}
