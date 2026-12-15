# Editing

Bing Image Creator edits uploaded images and existing Bing creations through
prompts, AI Photo Editor tools, templates and restyle presets.

## Image inputs

`createImages` (`options.image`), `applyTool` and `applyTemplate` accept any
`ImageInput`:

- Binary image bytes: `Uint8Array` (including Node `Buffer`), `ArrayBuffer` or
  `Blob` (including `File`). Supported formats on Bing are JPEG, PNG, GIF and
  WebP.
- A base64 data URI: `data:image/<subtype>;base64,<data>`.
- An uploaded blob reference `{ bcid: string }` returned by `uploadImage`.
- An existing Bing creation `{ thid: string }` (including any `ImageResult`) or
  a Bing `/th/id/<thid>` or `/th?id=<thid>` URL. Existing Bing creations are
  referenced by `cnthid` directly and are not re-uploaded.

Local file paths are rejected; read the file into a `Uint8Array` or `Blob`
first.

## Upload an image once

```ts
uploadImage(image: BinaryImage | string, options: UploadImageOptions): Promise<UploadedImage>
```

```ts
import { readFile } from "node:fs/promises";
import { applyTool, createImages, uploadImage } from "bing-create";

const cookie = process.env.BING_COOKIE ?? "";
const uploaded = await uploadImage(await readFile("sample.png"), { cookie });

const edited = await createImages("turn the sky into golden hour", {
  cookie,
  image: uploaded,
  aspectRatio: "landscape",
  watermark: false,
});
```

`uploadImage` accepts binary image data or a `data:image/...;base64,...` URI and
returns `{ bcid }`. Uploaded images are retained by Bing according to its upload
policy.

## AI Photo Editor tools

```ts
applyTool(tool: PhotoTool, image: ImageInput, options: ApplyToolOptions): Promise<ImageResult[]>
```

```ts
const results = await applyTool("background-remover", uploaded, {
  cookie,
  watermark: false,
});
```

| `tool`               | Bing tool          | Default `aspectRatio` |
| -------------------- | ------------------ | --------------------- |
| `background-remover` | Background Remover | `square`              |
| `image-enhancer`     | Image Enhancer     | `square`              |
| `image-retouch`      | Image Retouch      | `square`              |
| `image-expander`     | Image Expander     | `landscape`           |
| `restore-old-photo`  | Restore old photo  | `portrait`            |

Pass `options.aspectRatio` to override the tool's default aspect ratio.

## Templates

```ts
applyTemplate(template: Template, image: ImageInput, options: ApplyTemplateOptions): Promise<ImageResult[]>
```

```ts
const results = await applyTemplate("built-with-bricks", uploaded, {
  cookie,
  watermark: false,
});
```

`Template` is the union of the 44 templates listed in `TEMPLATES` in
[`src/constants.ts`](../src/constants.ts), including `holiday-minime`,
`built-with-bricks`, `1990s-yearbook`, `back-to-the-80s`, `line-to-life`,
`professional-shot`, `16bit-pixel-art`, `vinyl-toy`, `anime-style`,
`cartoon-style`, `oil-painting-style`, `impressionist-painting-style`,
`watercolor-style`, `sketch`, `ukiyoe-print` and `coloring-page`. Pass
`options.prompt` to override the template's default prompt text.

## Restyle a Bing creation

```ts
restyleImages(image: CreatedImage | string, style: Restyle, options: RestyleImagesOptions): Promise<ImageResult[]>
```

```ts
const [first] = await createImages("a paper boat on calm water", { cookie });
const anime = await restyleImages(first, "anime", {
  cookie,
  aspectRatio: "landscape",
});
```

Bing's `restyle` endpoint operates only on an existing Bing creation
(`{ thid }`, an `ImageResult` or a Bing image URL). `style` is one of
`photoreal`, `anime`, `cartoon3d`, `comic`, `flatgraphic`, `watercolor`,
`sketch` or `retro`. To apply a style to an uploaded file, use `applyTemplate`
(for example `anime-style`, `watercolor-style` or `sketch`) or `createImages`
with `options.image`.
