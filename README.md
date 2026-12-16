# Uncloud Studio

**Imagination Runs Locally**

Generate images, videos and music directly in your browser, powered by your own hardware.

[User guide](docs/user-guide.md) · [Model catalog](docs/models.md) · [Developer guide](docs/developer-guide.md) · [Test results](VERIFICATION.md)

![Uncloud Studio showing an orange ferry crossing indigo water, the five creation modes and the prompt composer.](docs/images/studio.png)

Uncloud Studio is a browser-based creative workspace. A WebGPU worker runs generation on your device. You choose which checkpoints to download. Prompts, project drafts, references and results stay in your browser profile. Open models require no inference API key, subscription or per-generation payment.

**Try it without downloading weights.** Choose **Explore sample** to open *Night Crossing*. Compare the two lighting treatments, play the five-second ferry loop and listen to the fifteen-second ambient score. All four examples ship with the app. Select the **uncloud** wordmark to return to the introduction.

## Run locally

Use Node.js 24 and npm. Clone the repository and run the following commands.

```sh
git clone https://github.com/Saransh-Sharma/unCloud.git
cd unCloud
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL Vite prints, normally [http://127.0.0.1:5173](http://127.0.0.1:5173). No environment file or model setup is needed for the sample. The hosted version is an owner-private ChatGPT Site. A local checkout has its own Library.

## Make something

1. **Check your device.** Use a WebGPU-capable desktop browser with hardware acceleration. Open **Local engine → Run diagnostics**. Check free disk space separately.
2. **Start small.** Select **Open Studio → Image → Bonsai Image → Draft**. Enter a prompt and choose **Generate**. Review the estimated 3.9 GB download and model terms before confirming. Keep the tab open.
3. **Iterate.** Use the filmstrip, compare images, edit a reference, upscale a result or try a new seed. Video and Music use their own drafts and checkpoints. Queue shows the current stage and recovery actions.
4. **Keep a copy.** Use the project menu’s **Back up** action to export an editable `.uncloud.zip` file. **Library → Restore** imports a separate copy. Browser storage can be evicted or cleared. Backups are unencrypted.

### Validation status

Eight checkpoint adapters are integrated. All eight passed lightweight device checks on the reference Mac. **Bonsai Image** completed a real hosted generation. Full runs for the other seven checkpoints and physical Windows testing remain open. Read the [test record and device checklist](VERIFICATION.md) before assessing hardware support.

## Documentation

| I want to… | Read |
| --- | --- |
| Learn the five modes, shortcuts, history and Queue | [Studio user guide](docs/user-guide.md) |
| Choose weights, review access terms or change memory settings | [Models, Engine and Labs](docs/models.md) |
| Move projects, remove cached files or understand what leaves the device | [Projects, privacy and backups](docs/projects-and-privacy.md) |
| Recover a job or diagnose browser, download and media issues | [Troubleshooting](docs/troubleshooting.md) |
| Build, test, add a model or deploy an update | [Developer guide](docs/developer-guide.md) |
| Follow a request through the worker and browser stores | [Runtime architecture](docs/architecture.md) |
| Implement or migrate the project ZIP format | [Archive specification](docs/archive-format.md) |
| Recreate the sample animation or music and inspect artwork prompts | [Night Crossing production notes](ARTWORK.md) |

## Test the production build

With the dependencies installed, Google Chrome available and port 4173 free, run the following from the repository root.

```sh
npm run check
npm test
npm run build
npm run e2e
```

The browser suite starts its own preview server and exercises the real static build without approving weight downloads. See [verification](VERIFICATION.md) for test coverage and the separate physical GPU procedure.

## Credits and terms

The app uses React, TypeScript, Vite, Tailwind CSS, Radix UI, Motion, Zustand, Zod, Dexie and local fonts. Generation uses [Diffusers.js](https://github.com/huggingface/diffusers.js) `0.0.1-preview.2` and [Hugging Face Kernels](https://www.npmjs.com/package/@huggingface/kernels) `0.0.1-preview.5`. The [model catalog](docs/models.md) links to individual model and adapter terms. No model weights or access tokens are bundled.

Interface components are adapted from [Rare UI](https://rareui.com) by Swami Malode, © 2026, [source revision 38cb15a](https://github.com/swamimalode07/rare-ui/tree/38cb15a412cb21d3959d745318be70ba81fca9db). Keep the visible credit and source notices. The [Rare UI license](public/Rare-UI-LICENSE.txt) covers inclusion in the application and restricts redistributing the components themselves. See [third-party notices](public/notices.txt) for other software, icons and typefaces.
