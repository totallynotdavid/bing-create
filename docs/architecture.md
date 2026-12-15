# Architecture

bing-create turns prompts and input images into Bing Image Creator result URLs
and thumbnail IDs. It sends the requests that bing.com/images/create sends,
polls the JSON results endpoint, and normalizes the returned URLs. The HTTP
contract is in [Bing API](bing-api.md).

## Code map

```text
src/
├── index.ts          public exports
├── client.ts         createImages, uploadImage, applyTool, applyTemplate, restyleImages
├── types.ts          public types
├── constants.ts      MODEL_CONFIGS, PHOTO_TOOLS, TEMPLATES, RESTYLE_STYLES, ERROR_SCENARIOS
├── shared/
│   ├── http.ts       request, getText, pollUntil
│   ├── options.ts    input validators, resolveTimeouts and timeout defaults
│   ├── request.ts    startGeneration, request ID from the redirect
│   ├── text.ts       decodeEscapes
│   └── url.ts        isBingUrl
└── image/
    ├── upload.ts     image input parsing, base64 encoding, POST /images/create/upload
    ├── generate.ts   buildGenerationUrl, initiateGeneration, pollForResults
    ├── parse.ts      JSON poll response parser
    ├── url.ts        image URL normalization, filter and thid extraction
    └── filename.ts   label to suggested filename
tests/                bun:test unit and pipeline suites, plus integration.test.ts
```

- [`src/index.ts`](../src/index.ts) is the only entry point.
  [`bunup.config.ts`](../bunup.config.ts) builds `dist/` from it, so anything it
  does not export is private.
- [`src/client.ts`](../src/client.ts) validates every argument before any
  network call, uploads binary inputs when needed, and runs generation and
  polling. It holds no direct `fetch` call.
- [`src/constants.ts`](../src/constants.ts) maps models, aspect ratios, photo
  tools, templates, restyle presets and error scenarios to Bing's wire codes.
- [`src/shared/http.ts`](../src/shared/http.ts) holds the only `fetch` call. It
  attaches headers, enforces per-request timeouts covering body reads, and runs
  `pollUntil`.
- [`src/shared/request.ts`](../src/shared/request.ts) sends the starting POST
  and extracts the request ID from the `302` `Location` header.
- [`src/image/upload.ts`](../src/image/upload.ts) validates `ImageInput` values
  synchronously and uploads binary images or `data:` URIs to obtain a `bcid`.
- [`src/image/generate.ts`](../src/image/generate.ts) builds the generation URL
  and polls the JSON result endpoint.
- [`src/image/parse.ts`](../src/image/parse.ts),
  [`src/image/url.ts`](../src/image/url.ts),
  [`src/image/filename.ts`](../src/image/filename.ts) and
  [`src/shared/text.ts`](../src/shared/text.ts) are pure functions over strings
  with no I/O.

## Data flow

```text
createImages / applyTool / applyTemplate / restyleImages      client.ts
  validate*(), oneOf(), resolveTimeouts()                     shared/options.ts
  parseImageAttachment() / parseCreationThid()                image/upload.ts
  resolveAttachment() -> uploadSource() (when binary/data:)   image/upload.ts
    request() -> POST /images/create/upload?sid=...           shared/http.ts
  initiateGeneration()                                        image/generate.ts
    buildGenerationUrl()                                      image/generate.ts
    startGeneration() -> POST /images/create/ai-image-generator
  pollForResults()                                            image/generate.ts
    pollUntil() -> GET .../ai-image-generator/async/results/{id}
    parsePollResponse()                                       image/parse.ts
      normalizeImageUrl(), extractThidFromUrl()               image/url.ts
  generateFilename()                                          image/filename.ts
  -> ImageResult[] ({ url, thid, suggestedFilename })
```

## Tests

`bun run test` runs the offline suites in `tests/`. `tests/integration.test.ts`
calls Bing through `bun run test:integration` and is skipped when `BING_COOKIE`
is not set. `tests/stub-bing.ts` replaces `globalThis.fetch`, so
`tests/pipeline.test.ts` drives every public function against canned responses.
