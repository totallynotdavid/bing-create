export type Model = "mai" | "dalle3" | "gpt4o";
export type AspectRatio = "square" | "landscape" | "portrait";

export type PhotoTool =
  | "background-remover"
  | "image-enhancer"
  | "image-retouch"
  | "image-expander"
  | "restore-old-photo";

export type Restyle =
  | "photoreal"
  | "anime"
  | "cartoon3d"
  | "comic"
  | "flatgraphic"
  | "watercolor"
  | "sketch"
  | "retro";

export type Template =
  | "holiday-minime"
  | "pumpkin-mocha-season"
  | "built-with-bricks"
  | "1990s-yearbook"
  | "back-to-the-80s"
  | "line-to-life"
  | "professional-shot"
  | "reading-friends"
  | "knit-art"
  | "travel-poster"
  | "instant-memory"
  | "16bit-pixel-art"
  | "vinyl-toy"
  | "acrylic-keychain"
  | "cute-sticker-pack"
  | "anime-style"
  | "cartoon-style"
  | "oil-painting-style"
  | "wow-sticker"
  | "duo-friendship-sticker"
  | "good-job-sticker"
  | "wave-sticker"
  | "bye-sticker"
  | "group-celebration-sticker"
  | "good-morning-sticker"
  | "lol-sticker"
  | "thank-you-sticker"
  | "comedy-cast"
  | "product-spotlight"
  | "impressionist-painting-style"
  | "watercolor-style"
  | "try-a-new-job"
  | "cuddly-plush-portrait"
  | "cartoon-sticker"
  | "clay-buddy"
  | "sketch"
  | "ukiyoe-print"
  | "coloring-page"
  | "urban-twilight"
  | "happy-birthday"
  | "congratulations"
  | "3d-family-character"
  | "sticker-me"
  | "me-as-a-toy";

export type BinaryImage = Uint8Array | ArrayBuffer | Blob;

export interface UploadedImage {
  bcid: string;
}

export interface CreatedImage {
  thid: string;
}

export type ImageInput = BinaryImage | UploadedImage | CreatedImage | string;

export interface Timeouts {
  generationMs?: number;
  pollingMs?: number;
  requestMs?: number;
}

export interface UploadImageOptions {
  cookie: string;
  timeouts?: Pick<Timeouts, "requestMs">;
}

export interface CreateImagesOptions {
  cookie: string;
  model?: Model;
  aspectRatio?: AspectRatio;
  image?: ImageInput;
  watermark?: boolean;
  timeouts?: Timeouts;
}

export interface ApplyToolOptions {
  cookie: string;
  aspectRatio?: AspectRatio;
  watermark?: boolean;
  timeouts?: Timeouts;
}

export interface ApplyTemplateOptions {
  cookie: string;
  prompt?: string;
  aspectRatio?: AspectRatio;
  watermark?: boolean;
  timeouts?: Timeouts;
}

export interface RestyleImagesOptions {
  cookie: string;
  aspectRatio?: AspectRatio;
  timeouts?: Timeouts;
}

export interface ImageResult {
  url: string;
  thid: string;
  suggestedFilename: string;
}
