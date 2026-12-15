# Images

```ts
createImages(prompt: string, options: CreateImagesOptions): Promise<ImageResult[]>
```

```ts
await createImages("mountain sunset", {
  cookie: process.env.BING_COOKIE ?? "", // required, see authentication.md
  model: "mai", // "mai" (default) | "dalle3" | "gpt4o"
  aspectRatio: "landscape", // "square" (default) | "landscape" | "portrait"
  watermark: false, // optional boolean
  image: uploadedImage, // optional ImageInput, see editing.md
  timeouts: { generationMs: 300_000, pollingMs: 1_000, requestMs: 30_000 },
});
```

`prompt` and `options.cookie` must contain a non-space character. See
[Authentication](authentication.md) for the cookie, [Editing](editing.md) for
`options.image` and [Timeouts](timeouts.md) for `options.timeouts`.

## Models and aspect ratios

| `model`  | `mdl` | Notes                                                       |
| -------- | ----- | ----------------------------------------------------------- |
| `mai`    | `12`  | Default (`MAI-Image-2.6-Flash`).                            |
| `dalle3` | `0`   | Accepted legacy parameter; Bing currently routes it to MAI. |
| `gpt4o`  | `1`   | Accepted legacy parameter; Bing currently routes it to MAI. |

Every model accepts `square`, `landscape` and `portrait`. The model and aspect
ratio map to the `mdl` and `ar` request parameters in
[`src/constants.ts`](../src/constants.ts); see [Bing API](bing-api.md).

## Watermark

Set `options.watermark` to `false` to send `apw=0` and omit Bing's visible
corner watermark, or `true` to send `apw=1`. Leave it `undefined` to use the
account's Bing setting.

## Result

The promise resolves to a non-empty array of `ImageResult`:

```ts
interface ImageResult {
  url: string;
  thid: string;
  suggestedFilename: string;
}
```

- `url` is a full-resolution image URL. Which URLs the library returns, and in
  what form, is in [Bing API](bing-api.md#3-read-the-poll-response).
- `thid` is Bing's thumbnail identifier (for example,
  `OIG3.c21c6FUrOUiXYejvqq.5`). Pass the `ImageResult` or `{ thid }` to
  `createImages`, `applyTool`, `applyTemplate` or `restyleImages` to transform a
  generated image without uploading it again.
- `suggestedFilename` is the prompt in lowercase, with each run of characters
  outside `a-z0-9` replaced by `-`, leading `-` removed, cut to 50 characters,
  trailing `-` removed, followed by `_<index>.jpg`. The index starts at 0.
  `"A cat, wearing a space helmet!"` gives `a-cat-wearing-a-space-helmet_0.jpg`.
  A prompt with no ASCII letters or digits gives `_0.jpg`.

## Observed behavior

Verified against live Bing Image Creator on 2026-12-15. Bing can change these
without notice.

- `MAI-Image-2.6-Flash` returns four images per generation in 10 to 25 seconds.
- Output dimensions for `mai`: `1024x1024` (`square`, `1:1`), `1248x832`
  (`landscape`, `3:2`), and `832x1248` (`portrait`, `2:3`).
- `pid=ImgGn` selects the full-resolution image without preview compression.
- The CDN hosts `tse<N>.mm.bing.net` sometimes answer 403 outside a browser, so
  the library rewrites them to `www.bing.com`.
- Image URLs expire after hours or days. Download the images you keep.
- The `_U` cookie lasts several days.
