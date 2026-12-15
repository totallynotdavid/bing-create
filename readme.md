# bing-create

[![NPM Version](https://img.shields.io/npm/v/bing-create?logo=npm&logoColor=212121&label=version&labelColor=ffc44e&color=212121)](https://www.npmjs.com/package/bing-create)
[![codecov](https://codecov.io/gh/totallynotdavid/bing-create/graph/badge.svg?token=8OBBAZG8MN)](https://codecov.io/gh/totallynotdavid/bing-create)

A TypeScript library that creates, edits and restyles images with Bing Image
Creator. It calls the same web endpoints as bing.com/images/create, so it needs
the `_U` cookie of a signed-in Microsoft account. It is not an official API. It
returns URLs, thumbnail IDs and filenames and does not download files.

## Get started

```bash
npm install bing-create
```

The package is ESM only and has no runtime dependencies. It needs Node.js 22 or
later, or Bun.

Copy the `_U` cookie from your browser ([how](docs/authentication.md)) and
generate an image:

```ts
import { createImages } from "bing-create";

const images = await createImages("a cat wearing a space helmet", {
  cookie: process.env.BING_COOKIE ?? "",
  aspectRatio: "landscape",
  watermark: false,
});

for (const { url, thid, suggestedFilename } of images) {
  console.log(suggestedFilename, thid, url);
}
```

## Features

- Text-to-image generation with `createImages` in square (`1:1`), landscape
  (`3:2`) and portrait (`2:3`), with optional visible watermark removal.
- Prompt-based image editing by passing `options.image` (`Uint8Array`,
  `ArrayBuffer`, `Blob`, `data:` URI, uploaded `{ bcid }`, or a prior creation).
- Image upload with `uploadImage` so one uploaded `{ bcid }` can be reused
  across several edits, tools or templates.
- Five AI Photo Editor tools (`applyTool`): `background-remover`,
  `image-enhancer`, `image-retouch`, `image-expander` and `restore-old-photo`.
- Forty-four image-to-image templates (`applyTemplate`) and eight creation
  restyles (`restyleImages`).
- Three independent timeouts: total generation time, poll interval and
  per-request time.
- Throws an `Error` with the cause in its message when an input, the cookie or
  Bing rejects the request.

Edit a sample image with a photo tool or prompt:

```ts
import { readFile } from "node:fs/promises";
import { applyTool, createImages, uploadImage } from "bing-create";

const cookie = process.env.BING_COOKIE ?? "";
const uploaded = await uploadImage(await readFile("sample.png"), { cookie });

const cutout = await applyTool("background-remover", uploaded, {
  cookie,
  watermark: false,
});
const edited = await createImages("place it on a sunlit wooden desk", {
  cookie,
  image: cutout[0],
});
```

## Documentation

- [Manual](docs/readme.md): authentication, images, editing, timeouts, errors
  and the Bing API the library calls.
- [Architecture](docs/architecture.md): the code map.
- [Contributing](.github/CONTRIBUTING.md): set up, check and submit a change.
