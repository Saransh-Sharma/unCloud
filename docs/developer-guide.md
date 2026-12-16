# Developing Uncloud Studio

[README](../README.md) · [Worker and storage](architecture.md) · [Archive format](archive-format.md) · [Verification](../VERIFICATION.md)

## Run from a clean checkout

Use Git, Node.js 24 (see [the Node version file](../.nvmrc)), npm and a current installation of **Google Chrome**. The Playwright configuration targets the installed `chrome` channel. Hardware WebGPU is only needed for an actual render. No server process beyond the static file server, API secrets, model downloads or environment file are required to explore the sample or run the automated suite.

```sh
git clone https://github.com/Saransh-Sharma/unCloud.git
cd unCloud
npm ci
npm run dev -- --host 127.0.0.1
```

Open the loopback URL printed by Vite, normally [http://127.0.0.1:5173](http://127.0.0.1:5173). Keep the hostname and port stable when working with saved projects. The development server, preview server and HTTPS deployment have separate storage. Stop the server with Ctrl+C.

### Build and test

Run from the repository root. Rebuild after changes before running browser tests. Playwright launches its own production preview, so leave port 4173 available.

```sh
npm run check
npm test
npm run build
npm run e2e
```

| Task | What to expect |
| --- | --- |
| `npm ci` | Reproducible dependency install from the committed npm lockfile |
| `npm run check` | Strict TypeScript check of the application, workers, test suites and configuration without emitting files |
| `npm test` | Vitest with fake IndexedDB, real SDK catalog assertions and a local archive round trip |
| `npm run build` | Vite emits ES2022 assets, local fonts, module workers, notices and example media in `dist/` |
| `npm run e2e` | Playwright runs Chrome with one worker on the production build, including an axe scan |
| `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` | Optional manual preview after the automated suite exits |

The browser tests use separate contexts with downloads enabled. The introduction and sample test fails on external HTTP requests. The diagnostics flow can request a public Hub configuration. No automated test approves a checkpoint transfer. Test outputs under `test-results/` include desktop and mobile captures and the sample archive.

To focus a test, use `npx vitest run tests/product.test.ts`, `npx playwright test e2e/glow.e2e.ts --headed` or `npx playwright test e2e/studio.e2e.ts -g "Backup"`. If the Chrome channel is missing, install Google Chrome or configure a locally available channel in a temporary branch and document that difference. If the preview port is in use, stop your earlier preview or change both the base URL and webServer settings together.

## Source map

| Path | Responsibility |
| --- | --- |
| [index.html](../index.html), [main.tsx](../src/main.tsx) | Static metadata, React mount, startup, navigation, document title and keyboard shortcuts |
| [domain.ts](../src/domain.ts) | Model registry, recipe schema, typed job and worker contract, dimensions, styles and sample recipes |
| [store.ts](../src/store.ts) | Zustand view state, settings snapshots, drafts, project routing, queue, worker lifetime and cancellation |
| [engine.worker.ts](../src/engine.worker.ts) | Compatibility, preparation, typed model adapters, inference, progress and media encoding |
| [check.worker.ts](../src/check.worker.ts) | Isolated worker WebGPU and real in-memory MP4 and WAV encoding probes |
| [db.ts](../src/db.ts), [cache.ts](../src/cache.ts) | Dexie, media, waveform peaks, archives and isolated SDK weight storage |
| [ui.tsx](../src/ui.tsx), [Studio.tsx](../src/Studio.tsx) | Wordmark, home, shared controls, canvas, media players, compare view, history and prompt composer |
| [Views.tsx](../src/Views.tsx), [Sections.tsx](../src/Sections.tsx) | Library, Models, Labs, Engine, Queue, settings, inspector, project and backup dialogs |
| [styles.css](../src/styles.css), [pages.css](../src/pages.css) | Local font sources, Tailwind import, theme tokens, interaction states and responsive layouts |
| [rare](../src/rare) | Fourteen adapted Rare UI components with copyright notices |
| [media-source](../media-source), [artwork notes](../ARTWORK.md) | Original procedural animation, audio source, art prompts and optional regeneration instructions |
| [tests](../tests), [e2e](../e2e) | Unit, persistence, browser, motion and automated accessibility checks |

## Make changes safely

### UI and motion

Use the existing CSS variables for Carbon, Ember, text and semantic states. Label every icon-only action, preserve dialog focus behavior and keep essential actions reachable at a 390-pixel viewport. Respect both the OS preference and **Settings → Reduce motion**. Use Motion for React for layout transitions. Keep per-frame work inside the drawing component.

The home and About lockups render the adapted [Rare UI Glow Orb](https://www.rareui.com/components/gloworb) in `listening` state with its default palette. Omit `level` for the built-in listening envelope. Passing zero fixes the amplitude even though the lobes may still rotate. The decorative orb is hidden from assistive technology, pauses when the page is hidden or a job is active, and has no microphone integration. Only the music view supplies playback levels from decoded waveform peaks. Preserve the motion test when updating the component.

### Add or update a checkpoint

1. Verify the repository and pipeline type against the installed SDK’s `SUPPORTED_MODELS`. Record its model card, restrictions, approximate transfer and supported modes. A Hub repository alone does not guarantee runtime support.
2. Extend `modelIds`, `models`, `draft()` and any relevant validation in the domain module. Keep previous IDs readable in saved recipes. Update the card artwork and `artPosition()` if the grid changes.
3. Add the typed pipeline mapping in the engine worker. Select the correct loader, options and availability check. Handle cancellation, the output Blob type and measured progress. Validate requested dimensions against the model. Keep credentials out of the job object.
4. Update the confirmation dialog for access requirements and any optional adapter data. If a flag changes loaded state, update the matching identity keys in **both** the queue and worker. Check cache ownership against actual SDK keys before enabling removal.
5. Add tests for catalog membership, incompatible modes, dimensions, access flow and archive round trips. Run a real cold and warm generation on compatible hardware before marking it verified. Record the result in [verification](../VERIFICATION.md) and update the [model guide](models.md).

### Modify persistent data

Add a new Dexie version and an explicit migration for indexed schema changes. Preserve old project IDs, media paths and reference relationships. Test with data saved by the previous release. Keep optional recipe fields backward compatible through schema defaults. Use a new archive tag for incompatible changes. Test export, restore, reload and repeat restore with actual media.

### Update dependencies or components

The runtime is pinned to `@huggingface/diffusers@0.0.1-preview.2` and `@huggingface/kernels@0.0.1-preview.5`. Upgrade deliberately and commit the lockfile with changes. Check SDK loader names, progress events, exports, cache schemas and device compatibility together. Keep the visible [Rare UI](https://rareui.com) link, source headers and [license](../public/Rare-UI-LICENSE.txt). Refresh [third-party notices](../public/notices.txt) when shipped dependencies change. The procedural sample tools are optional and separate from the browser dependency tree.

## Deploy a private build

1. Start from a clean commit and run the sequence above. Record the Git revision and retain the preceding known-good artifact privately.
2. Serve the **contents of `dist/`** at the root of one HTTPS origin. The current entry point, favicon and sample paths assume the root. Serve JavaScript modules with a JavaScript MIME type and allow same-origin worker scripts, local Blob media, data thumbnails and the intended Hub file requests. Never publish the source checkout as the static root.
3. For ChatGPT Sites, update the existing owner-private Site through the authenticated Sites publishing workflow. Keep its project binding outside GitHub. Confirm its access list and URL after publishing. A GitHub push alone does not publish the Site.
4. Keep HTML and non-hashed public assets refreshable. Deploy the HTML and its matching hashed application and worker bundles together. Preserve the origin, database names and storage paths. Back up a project before testing any migration.
5. Run the [release checklist](../VERIFICATION.md) on the deployed origin. Verify a fresh profile and an existing project separately. Check the actual loading of both workers. Verify restricted access with the hosting controls.
6. If a release fails, restore the previous artifact on that same origin. First verify the previous app can read any newly migrated records. A code rollback cannot undo a database change. Retain backups and use a forward fix for incompatible data.

Deployment IDs, credentials, model weights, local projects, generated build output and browser test artifacts are intentionally excluded from Git. Only the curated Night Crossing assets and reviewed documentation screenshots belong in the repository.
