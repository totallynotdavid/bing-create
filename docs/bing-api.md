# Bing API

The library drives the web endpoints behind bing.com/images/create. They are not
a documented API and can change without notice. This page records what the code
in `src/` sends and reads.

Every request is sent by `request` in
[`src/shared/http.ts`](../src/shared/http.ts) with `redirect: "manual"` and
these default headers:

```http
cookie: _U=<cookie>
user-agent: <USER_AGENT in src/constants.ts>
accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8
accept-language: en-US,en;q=0.9
```

## Upload an image

Code: [`src/image/upload.ts`](../src/image/upload.ts).

```http
POST https://www.bing.com/images/create/upload?sid={sid}
cookie: _U=<cookie>; _EDGE_S=F=1&SID={sid}
referer: https://www.bing.com/images/create/ai-image-generator
accept: application/json
content-type: multipart/form-data; boundary=...
```

- `sid` is a 32-character uppercase hexadecimal session ID generated per upload
  with `crypto.getRandomValues`. Bing rejects the request unless `sid` in the
  query matches `SID` in `_EDGE_S` and `referer` is set.
- The multipart body carries one field, `imageBase64`, holding the raw base64
  bytes of the image without a `data:` prefix.
- Bing responds `200 OK` with JSON `{"bcid":"<id>","error":null}`, or
  `{"bcid":null,"error":"<message>"}` on a rejected image.

## Generate, edit or restyle images

Code: [`src/image/generate.ts`](../src/image/generate.ts).

### 1. Start the generation

Prompt, edit, tool and template calls send:

```http
POST https://www.bing.com/images/create/ai-image-generator?FORM=GENCRE&q={prompt}&ctype=image&mdl={mdl}&ar={ar}&rt=4
```

Optional query parameters added when set:

| Parameter | Value                                                            |
| --------- | ---------------------------------------------------------------- |
| `apw`     | `0` when `watermark` is `false`; `1` when `watermark` is `true`. |
| `edt`     | `1` when an input image is attached.                             |
| `bcid`    | Blob cache ID of an uploaded image.                              |
| `cnthid`  | Thumbnail ID (`OIG...`) of an existing Bing creation.            |
| `tmplid`  | Numeric tool or template ID from `PHOTO_TOOLS` or `TEMPLATES`.   |

`mdl` and `ar` come from `MODEL_CONFIGS` in
[`src/constants.ts`](../src/constants.ts):

- `mai`: `mdl=12`, with `ar=1` (`square`, `1:1`), `ar=4` (`landscape`, `3:2`)
  and `ar=5` (`portrait`, `2:3`).
- `dalle3` (`mdl=0`) and `gpt4o` (`mdl=1`): `ar=1`, `ar=2`, `ar=3`.

Restyle calls send:

```http
POST https://www.bing.com/images/create/ai-image-generator?FORM=GENCRE&cnthid={thid}&style={style}&scenario=restyle&ar={ar}
```

Bing returns `302 Found`. The `Location` header holds the request ID in its `id`
parameter, read in [`src/shared/request.ts`](../src/shared/request.ts):

```http
HTTP/1.1 302 Found
Location: /images/create/ai-image-generator?FORM=GENCRE&q=...&id=1-6b20971833c04abc8f5c0cd2c82be260
```

### 2. Poll for the result

```http
GET https://www.bing.com/images/create/ai-image-generator/async/results/{id}
```

When the generation referenced a `cnthid`, `?cnthid={thid}` is appended. The
library repeats this request every `pollingMs` and parses the JSON body in
[`src/image/parse.ts`](../src/image/parse.ts):

| Response                          | Meaning                                                                    |
| --------------------------------- | -------------------------------------------------------------------------- |
| Non-2xx status                    | Throws `HTTP <status>: <statusText>`.                                      |
| Empty body, or `status` `0` / `1` | Still generating. Wait `pollingMs` and poll again.                         |
| `status: 2`                       | Completed. Read `records[0].mediaItems`.                                   |
| `errorMessage` string             | Throws `Bing error: <errorMessage>`.                                       |
| `status: 6`                       | Throws `Bing error: generation timed out on Bing`.                         |
| Any other numeric `status`        | Maps `errorScenario` through `ERROR_SCENARIOS` and throws `Bing error: …`. |

### 3. Read the poll response

This section owns the image URL and `thid` contract. Each entry in
`records[0].mediaItems` carries `src` and `thid`. `normalizeImageUrl` in
[`src/image/url.ts`](../src/image/url.ts) turns each `src` into one form, in
this order:

1. Decode `&lt;`, `&gt;`, `&quot;`, `&#39;`, `&amp;` and `\u0026` in one pass.
2. Prefix a path starting with `/th/id/` or `/th?` with `https://www.bing.com`.
3. Rewrite `https://tse<N>.mm.bing.net/th/id/` to `https://www.bing.com/th/id/`.
4. Keep only the `pid` query parameter, or add `pid=ImgGn` when there is none.
5. Keep a URL only if it is a [Bing URL](#bing-urls) whose path starts with
   `/th/id/` and does not end in `.js` or `.svg` (case-insensitive).
   `https://th.bing.com/th/id/...` stays as it is.
6. Deduplicate by normalized URL.

`extractThidFromUrl` reads `thid` from `/th/id/<thid>` or `/th?id=<thid>` on a
Bing URL when `item.thid` is absent, and resolves Bing image URLs passed as
`ImageInput`. When no valid item remains, `parsePollResponse` throws
`No images found in response`.

## Bing URLs

`isBingUrl` in [`src/shared/url.ts`](../src/shared/url.ts) accepts a URL that
uses `https` and has the host `bing.com` or a subdomain of it.

## Errors

- A response to the start POST without a `Location` header throws
  `No redirect from Bing. Cookie may be invalid or expired.`
- A poll with `status` above `2` or an `errorMessage` throws `Bing error: ...`.
- The full table of thrown messages is in [Errors](errors.md).
