import {
  MAI_ASPECT_RATIOS,
  MODEL_CONFIGS,
  PHOTO_TOOLS,
  RESTYLE_STYLES,
  TEMPLATES,
} from "./constants.ts";
import { generateFilename } from "./image/filename.ts";
import {
  type GenerationParams,
  initiateGeneration,
  pollForResults,
} from "./image/generate.ts";
import {
  parseCreationThid,
  parseImageAttachment,
  parseUploadInput,
  resolveAttachment,
  uploadSource,
} from "./image/upload.ts";
import {
  type ResolvedTimeouts,
  oneOf,
  resolveTimeouts,
  validateCookie,
  validatePrompt,
  validateWatermark,
} from "./shared/options.ts";
import type {
  ApplyTemplateOptions,
  ApplyToolOptions,
  AspectRatio,
  BinaryImage,
  CreatedImage,
  CreateImagesOptions,
  ImageInput,
  ImageResult,
  Model,
  PhotoTool,
  Restyle,
  RestyleImagesOptions,
  Template,
  UploadedImage,
  UploadImageOptions,
} from "./types.ts";

const ASPECT_RATIOS = Object.keys(MAI_ASPECT_RATIOS) as AspectRatio[];
const MODELS = Object.keys(MODEL_CONFIGS) as Model[];
const TOOL_NAMES = Object.keys(PHOTO_TOOLS) as PhotoTool[];
const TEMPLATE_NAMES = Object.keys(TEMPLATES) as Template[];

export async function uploadImage(
  image: BinaryImage | string,
  options: UploadImageOptions,
): Promise<UploadedImage> {
  const cookie = validateCookie(options?.cookie);
  const timeouts = resolveTimeouts(options.timeouts);
  const source = parseUploadInput("image", image);
  const bcid = await uploadSource(source, cookie, timeouts.requestMs);
  return { bcid };
}

export async function createImages(
  prompt: string,
  options: CreateImagesOptions,
): Promise<ImageResult[]> {
  validatePrompt(prompt);
  const cookie = validateCookie(options?.cookie);
  const model = oneOf("options.model", options.model, MODELS, "mai");
  const config = MODEL_CONFIGS[model];
  const aspectRatio = oneOf(
    "options.aspectRatio",
    options.aspectRatio,
    Object.keys(config.aspectRatioMap) as AspectRatio[],
    "square",
  );
  const watermark = validateWatermark(options.watermark);
  const timeouts = resolveTimeouts(options.timeouts);
  const parsedAttachment =
    options.image !== undefined
      ? parseImageAttachment("options.image", options.image)
      : undefined;

  const attachment = parsedAttachment
    ? await resolveAttachment(parsedAttachment, cookie, timeouts.requestMs)
    : undefined;

  return runGeneration(
    {
      kind: "prompt",
      prompt,
      mdl: config.mdl,
      ar: config.aspectRatioMap[aspectRatio],
      watermark,
      attachment,
    },
    prompt,
    cookie,
    timeouts,
  );
}

export async function applyTool(
  tool: PhotoTool,
  image: ImageInput,
  options: ApplyToolOptions,
): Promise<ImageResult[]> {
  const selectedTool = oneOf("tool", tool, TOOL_NAMES);
  const preset = PHOTO_TOOLS[selectedTool];
  const parsedAttachment = parseImageAttachment("image", image);
  const cookie = validateCookie(options?.cookie);
  const aspectRatio = oneOf(
    "options.aspectRatio",
    options.aspectRatio,
    ASPECT_RATIOS,
    preset.defaultAspectRatio,
  );
  const watermark = validateWatermark(options.watermark);
  const timeouts = resolveTimeouts(options.timeouts);

  const attachment = await resolveAttachment(
    parsedAttachment,
    cookie,
    timeouts.requestMs,
  );

  return runGeneration(
    {
      kind: "prompt",
      prompt: preset.title,
      mdl: MODEL_CONFIGS.mai.mdl,
      ar: MAI_ASPECT_RATIOS[aspectRatio],
      watermark,
      attachment,
      templateId: preset.id,
    },
    selectedTool,
    cookie,
    timeouts,
  );
}

export async function applyTemplate(
  template: Template,
  image: ImageInput,
  options: ApplyTemplateOptions,
): Promise<ImageResult[]> {
  const selectedTemplate = oneOf("template", template, TEMPLATE_NAMES);
  const preset = TEMPLATES[selectedTemplate];
  const parsedAttachment = parseImageAttachment("image", image);
  const cookie = validateCookie(options?.cookie);
  const customPrompt =
    options.prompt !== undefined ? validatePrompt(options.prompt) : undefined;
  const aspectRatio = oneOf(
    "options.aspectRatio",
    options.aspectRatio,
    ASPECT_RATIOS,
    preset.defaultAspectRatio,
  );
  const watermark = validateWatermark(options.watermark);
  const timeouts = resolveTimeouts(options.timeouts);

  const attachment = await resolveAttachment(
    parsedAttachment,
    cookie,
    timeouts.requestMs,
  );

  return runGeneration(
    {
      kind: "prompt",
      prompt: customPrompt ?? preset.title,
      mdl: MODEL_CONFIGS.mai.mdl,
      ar: MAI_ASPECT_RATIOS[aspectRatio],
      watermark,
      attachment,
      templateId: preset.id,
    },
    customPrompt ?? selectedTemplate,
    cookie,
    timeouts,
  );
}

export async function restyleImages(
  image: CreatedImage | string,
  style: Restyle,
  options: RestyleImagesOptions,
): Promise<ImageResult[]> {
  const cnthid = parseCreationThid("image", image);
  const selectedStyle = oneOf("style", style, RESTYLE_STYLES);
  const cookie = validateCookie(options?.cookie);
  const aspectRatio = oneOf(
    "options.aspectRatio",
    options.aspectRatio,
    ASPECT_RATIOS,
    "square",
  );
  const timeouts = resolveTimeouts(options.timeouts);

  return await runGeneration(
    {
      kind: "restyle",
      cnthid,
      style: selectedStyle,
      ar: MAI_ASPECT_RATIOS[aspectRatio],
    },
    selectedStyle,
    cookie,
    timeouts,
  );
}

async function runGeneration(
  params: GenerationParams,
  filenameLabel: string,
  cookie: string,
  timeouts: ResolvedTimeouts,
): Promise<ImageResult[]> {
  const requestId = await initiateGeneration(
    params,
    cookie,
    timeouts.requestMs,
  );
  const cnthid =
    params.kind === "restyle"
      ? params.cnthid
      : params.attachment?.kind === "cnthid"
        ? params.attachment.cnthid
        : undefined;
  const images = await pollForResults(requestId, cookie, timeouts, cnthid);

  return images.map(({ url, thid }, index) => ({
    url,
    thid,
    suggestedFilename: generateFilename(filenameLabel, index),
  }));
}
