import type {
  QwenImage21Pipeline,
  Flux2KleinPipeline,
  Flux3DistilledModularPipeline,
  KandinskyImageSRModularPipeline,
  WanPipeline,
  AceStepPipeline,
  DreamLiteMobilePipeline,
  Ideogram46Pipeline,
  AnyDiffusionPipeline,
  AnyModularPipeline,
  RawImage,
} from '@huggingface/diffusers'
import {
  DiffusionPipeline,
  ModularPipeline,
  Generator,
  FirstBlockCacheConfig,
  FlowMatchEulerDiscreteScheduler,
  export_to_video,
  type LoadProgressEvent,
  type PipelineProgressCallback,
} from '@huggingface/diffusers'
import {
  dimensions,
  promptText,
  errorText,
  gb,
  model,
  type Recipe,
  type WorkRequest,
  type Reply,
} from './domain'

const send = (msg: Reply) => self.postMessage(msg)
const report = (text: string, fraction?: number, preview?: Blob) =>
  send({ type: 'progress', text, fraction, preview })
let last = 0
function progress(x: LoadProgressEvent) {
  if (performance.now() - last < 120 && x.phase === 'download') return
  last = performance.now()
  const part = x.component?.replaceAll('_', ' ') || 'model'
  report(
    (x.fromCache ? 'Reading ' : x.phase === 'download' ? 'Downloading ' : 'Preparing ') +
      part +
      (x.loaded ? ' · ' + gb(x.loaded) + (x.total ? ' of ' + gb(x.total) : '') : ''),
    x.total && x.loaded ? Math.min(1, x.loaded / x.total) : undefined,
  )
}
const stage: PipelineProgressCallback = (s, n, total) => {
  const labels = {
    vae_encoder: 'Encoding image',
    vision_encoder: 'Reading references',
    text_encoder: 'Encoding prompt',
    condition_encoder: 'Preparing conditions',
    transformer: 'Running transformer',
    unet: 'Running denoiser',
    denoise: 'Generating',
    vae: 'Decoding media',
  }
  report(labels[s] + (n && total ? ' · ' + n + ' / ' + total : ''), n && total ? n / total : undefined)
}
async function pixels(blob: Blob) {
  const b = await createImageBitmap(blob)
  try {
    if (b.width * b.height > 24000000) throw Error('Choose an image smaller than 24 megapixels.')
    const c = new OffscreenCanvas(b.width, b.height),
      ctx = c.getContext('2d')!
    ctx.drawImage(b, 0, 0)
    return ctx.getImageData(0, 0, c.width, c.height)
  } finally {
    b.close()
  }
}
const options = (r: Recipe) =>
  r.model === 'qwen' && r.quant ? { gguf_file: 'qwen-image-2.1-turbo-Q3_K_M.gguf' } : {}
const pipeline = (r: Recipe) =>
  r.model === 'flux' || r.model === 'sr' ? ModularPipeline : DiffusionPipeline
async function available(r: Recipe) {
  if (!(await navigator.gpu?.requestAdapter()))
    throw Error(
      'WebGPU is unavailable. Try a recent Chrome or Edge browser with hardware acceleration enabled.',
    )
  report('Checking device compatibility')
  const result = await pipeline(r).checkAvailability(model(r.model).repo, options(r))
  if (!result.ok) throw Error(result.reason || 'This model cannot run on this device.')
  if (
    r.model === 'wan' &&
    (typeof VideoEncoder === 'undefined' ||
      !(
        await VideoEncoder.isConfigSupported({
          codec: 'avc1.42001f',
          ...dimensions(r),
          framerate: 16,
          bitrate: 3500000,
        })
      ).supported)
  )
    throw Error('H.264 video encoding is unavailable in this browser.')
}
// The preview SDK resolves a heterogeneous class at runtime. Isolate that boundary from application types.
type Adapters = {
  bonsai: Flux2KleinPipeline
  sr: KandinskyImageSRModularPipeline
  dream: DreamLiteMobilePipeline
  flux: Flux3DistilledModularPipeline
  wan: WanPipeline
  ace: AceStepPipeline
  qwen: QwenImage21Pipeline
  ideo: Ideogram46Pipeline
}
function adapter<K extends keyof Adapters>(id: K): Adapters[K] {
  if (!pipe || prepared !== id) throw Error('Prepare the selected model before generating.')
  return pipe as Adapters[K]
}
let pipe: AnyDiffusionPipeline | AnyModularPipeline | undefined,
  prepared: Recipe['model'] | undefined,
  identity = '',
  controller: AbortController | undefined
