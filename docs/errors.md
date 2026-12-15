# Errors

Every exported function rejects with an `Error` whose message names the cause.
All input validation runs before any HTTP request is sent.

| Message                                                                      | Cause                                                                           |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `Prompt must be a non-empty string`                                          | The prompt is not a string, is empty, or is only whitespace.                    |
| `options.cookie is required and must be a non-empty string`                  | The cookie is missing, empty, or only whitespace.                               |
| `options.model must be one of: <names>`                                      | `model` is not `mai`, `dalle3` or `gpt4o`.                                      |
| `options.aspectRatio must be one of: <names>`                                | `aspectRatio` is not `square`, `landscape` or `portrait`.                       |
| `options.watermark must be a boolean`                                        | `watermark` is defined and is not `true` or `false`.                            |
| `options.timeouts must be an object`                                         | `timeouts` is defined and is `null`, an array, or a primitive.                  |
| `options.timeouts.<field> must be a finite number of 0 or more`              | A timeout is not a finite non-negative number.                                  |
| `tool must be one of: <names>`                                               | `tool` is not one of the five `PhotoTool` names.                                |
| `template must be one of: <names>`                                           | `template` is not one of the `Template` names.                                  |
| `style must be one of: <names>`                                              | `style` is not one of the eight `Restyle` names.                                |
| `<input> must not be empty`                                                  | A `Uint8Array`, `ArrayBuffer`, `Blob` or `data:` URI holds zero bytes.          |
| `<input> string must be a data:image/...;base64,... URI`                     | `uploadImage` received a string that is not a base64 image data URI.            |
| `<input> string must be a data:image/...;base64,... URI or a Bing image URL` | An `ImageInput` string is neither a data URI nor a Bing `/th/id/` or `/th` URL. |
| `<input> must be a Bing image URL or { thid }`                               | `restyleImages` received an input that is not a Bing creation reference.        |
| `<input> cannot specify both bcid and thid`                                  | An object passed as `ImageInput` has both `bcid` and `thid`.                    |
| `<input>.bcid must be a non-empty string`                                    | `{ bcid }` has an empty or non-string `bcid`.                                   |
| `<input>.thid must be a non-empty string`                                    | `{ thid }` has an empty or non-string `thid`.                                   |
| `Bing upload error: <reason>`                                                | `/images/create/upload` returned an error or omitted `bcid`.                    |
| `No redirect from Bing. Cookie may be invalid or expired.`                   | The start POST got no `Location` header.                                        |
| `Failed to extract request ID from: <url>`                                   | The redirect URL has no `id` parameter.                                         |
| `Request timed out after <ms>ms`                                             | One HTTP request exceeded `requestMs`, or the time left in `generationMs`.      |
| `Image generation timed out after <s>s`                                      | Polling ran for `generationMs` without a completed result.                      |
| `HTTP <status>: <statusText>`                                                | An upload or poll request returned a non-2xx status.                            |
| `Bing error: <reason>`                                                       | A poll returned an `errorMessage` or a failure `status` / `errorScenario`.      |
| `Unexpected response from Bing: <first 200 characters>`                      | A poll returned non-empty text that is not valid JSON.                          |
| `Unexpected JSON response from Bing: <first 200 characters>`                 | A poll returned JSON without `status` or `errorMessage`.                        |
| `No images found in response`                                                | `status: 2` carried no valid Bing image URL.                                    |

Network failures from `fetch` propagate unchanged. What the library reads from
Bing to raise these is in [Bing API](bing-api.md#errors).
