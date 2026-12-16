import { z } from 'zod'
export const modes = ['Image', 'Edit', 'Upscale', 'Video', 'Music'] as const
export type Mode = (typeof modes)[number]
export const kinds = ['Image', 'Video', 'Music'] as const
export type Kind = (typeof kinds)[number]
export const kindOf = (m: Mode): Kind => (m === 'Music' || m === 'Video' ? m : 'Image')
export const modelIds = ['bonsai', 'dream', 'sr', 'wan', 'qwen', 'ideo', 'ace', 'flux'] as const
export type ModelID = (typeof modelIds)[number]
export interface Model {
  id: ModelID
  name: string
  repo: string
  size: number
  license: string
  modes: Mode[]
  steps: number
  about: string
}
export const models: Model[] = [
  {
    id: 'bonsai',
    name: 'Bonsai Image',
    size: 3.9,
    steps: 4,
    modes: ['Image'],
    repo: 'prism-ml/bonsai-image-ternary-4B-mlx-2bit',
    license: 'Apache 2.0',
    about: 'A compact starting point for everyday images.',
  },
  {
    id: 'dream',
    name: 'DreamLite',
    size: 3.6,
    steps: 4,
    modes: ['Image'],
    repo: 'carlofkl/DreamLite-mobile',
    license: 'CC BY-NC 4.0 · Non-commercial',
    about: 'Lightweight image generation for smaller devices.',
  },
  {
    id: 'sr',
    name: 'Kandinsky ImageSR 2.0',
    size: 4.4,
    steps: 1,
    modes: ['Upscale'],
    repo: 'kandinskylab/Kandinsky-ImageSR-2.0-GGUF',
    license: 'MIT',
    about: 'Enhance detail or enlarge a source by 2× or 4×.',
  },
  {
    id: 'wan',
    name: 'Wan 2.1',
    size: 6.7,
    steps: 30,
    modes: ['Video'],
    repo: 'Wan-AI/Wan2.1-T2V-1.3B-Diffusers',
    license: 'Apache 2.0',
    about: 'Compose short, silent clips from a scene description.',
  },
  {
    id: 'qwen',
    name: 'Qwen-Image 2.1 Turbo',
    size: 9.3,
    steps: 8,
    modes: ['Image', 'Edit'],
    repo: 'unsloth/Qwen-Image-2.1-Turbo-GGUF',
    license: 'Qwen · Research and evaluation only',
    about: 'Generate images, combine references and edit details.',
  },
  {
    id: 'ideo',
    name: 'Ideogram 4.6',
    size: 9.7,
    steps: 12,
    modes: ['Image'],
    repo: 'ideogram-ai/Ideogram-4.6-dev-nf4',
    license: 'Gated · Non-commercial',
    about: 'Render typography, posters and text-rich scenes.',
  },
  {
    id: 'ace',
    name: 'ACE-Step 1.5 XL Turbo',
    size: 10.8,
    steps: 8,
    modes: ['Music'],
    repo: 'ACE-Music/acestep-v15-xl-turbo-diffusers',
    license: 'MIT',
    about: 'Score a scene with instrumentals or original lyrics.',
  },
  {
    id: 'flux',
    name: 'FLUX.3 Klein',
    size: 13.1,
    steps: 16,
    modes: ['Image'],
    repo: 'unsloth/flux-3-image-klein-GGUF',
    license: 'FLUX Kommunity · Terms apply',
    about: 'Detailed compositions with a larger memory footprint.',
  },
]
export const model = (id: ModelID) => models.find((m) => m.id === id)!
export const styles = {
  Original: '',
  Cinematic:
    'Widescreen cinema still, dramatic directional lighting, nuanced shadows and subtle 35mm grain.',
  Editorial: 'Editorial photography, natural window light and a restrained color palette.',
  Watercolor: 'Translucent watercolor washes on textured cold-pressed paper with soft edges.',
  Ink: 'Expressive ink drawing, tapered brush lines, bold silhouettes and negative space.',
  Clay: 'Handcrafted clay miniature under soft studio lighting with tactile details.',
}
export const recipeSchema = z
  .object({
    mode: z.enum(modes),
    style: z
      .enum(['Original', 'Cinematic', 'Editorial', 'Watercolor', 'Ink', 'Clay'])
      .default('Original'),
    model: z.enum(modelIds),
    prompt: z.string().max(12000),
    negative: z.string().max(8000),
    seed: z.number().int().min(-1).max(4294967295),
    steps: z.number().int().min(1).max(100),
    ratio: z.enum(['16:9', '1:1', '9:16', '4:3', '3:4']),
    quality: z.enum(['Draft', 'Full']),
    refs: z.array(z.string().max(80)).max(5),
    scale: z.union([z.literal(1), z.literal(2), z.literal(4)]),
    creativity: z.number().min(0).max(8),
    duration: z.number().int().min(1).max(120),
    bpm: z.number().int().min(30).max(260),
    key: z.string().max(24),
    lyrics: z.string().max(8000),
    memory: z.enum(['Automatic', 'Low memory', 'Performance']),
    cache: z.boolean(),
    lora: z.boolean(),
    quant: z.boolean(),
    preview: z.boolean(),
    shift: z.boolean(),
    benchmark: z.boolean(),
  })
  .refine((r) => model(r.model).modes.includes(r.mode), 'Model does not support this mode')
  .refine(
    (r) => r.mode !== 'Video' || (r.duration <= 5 && ['16:9', '9:16'].includes(r.ratio)),
    'Invalid clip settings',
  )
