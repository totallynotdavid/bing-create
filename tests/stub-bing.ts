import { afterEach } from "bun:test";

export interface RecordedCall {
  method: string;
  url: URL;
  headers: Headers;
  body: RequestInit["body"];
}

type Handler = (
  url: URL,
  method: string,
  signal: AbortSignal | null | undefined,
  call: RecordedCall,
) => Response | Promise<Response>;

const realFetch = globalThis.fetch;

/** Stubs only the network boundary. Code above `fetch` runs for real. */
export function stubBing(handler: Handler): {
  requests: string[];
  calls: RecordedCall[];
} {
  const requests: string[] = [];
  const calls: RecordedCall[] = [];

  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const method = init?.method ?? "GET";
    const call: RecordedCall = {
      method,
      url,
      headers: new Headers(init?.headers),
      body: init?.body,
    };
    requests.push(`${method} ${url.pathname}`);
    calls.push(call);
    return Promise.resolve(handler(url, method, init?.signal, call));
  }) as typeof fetch;

  return { requests, calls };
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

export function redirect(id: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      location: `/images/create/ai-image-generator?q=x&rt=4&id=${id}`,
    },
  });
}

export function pollResult(...srcs: string[]): string {
  return JSON.stringify({
    status: 2,
    records: [
      {
        requestId: "1-abc",
        requestStatus: 2,
        mediaItems: srcs.map((src) => ({ src })),
      },
    ],
  });
}

/** Headers arrive at once; the body never ends and errors when aborted. */
export function stalledBody(signal: AbortSignal | null | undefined): Response {
  return new Response(
    new ReadableStream({
      start(controller) {
        signal?.addEventListener("abort", () =>
          controller.error(new DOMException("aborted", "AbortError")),
        );
      },
    }),
  );
}
