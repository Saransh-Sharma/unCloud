# Verification and release checklist

[Developer setup](docs/developer-guide.md) · [Supported modes and terms](docs/models.md) · [User guide](docs/user-guide.md)

Recorded 17 December 2026, India. This report distinguishes a real end-to-end model run from SDK compatibility, export checks and sample playback. The private deployment uses a preview release of Diffusers.js. Results depend on device, browser, memory pressure, checkpoint and recipe.

## Observed results

| Check | Evidence | Scope |
| --- | --- | --- |
| Hosted application | Owner-private ChatGPT Site, Chrome on Apple silicon with 24 GB unified memory. Worker WebGPU, IndexedDB, OPFS, Web Audio, H.264 capability and Hub connectivity passed. The adapter reported Metal 3. | No dedicated GPU memory estimate is inferred. |
| First Bonsai Image proof | A 512 × 512 ferry image finished in 119 seconds including initial loading. | Cold path, including preparation. |
| Integrated Studio queue | Four steps produced a 768 × 448 image in 73.9 seconds excluding preparation. Saved output reopened after reload. | Earlier draft shape. |
| Hosted release 3 | Four steps produced a 768 × 432 image in 38.2 seconds excluding preparation. The app identified 3.28 GB of Bonsai cached ranges. | Exact 16:9 recipe. The catalog estimate and actual cached bytes can differ. These measurements are separate runs, not a controlled performance comparison. |
| Hosted release 4 | Listening Glow Orb update deployed at the existing origin. Hosting state confirmed active with one allowed user, zero groups and zero external visitors. | UI and motion changes. The generation worker is unchanged from the previous release. |
| Model compatibility | All eight registered checkpoints passed SDK availability checks on the hosted Mac. | Full inference verified only for Bonsai Image. Approval, peak memory, output quality and runtime can still differ. |
| Media | The hosted worker encoded in-memory MP4 and WAV test buffers and verified container headers. Chrome played both supplied tracks and a restored video. | Full Wan and ACE-Step inference remains unverified. |
| Responsive layout | Browser viewport at 390 × 844 covered entry, navigation, orb visibility, reference upload, Gallery filters and recovery. Desktop tests used 1440 × 900. | No physical mobile GPU test. |
| Windows | No physical Windows device was available. | Driver, codec and full inference testing remain open. |

## Automated suite

The release 4 source passed strict TypeScript checking, **7 Vitest tests**, a production Vite build and **8 Playwright tests**. Run the sequence below with Node 24, npm, installed Chrome and port 4173 free.

```sh
npm ci
npm run check
npm test
npm run build
npm run e2e
```

- [Unit and storage tests](tests/product.test.ts) check SDK membership, quantization and adapter registration, validation, seed and style handling, dimensions, overlapping weight ranges, selective eviction, archive corruption and ID remapping.
- [Creative workflow tests](e2e/studio.e2e.ts) check startup without external requests, comparison, real playback durations, drafts, keyboard actions, download consent, gated access UI, diagnostics, backup and restore, Library search, favorites and reversible removal.
- [Glow Orb tests](e2e/glow.e2e.ts) check the listening state, changing bloom amplitude, white core, lack of media capture requests, OS and app motion preferences, reload persistence and narrow-screen layout.
- [Automated accessibility checks](e2e/access.e2e.ts) scan the introduction, image and music workspaces, inspector, Library, Models, Labs and Settings with relevant axe WCAG A and AA tags. No violations were reported in the tested states. Full conformance still needs keyboard, assistive technology and visual review.

## Repeatable release review

Use a disposable test project. Keep tokens, private filenames, prompts and personal images out of reports. Back up existing work before a migration or destructive storage test.

1. Record the Git revision, OS, browser version, GPU and driver. Verify owner access, stable URL, worker and static asset delivery. Check a fresh profile and a returning profile. Export Engine diagnostics and review quotas and disk space separately.
2. With networking visible, open the introduction, compare both sample stills, play and seek the five-second loop and fifteen-second score. Confirm there is no first-run weight request or microphone prompt. Check normal and reduced motion.
3. Create a disposable project and a draft in each mode. Attach a small reference. Save a favorite, remove and restore one result, then reload. Export a backup. Restore it in a second profile, confirm disjoint IDs, playable media, recipes, drafts and correct reference order.
4. Check compatibility first. With download approval and sufficient space, prepare one model at a time. Record the cold transfer, cache ranges, time to first result and repeat render separately. Confirm a prompt edit does not change the running job. Check cancellation, failure, retry, tab interruption, lock behavior and recovery.
5. Validate that the submitted prompt and references stay in the browser. Check an unauthorized access attempt and a properly approved Ideogram session. Review device reports and backups for secrets. Exercise memory modes, a smaller draft, a blocked network request and low quota on disposable data.
6. Test selective cache removal and full model cache cleanup with a backed-up test project. Verify local results and drafts remain available. Confirm the next preparation requires explicit user action.
7. Test keyboard-only navigation, dialog focus return, 200% zoom, touch controls, VoiceOver and Windows Narrator. Exercise errors and empty states as well as populated projects. Record any gaps and the exact environment.

### Remaining physical inference checks

| Target | Checks to record |
| --- | --- |
| DreamLite, FLUX.3 Klein and Ideogram | Two aspect ratios, output details, external decode, fixed-seed rerun and access restrictions |
| Qwen-Image | Text generation, edit with one and two references, correct reference order, optional quantization, previews and scheduler |
| Kandinsky | 1×, 2× and 4× on a small source, dimensions, creativity changes and comparison |
| Wan | One-second draft and five-second clip, both orientations, exported MP4 in a separate player, optional cache and licensed LoRA in separate runs |
| ACE-Step | Instrumental and lyric-based generation, independent WAV decode, duration, waveform seeking and export |
| Physical Windows device | Repeat browser diagnostics, Bonsai cold and warm render, restore and export. Record driver-specific behavior and other models tested. |

For every run record model and revision if known, access state, memory policy, seed, steps, dimensions or duration, experiment flags, cache state, preparation time, inference time, output validity and observed errors. Only mark a hardware path verified after a completed run.