async function release() {
  const old = pipe
  pipe = undefined
  prepared = undefined
  identity = ''
  await old?.dispose()
}
async function prepare(r: Recipe, signal: AbortSignal, token?: string) {
  const key = [r.model, r.memory, r.cache, r.quant, r.lora, r.shift].join('-')
  if (identity === key && pipe) return
  await release()
  await available(r)
  signal.throwIfAborted()
  const cfg = {
    ...options(r),
    device_map: r.memory === 'Performance' ? ('webgpu' as const) : ('cpu' as const),
    signal,
    progress_callback: progress,
    ...(token ? { token } : {}),
    ...(r.model === 'sr' ? { dtype: 'bfloat16' as const } : {}),
  }
  pipe = await pipeline(r).from_pretrained(model(r.model).repo, cfg)
  prepared = r.model
  if (r.memory !== 'Performance') pipe.enable_model_cpu_offload()
  if (r.model === 'qwen' && r.shift)
    adapter('qwen').scheduler = FlowMatchEulerDiscreteScheduler.from_config(
      adapter('qwen').scheduler.config,
      { shift: 1 },
    )
  if (r.model === 'wan' && r.cache)
    adapter('wan').transformer.enable_cache(new FirstBlockCacheConfig({ threshold: 0.05 }))
  if (r.model === 'wan' && r.lora) {
    report('Loading CausVid adapter')
    await adapter('wan').load_lora_weights('Kijai/WanVideo_comfy')
  }
  identity = key
}
async function render(
  r: Recipe,
  refs: Blob[],
  signal: AbortSignal,
): Promise<{ blob: Blob; details: string }> {
  const base = {
    prompt: promptText(r),
    num_inference_steps: r.steps,
    signal,
    generator: new Generator().manual_seed(r.seed),
    progress_callback: stage,
  }
  const dims = dimensions(r)
  if (r.model === 'ace') {
    const { audios } = await adapter('ace')({
      ...base,
      lyrics: r.lyrics,
      audio_duration: r.duration,
      bpm: r.bpm,
      keyscale: r.key,
    })
    return { blob: await audios[0].toBlob(), details: r.duration + ' s · ' + r.bpm + ' BPM · ' + r.key }
  }
  if (r.model === 'wan') {
    const { frames } = await adapter('wan')({
      ...base,
      ...dims,
      negative_prompt: r.negative,
      num_frames: 16 * r.duration + 1,
      num_inference_steps: r.lora ? 4 : r.steps,
      guidance_scale: r.lora ? 1 : 5,
    })
    report('Encoding MP4')
    return {
      blob: await export_to_video(frames[0], undefined, 16),
      details: dims.width + ' × ' + dims.height + ' · ' + frames[0].length + ' frames · 16 fps',
    }
  }
  const images = await Promise.all(refs.map(pixels))
  const config = { ...base, ...dims }
  let raw: RawImage
  switch (r.model) {
    case 'sr':
      ;[raw] = await adapter('sr')({
        image: images[0],
        upscale_factor: r.scale,
        creativity: r.creativity,
        signal,
        progress_callback: stage,
      })
      break
    case 'flux':
      ;[raw] = await adapter('flux')({ ...config, output: 'images' })
      break
    case 'qwen': {
      const live = r.preview
        ? {
            callback_on_step_end_tensor_inputs: ['latents'] as const,
            callback_on_step_end: async (
              p: QwenImage21Pipeline,
              i: number,
              _t: number,
              k: { latents?: Float32Array },
            ) => {
              if (k.latents && i < r.steps - 1) {
                const result = await p.decode_latents(k.latents, dims)
                report(
                  'Preview · ' + (i + 1) + ' / ' + r.steps,
                  (i + 1) / r.steps,
                  await result.toBlob(),
                )
              }
            },
          }
        : {}
      raw = (await adapter('qwen')({ ...config, ...(images.length ? { image: images } : {}), ...live }))
        .images[0]
      break
    }
    case 'dream':
      raw = (await adapter('dream')(config)).images[0]
      break
    case 'ideo':
      raw = (await adapter('ideo')(config)).images[0]
      break
    case 'bonsai':
      raw = (await adapter('bonsai')(config)).images[0]
      break
  }
  report('Saving image')
  const blob = await raw.toBlob()
  const bmp = await createImageBitmap(blob)
  const details = bmp.width + ' × ' + bmp.height + ' · ' + r.steps + (r.steps === 1 ? ' step' : ' steps')
  bmp.close()
  return { blob, details }
}
self.onmessage = async ({
  data,
}: MessageEvent<WorkRequest | { cancel: boolean } | { dispose: boolean }>) => {
  if ('cancel' in data) {
    controller?.abort()
    return
  }
  if ('dispose' in data) {
    await release()
    self.close()
    return
  }
  const { job, refs, token } = data
  const { r } = job
  controller = new AbortController()
  const signal = controller.signal
  try {
    if (job.action === 'check') {
      await available(r)
      send({ type: 'done', details: 'Compatible' })
      return
    }
    await prepare(r, signal, token)
    signal.throwIfAborted()
    send({ type: 'ready', id: r.model })
    if (job.action === 'prepare') {
      send({ type: 'done', details: 'Model prepared' })
      return
    }
    report('Starting inference')
    const start = performance.now(),
      result = await render(r, refs, signal)
    signal.throwIfAborted()
    send({ type: 'done', ...result, elapsed: (performance.now() - start) / 1000 })
  } catch (e) {
    await release().catch(() => {})
    send({ type: 'error', message: errorText(e) })
  }
}
