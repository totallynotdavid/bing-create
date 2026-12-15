import type {
  AspectRatio,
  Model,
  PhotoTool,
  Restyle,
  Template,
} from "./types.ts";

interface ModelConfig {
  mdl: number;
  aspectRatioMap: Record<AspectRatio, number>;
}

export interface PresetConfig {
  id: number;
  title: string;
  defaultAspectRatio: AspectRatio;
}

export const MAI_ASPECT_RATIOS: Record<AspectRatio, number> = {
  square: 1,
  landscape: 4,
  portrait: 5,
};

export const MODEL_CONFIGS: Record<Model, ModelConfig> = {
  mai: {
    mdl: 12,
    aspectRatioMap: MAI_ASPECT_RATIOS,
  },
  dalle3: {
    mdl: 0,
    aspectRatioMap: { square: 1, landscape: 2, portrait: 3 },
  },
  gpt4o: {
    mdl: 1,
    aspectRatioMap: { square: 1, landscape: 2, portrait: 3 },
  },
};

export const PHOTO_TOOLS: Record<PhotoTool, PresetConfig> = {
  "background-remover": {
    id: 9,
    title: "Background Remover",
    defaultAspectRatio: "square",
  },
  "image-enhancer": {
    id: 10,
    title: "Image Enhancer",
    defaultAspectRatio: "square",
  },
  "image-retouch": {
    id: 11,
    title: "Image Retouch",
    defaultAspectRatio: "square",
  },
  "image-expander": {
    id: 12,
    title: "Image Expander",
    defaultAspectRatio: "landscape",
  },
  "restore-old-photo": {
    id: 67,
    title: "Restore old photo",
    defaultAspectRatio: "portrait",
  },
};

