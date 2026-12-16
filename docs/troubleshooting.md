# Troubleshooting Uncloud Studio

[User guide](user-guide.md) · [Backups](projects-and-privacy.md) · [Models](models.md) · [Developer guide](developer-guide.md)

Start with **Local engine → Run diagnostics**, then open **Queue** and look at the affected job. Keep a backup before changing browser profiles or site data.

## The page or workspace looks different

| Symptom | What to check |
| --- | --- |
| The introduction is missing | Returning users reopen the last project. Select the **uncloud** wordmark, or open **Settings → Show introduction**. |
| The orb stays still | Bring the tab to the foreground. Wait for generation to finish. Check **Settings → Reduce motion** and the system preference. The animation needs no microphone permissions. |
| The navigation has disappeared | Press **Esc** to exit focus mode. On a narrow screen, look along the bottom edge. |
| A result is missing | Check the exact address, browser profile and project, then clear Library filters and open **Recently deleted**. Reference images are kept separately from finished creations. |
| Browser storage is unavailable | Allow site storage in a regular browser profile and select **Retry**. If the old profile still opens, back it up before changing anything. |

## A model will not prepare

1. **WebGPU unavailable** — Use a recent Chrome or Edge with hardware acceleration enabled. Restart the browser after changing acceleration. Use HTTPS or a loopback development address. Check both the main adapter and worker values. A managed device can restrict GPU access. The sample and project exports remain useful on a device without WebGPU.
2. **Hub offline or blocked** — Check your connection and whether the linked model card opens. A network can allow the card but block file delivery. Retry from Queue after reconnecting. Cached chunks may be reused. A warm cache alone does not guarantee offline operation.
3. **Unauthorized or forbidden** — Open the exact Ideogram repository with the account that owns the read token. Check approval and the token’s read scope. Retry from the original tab. Never paste a token into a prompt or bug report.
4. **Insufficient quota** — Check both the OS and the site’s estimate. Finish or cancel active work, remove a single unused model and retry. Shared components can remain. Use **Clear model cache** only if you are willing to download the weights again.
5. **Compatibility passed, then the worker stopped** — A check can pass before the pipeline allocates its largest buffers. Close other GPU-intensive applications, use **Automatic** or **Low memory**, reduce resolution or duration and disable Labs options. Use a smaller source for Upscale. A large checkpoint can still exceed the device’s limits.

## A job or export fails

| Symptom | Next action |
| --- | --- |
| Job waiting in Queue | Check other Studio tabs for active work. A single browser lock serializes jobs. Cancel from the tab that submitted the job. |
| Interrupted after closing the browser | Reopen the project and choose **Queue → Retry**. An interrupted job requires a fresh submission. |
| Progress appears to start over | Several files and stages can each have progress counters. Read the component or stage name. Stages without a measured fraction show text only. |
| Edit or Upscale rejects input | Use a decodable PNG, JPEG or WebP within both the 40 MB and 24-megapixel limits. Add one reference for Upscale or up to five for Edit. |
| H.264 or MP4 export unavailable | Check **H.264 encoding** and **MP4 export** separately. Try a browser with WebCodecs H.264 support at the requested dimensions. Sample playback tests decoding only. |
| No music or waveform | Start playback manually and check output volume. If waveform decoding fails, use the native audio controls. Download the WAV and check it in a local player. |
| Restore rejects a ZIP | Choose the original project backup. A selection export, a recompressed archive or an incomplete download cannot be restored. Try a known-good copy. |
| File unavailable | The metadata can survive loss of its media file. Recover from a project backup. Reinstalling model weights cannot recover that file. |

## Report a reproducible problem

After running diagnostics, select **Export device report**. Check it for device details before sharing. Record the app version, browser and OS, model, mode, dimensions or duration, memory mode, enabled experiments, failing stage and exact error. Say whether a repeat run changed the outcome. Use a harmless example prompt. Exclude access tokens, personal paths, private links, archive files and sensitive media.

For a development build that fails before the browser opens, see the [setup and test instructions](developer-guide.md).
