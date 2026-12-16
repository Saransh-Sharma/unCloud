# Models, Engine and Labs

[User guide](user-guide.md) · [Troubleshooting](troubleshooting.md) · [Device test results](../VERIFICATION.md)

## Pick a model

Open **Models** and use the monitor icon on a card to check SDK compatibility. Use **Use in Studio** to select a model for a draft, or use the download icon to prepare it without submitting a prompt. Review the size, access terms and disk space before confirming. A compatibility check can fetch metadata. It does not install the weights or establish that a full run fits in memory.

The table reflects the [application catalog](../src/domain.ts). Each name links to the exact upstream repository configured in this build. Review the current model card and applicable base model and adapter terms before using a result. The license column summarizes the app’s labels.

| Model | Studio mode | Approximate transfer | Default steps | Access and terms shown in Studio |
| --- | --- | ---: | ---: | --- |
| [Bonsai Image](https://huggingface.co/prism-ml/bonsai-image-ternary-4B-mlx-2bit) | Image | 3.9 GB | 4 | Apache 2.0 |
| [DreamLite](https://huggingface.co/carlofkl/DreamLite-mobile) | Image | 3.6 GB | 4 | CC BY-NC 4.0, non-commercial |
| [Kandinsky ImageSR 2.0](https://huggingface.co/kandinskylab/Kandinsky-ImageSR-2.0-GGUF) | Upscale | 4.4 GB | 1 | MIT |
| [Wan 2.1](https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B-Diffusers) | Video | 6.7 GB | 30 | Apache 2.0 for the base model |
| [Qwen-Image 2.1 Turbo](https://huggingface.co/unsloth/Qwen-Image-2.1-Turbo-GGUF) | Image, Edit | 9.3 GB | 8 | Research and evaluation only |
| [Ideogram 4.6](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev-nf4) | Image | 9.7 GB | 12 | Approval required, non-commercial |
| [ACE-Step 1.5 XL Turbo](https://huggingface.co/ACE-Music/acestep-v15-xl-turbo-diffusers) | Music | 10.8 GB | 8 | MIT |
| [FLUX.3 Klein](https://huggingface.co/unsloth/flux-3-image-klein-GGUF) | Image | 13.1 GB | 16 | FLUX Kommunity terms apply |

**Start with Bonsai Image.** It is the one checkpoint tested through a complete hosted generation on the reference Mac. The other seven passed the SDK device check on that machine. The estimates add up to about 61.5 GB before accounting for shared files, extra downloads or archive space. Only prepare the checkpoint you intend to use.

### Gated access

For Ideogram, sign in to Hugging Face and request access on the linked model page. Once approved, use a read token scoped to the necessary repository. Enter it only in **Prepare model → Hugging Face read token**. The application passes it to the runtime for the authorized job. It is excluded from stored recipes and archives. A new job that needs to reload the model can request it again. Revoke a token on Hugging Face if it is exposed.

Open checkpoints require no paid inference account or inference API key. Usage restrictions on weights or adapters can still apply even when a file downloads without authentication.

## Read the Engine panel

Select **Local engine** in the header. On a narrow screen this can appear as a small dot. **Run diagnostics** requests a WebGPU adapter, checks local data stores, requests a small public Hub configuration file and exercises worker MP4 and WAV encoding. **Export device report** downloads JSON with browser and device details for troubleshooting.

| Indicator | Meaning |
| --- | --- |
| WebGPU available | The browser returned an adapter. The model may still exceed device limits. |
| Max buffer | Largest individual allocation reported by the adapter. Free GPU memory is unknown. |
| Available browser quota | Estimated space the browser may permit. Check actual free disk space separately. |
| Cached or On device | The app recognized some weight ranges, or the model is loaded. A transfer can still be incomplete. |
| Loaded in memory | This tab has a prepared pipeline. Reusing compatible settings avoids a full reload. |
| Current job | The current stage or measured component progress. Counters can restart when the stage changes. |
| Last generation | Elapsed inference and media encoding time. Preparation and queue wait are separate. |

### Select a memory mode

**Settings → Memory mode** affects newly submitted jobs. Every mode uses WebGPU for inference.

- **Automatic** stages components in CPU memory and uses model CPU offloading. Start here.
- **Low memory** uses the same placement and releases the idle worker after five seconds. It can reduce memory held between jobs. Peak memory can still be high.
- **Performance** asks the runtime to keep model components on the GPU. Only use it when they fit. Automatic and Performance normally release the pipeline after three idle minutes.

Use **Unload from memory** in Engine to release the active pipeline without erasing downloaded files. Use **Models → On device → Remove** to remove a particular checkpoint’s identifiable cached files. **Settings → Clear model cache** also targets shared and unattributed chunks in the supported caches. Wait for active work to finish before removal. Project files are stored separately.

## Sizes and duration

| Setting | Draft | Full |
| --- | --- | --- |
| Image 1:1 | 512 × 512 | 1024 × 1024 |
| Image 4:3 | 640 × 480 | 1152 × 864 |
| Image 16:9, except Qwen | 768 × 432 | 1280 × 720 |
| Qwen 16:9 | 512 × 288 | 1536 × 864 |
| Video 16:9 | 512 × 288 | 768 × 432 |

Portrait ratios swap width and height. These are requested dimensions. Check output details for the delivered size. Upscale uses a factor relative to the source. Wan requests 16 frames per second plus one boundary frame per clip, so a player may report a small duration difference. Music duration ranges from 1 to 120 seconds. The tempo control offers 40–200 BPM.

## Optional Labs features

All start disabled. Each toggle affects the next compatible job. **Reset all** restores the standard configuration. Previously created assets keep their recipes.

| Experiment | Applies to | Effect and tradeoff |
| --- | --- | --- |
| Batch generation | All modes except Upscale | Up to four serial jobs. Later jobs receive new seeds and consume additional time and storage. |
| Generation benchmarks | Completed generations | Shows measured timings and throughput. Compare runs with the same shape and settings. |
| Qwen scheduler | Qwen | Uses FlowMatch Euler with shift 1. The changed denoising schedule can soften details. |
| Qwen Q3_K_M | Qwen | Downloads a separate smaller transformer. Compare fine details to the standard version. |
| Live latent previews | Qwen | Decodes intermediate images. Extra decoding can increase memory and latency. |
| First-block caching | Wan | Reuses similar transformer steps at threshold 0.05. Check consistency of motion. |
| CausVid LoRA | Wan | Loads a [separate non-commercial adapter](https://huggingface.co/Kijai/WanVideo_comfy) and uses four steps at guidance 1. Motion can change. |

**Reset all** leaves existing cache files in place. Remove unneeded downloads separately. The current release supports the listed adapters and settings only.