export const TEMPLATES: Record<Template, PresetConfig> = {
  "holiday-minime": {
    id: 78,
    title: "Holiday Mini-Me",
    defaultAspectRatio: "square",
  },
  "pumpkin-mocha-season": {
    id: 66,
    title: "Pumpkin Mocha Season",
    defaultAspectRatio: "square",
  },
  "built-with-bricks": {
    id: 71,
    title: "Built with Bricks",
    defaultAspectRatio: "square",
  },
  "1990s-yearbook": {
    id: 57,
    title: "1990s Yearbook",
    defaultAspectRatio: "square",
  },
  "back-to-the-80s": {
    id: 70,
    title: "Back to the 80s",
    defaultAspectRatio: "portrait",
  },
  "line-to-life": {
    id: 69,
    title: "Line to Life",
    defaultAspectRatio: "square",
  },
  "professional-shot": {
    id: 58,
    title: "Professional Shot",
    defaultAspectRatio: "square",
  },
  "reading-friends": {
    id: 61,
    title: "Reading Friends",
    defaultAspectRatio: "square",
  },
  "knit-art": { id: 64, title: "Knit Art", defaultAspectRatio: "square" },
  "travel-poster": {
    id: 65,
    title: "Travel Poster",
    defaultAspectRatio: "square",
  },
  "instant-memory": {
    id: 60,
    title: "Instant Memory",
    defaultAspectRatio: "square",
  },
  "16bit-pixel-art": {
    id: 53,
    title: "16-Bit Pixel Art",
    defaultAspectRatio: "square",
  },
  "vinyl-toy": { id: 52, title: "Vinyl Toy", defaultAspectRatio: "square" },
  "acrylic-keychain": {
    id: 51,
    title: "Acrylic Keychain",
    defaultAspectRatio: "square",
  },
  "cute-sticker-pack": {
    id: 49,
    title: "Cute Sticker Pack",
    defaultAspectRatio: "square",
  },
  "anime-style": { id: 29, title: "Anime Style", defaultAspectRatio: "square" },
  "cartoon-style": {
    id: 31,
    title: "Cartoon Style",
    defaultAspectRatio: "square",
  },
  "oil-painting-style": {
    id: 28,
    title: "Oil Painting Style",
    defaultAspectRatio: "square",
  },
  "wow-sticker": { id: 39, title: "Wow Sticker", defaultAspectRatio: "square" },
  "duo-friendship-sticker": {
    id: 42,
    title: "Duo Friendship Sticker",
    defaultAspectRatio: "square",
  },
  "good-job-sticker": {
    id: 41,
    title: "Good Job Sticker",
    defaultAspectRatio: "square",
  },
  "wave-sticker": {
    id: 35,
    title: "Wave Sticker",
    defaultAspectRatio: "square",
  },
  "bye-sticker": { id: 36, title: "Bye Sticker", defaultAspectRatio: "square" },
  "group-celebration-sticker": {
    id: 43,
    title: "Group Celebration Sticker",
    defaultAspectRatio: "square",
  },
  "good-morning-sticker": {
    id: 37,
    title: "Good Morning Sticker",
    defaultAspectRatio: "square",
  },
  "lol-sticker": { id: 38, title: "LOL Sticker", defaultAspectRatio: "square" },
  "thank-you-sticker": {
    id: 40,
    title: "Thank You Sticker",
    defaultAspectRatio: "square",
  },
  "comedy-cast": { id: 34, title: "Comedy Cast", defaultAspectRatio: "square" },
  "product-spotlight": {
    id: 27,
    title: "Product Spotlight",
    defaultAspectRatio: "square",
  },
  "impressionist-painting-style": {
    id: 30,
    title: "Impressionist Painting Style",
    defaultAspectRatio: "square",
  },
  "watercolor-style": {
    id: 32,
    title: "Watercolor Style",
    defaultAspectRatio: "square",
  },
  "try-a-new-job": {
    id: 23,
    title: "Try a new job",
    defaultAspectRatio: "square",
  },
  "cuddly-plush-portrait": {
    id: 25,
    title: "Cuddly Plush Portrait",
    defaultAspectRatio: "square",
  },
  "cartoon-sticker": {
    id: 16,
    title: "Cartoon Sticker",
    defaultAspectRatio: "square",
  },
  "clay-buddy": { id: 17, title: "Clay Buddy", defaultAspectRatio: "square" },
  sketch: { id: 18, title: "Sketch", defaultAspectRatio: "square" },
  "ukiyoe-print": {
    id: 19,
    title: "Ukiyo-e Print",
    defaultAspectRatio: "square",
  },
  "coloring-page": {
    id: 20,
    title: "Coloring Page",
    defaultAspectRatio: "square",
  },
  "urban-twilight": {
    id: 50,
    title: "Urban Twilight",
    defaultAspectRatio: "square",
  },
  "happy-birthday": {
    id: 4,
    title: "Happy Birthday",
    defaultAspectRatio: "square",
  },
  congratulations: {
    id: 5,
    title: "Congratulations",
    defaultAspectRatio: "square",
  },
  "3d-family-character": {
    id: 6,
    title: "3D Family Character",
    defaultAspectRatio: "square",
  },
  "sticker-me": { id: 7, title: "Sticker Me", defaultAspectRatio: "square" },
  "me-as-a-toy": { id: 8, title: "Me As a Toy", defaultAspectRatio: "square" },
};

export const RESTYLE_STYLES: readonly Restyle[] = [
  "photoreal",
  "anime",
  "cartoon3d",
  "comic",
  "flatgraphic",
  "watercolor",
  "sketch",
  "retro",
];

export const ERROR_SCENARIOS: Record<number, string> = {
  1: "account suspended",
  2: "image missing",
  3: "prompt is too vague",
  4: "service unavailable",
  5: "insufficient credits",
  6: "rate limit reached",
  7: "unsupported region",
  8: "prompt is under review",
  9: "sign-in required",
  10: "creation limit reached",
  11: "creation limit reached",
  12: "content policy warning",
  13: "account permanently banned",
  14: "account suspension appeal required",
  15: "account suspended",
  16: "blocked by model",
  18: "request missed",
};

export const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 Edg/136.0.0.0";