export type Recipe = z.infer<typeof recipeSchema>
export function draft(mode: Mode, id?: ModelID): Recipe {
  const m = id ? model(id) : models.find((a) => a.modes.includes(mode))!
  return {
    mode,
    style: 'Original',
    model: m.id,
    prompt: mode === 'Upscale' ? 'Enhance the original image' : '',
    negative: '',
    seed: -1,
    steps: m.steps,
    ratio: '16:9',
    quality: 'Draft',
    refs: [],
    scale: 2,
    creativity: 2,
    duration: mode === 'Video' ? 5 : 15,
    bpm: 90,
    key: 'D major',
    lyrics: '',
    memory: 'Automatic',
    cache: false,
    lora: false,
    quant: false,
    preview: false,
    shift: false,
    benchmark: false,
  }
}
export function promptText(r: Recipe) {
  const extra = r.mode === 'Image' || r.mode === 'Edit' ? styles[r.style] : undefined
  return extra ? r.prompt.trim() + '\n' + extra : r.prompt
}
export const dimensions = (r: Recipe) => {
  const wide = r.mode === 'Video',
    full = r.quality === 'Full'
  let w = full ? 1024 : 512,
    h = w
  if (wide) {
    w = full ? 768 : 512
    h = full ? 432 : 288
  } else if (r.ratio !== '1:1') {
    const landscape = r.ratio === '16:9' || r.ratio === '9:16'
    w = full
      ? landscape
        ? r.model === 'qwen'
          ? 1536
          : 1280
        : 1152
      : landscape
        ? r.model === 'qwen'
          ? 512
          : 768
        : 640
    h = landscape ? (w * 9) / 16 : (w * 3) / 4
  }
  return r.ratio === '9:16' || r.ratio === '3:4' ? { width: h, height: w } : { width: w, height: h }
}
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export const uid = () => crypto.randomUUID() as string
export const gb = (v: number) =>
  v >= 1e9
    ? (v / 1e9).toFixed(2) + ' GB'
    : v >= 1e6
      ? (v / 1e6).toFixed(1) + ' MB'
      : Math.round(v / 1e3) + ' KB'
export const title = 'Uncloud Studio — Imagination Runs Locally'
export const message =
  'Generate images, videos and music directly in your browser, powered by your own hardware.'
export type Project = { id: string; name: string; updated: number; example?: boolean }
export type Asset = {
  id: string
  pid: string
  at: number
  name: string
  recipe: Recipe
  kind: Kind
  src?: string
  thumb?: string
  fav?: boolean
  removed?: number
  ref?: boolean
  mime: string
  details: string
  bytes?: number
  elapsed?: number
  example?: boolean
}
export type Job = {
  id: string
  pid: string
  at: number
  r: Recipe
  action: 'prepare' | 'create' | 'check'
  state: 'Waiting' | 'Working' | 'Completed' | 'Failed' | 'Cancelled' | 'Interrupted'
  reason?: string
  asset?: string
  elapsed?: number
  details?: string
}
export const sample = 'crossing'
export const samples: Asset[] = [
  [
    'night',
    'Blue hour',
    'Image',
    'An orange passenger ferry crossing deep indigo water before dawn, long white wake, warm window lights, cinematic aerial photograph, fine film grain.',
    'Cinematic still',
  ],
  [
    'mist',
    'First light',
    'Image',
    'The same orange ferry in soft morning haze, luminous gold water and a gentle pastel sky, photographed from above.',
    'Alternate lighting',
  ],
  [
    'passage',
    'The passage',
    'Video',
    'A vivid orange ferry glides across dark indigo water at dawn, distant mountain silhouettes, glimmering reflections, a steady tracking shot.',
    '5 s · 1280 × 720 · 24 fps',
  ],
  [
    'score',
    'Still waters',
    'Music',
    'A quiet ambient crossing before sunrise. Felt piano, slowly shifting warm synth chords, distant chimes, soft bass and the sound of water. Instrumental.',
    '15 s · D major · 64 BPM',
  ],
].map(([id, name, k, prompt, details], i) => ({
  id,
  pid: sample,
  at: 0,
  name,
  details,
  kind: k as Kind,
  recipe: { ...draft(k as Mode), prompt, seed: 13 + i, bpm: 64 },
  src: ['/night.webp', '/mist.webp', '/night.mp4', '/night.wav'][i],
  thumb: ['/night.webp', '/mist.webp', '/dawn.webp', '/score.webp'][i],
  mime: ['image/webp', 'image/webp', 'video/mp4', 'audio/wav'][i],
  example: true,
}))
export const ext = (mime: string) =>
  mime === 'audio/wav' || mime === 'audio/x-wav'
    ? 'wav'
    : mime.split('/')[1]?.replace('jpeg', 'jpg') || 'bin'
export const safe = (s: string) =>
  s
    .trim()
    .replace(/[^\p{L}\d_.-]+/gu, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 65)
    .toLowerCase() || 'uncloud'
export const errorText = (e: unknown) =>
  (e instanceof Error ? e.message : String(e)).replace(/hf_[\w-]+/g, '[private]').slice(0, 400)
export type Status = { text: string; fraction?: number; preview?: Blob }
export type WorkRequest = { job: Job; refs: Blob[]; token?: string }
export type Reply =
  | ({ type: 'progress' } & Status)
  | { type: 'ready'; id: ModelID }
  | { type: 'done'; blob?: Blob; elapsed?: number; details?: string }
  | { type: 'error'; message: string }
