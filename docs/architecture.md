# Runtime and storage architecture

[Developer guide](developer-guide.md) · [Archive specification](archive-format.md) · [Model controls](models.md)

Uncloud Studio runs as a static React application. There is no application database server, inference API, remote job runner or cloud queue. The origin supplies application assets. The browser talks to the Hub for model metadata and files. The page coordinates jobs while a dedicated module worker owns the active pipeline.

## From a prompt to a result

1. **Startup.** [main.tsx](../src/main.tsx) opens Dexie through [db.ts](../src/db.ts). A transaction installs the four Night Crossing metadata records if the example project is absent. Boot checks for interrupted jobs, reads the most recent project and requests a WebGPU adapter. It does not prepare a model.
2. **Editing.** [Studio.tsx](../src/Studio.tsx) displays a controlled composer. [store.ts](../src/store.ts) merges changes into the current mode’s draft and writes the project draft map. Selecting a version and loading its recipe are distinct operations.
3. **Submission.** The request path checks required references and validates a recipe through Zod. It resolves a random seed when requested, applies current memory and compatible Labs flags, and enforces fixed schedules. A cold or incompatible pipeline needs confirmation. An idle, matching pipeline can execute another creation directly. A compatibility check bypasses preparation.
4. **Queue.** Each submission receives a UUID and a structured clone of its recipe. The first batch entry uses the resolved seed and subsequent entries get fresh seeds. The job rows are stored before the in-memory queue begins work. A read token is held separately in memory. A Web Lock named `uncloud-render` serializes work within the origin.
5. **Dispatch.** Each referenced ID must resolve to an asset in the job’s project. The page reads Blobs and posts the job, references and optional token to [engine.worker.ts](../src/engine.worker.ts). The worker checks availability, loads or reuses a pipeline, and performs the requested action. The editor stays responsive.
6. **Output.** The worker returns a Blob, measured elapsed seconds and output details. The page generates a thumbnail, stores media, commits asset metadata and updates the original project. It selects the result only when the current project and mode still match. A toast can take the user to the result.
7. **Cleanup.** The queue releases its lock when drained. An idle timer disposes the worker. A cancelled or failed active job discards the worker immediately so the next job starts from a known state.

### Job states and messages

| Contract | Values and behavior |
| --- | --- |
| Job action | `check` performs preflight, `prepare` loads a pipeline, `create` also produces media |
| Persisted lifecycle | `Waiting` → `Working` → `Completed`, `Failed` or `Cancelled`. Waiting jobs can also be cancelled. Stale active states become `Interrupted` during recovery. |
| Page to worker | `WorkRequest` with job, references and optional token, or a cancel or dispose control message |
| Worker to page | `progress` with stage text and optional fraction or preview, `ready` with model ID, `done` with optional media, or `error` with a message |
| Time measurement | Uses the worker performance clock around rendering, including media encoding. Excludes queue wait, weight preparation and local Library writes. |

Download updates are throttled. The UI displays fractions when a callback supplies counts. Each stage can have its own denominator. Live Qwen previews come from decoding intermediate latents. They are held as transient display state. The final result alone goes into the Library.

Cancellation removes a waiting item or signals the active worker and terminates it. Completed jobs with an asset expose **View in Studio**. **Retry** and **Run again** reuse the stored recipe as a new job. Credentials are requested again when needed. The browser cannot resume GPU work after tab closure. On startup, recovery uses a nonblocking lock request so that another live tab’s work is left alone.

### Pipeline identity

The queue and worker compare model, memory mode, first-block cache, quantization, LoRA and scheduler flags. Changes to these fields require a reload. The worker disposes the previous pipeline before preparing a replacement. Prompt, duration, output dimensions and seed are per-render inputs.

The [domain catalog](../src/domain.ts) defines model IDs. The typed adapter map narrows the SDK’s dynamic pipeline loading boundary. Kandinsky and FLUX.3 use the modular loader. The remaining checkpoints use the diffusion loader. Wan checks WebCodecs H.264 support at the requested size. Image inputs are decoded in the worker using ImageBitmap and OffscreenCanvas. Music uses the SDK’s audio Blob exporter. A separate [diagnostic worker](../src/check.worker.ts) uses small in-memory test buffers to check export containers without downloading weights or adding results to a project.

## Persistence boundaries

| Store | Data and access pattern |
| --- | --- |
| Zustand | Page, active project and version, working job, panels, model status, controls and transient player state |
| localStorage | JSON values prefixed with `uncloud:` for `recent`, `preferences`, `drafts-<projectId>` and `view-<projectId>` |
| IndexedDB via Dexie | Database `uncloud-studio`, version 1. Tables `projects` (id, updated), `assets` (id, pid, at), `jobs` (id, pid, at), `files` (id). The first field is the primary key. Dexie live queries refresh the UI. |
| Origin Private File System | Media bytes at `uncloud-media/<assetId>`. The files table holds Blob fallback records when OPFS writes are unavailable. |
| Bundled media | Night Crossing references same-origin static URLs until exported. Restore embeds actual file bytes under new IDs. |
| SDK weight databases | Version 2 stores in `bonsai-image-v1`, `safetensors-cache-v1` and `gguf-cache-v1`. These are independent of the Studio database. |

[cache.ts](../src/cache.ts) reads ordered chunk keys and counts the union of byte ranges per file, avoiding allocation of the weight values. Bonsai has a dedicated database. Other known files are attributed by repository name. Shared or unidentified chunks are omitted from selective removal. With the render lock held, removal clears matching chunks and metadata in the SDK databases. Unknown database layouts are skipped. Recheck these assumptions on every SDK upgrade.

The application uses soft deletion through a timestamp on the asset. File bytes remain available to other recipes. Backup reads all project assets including reference and removed records. A restore remaps identifiers before creating a separate project. See the [versioned archive contract](archive-format.md) for validation and recovery limits.

## Diagnostics and privacy review

The Engine panel measures browser capabilities and checks one public model configuration with a timeout. Its JSON report contains the app and SDK versions, user agent, time and checks. The diagnostic worker validates the MP4 `ftyp` and WAV `RIFF` and `WAVE` signatures. These probes do not test full video or music inference.

When reviewing a change, inspect the browser’s network panel with a disposable project. Application startup should fetch only app assets. During preparation expect Hub configuration, weight and redirect requests. During a repeat render on the same pipeline inspect requests for disclosure of prompt text or user files. Keep tokens out of persistence, URLs, logs and screenshots. Treat worker error redaction as a secondary safeguard.
