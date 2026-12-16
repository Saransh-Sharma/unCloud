# Using Uncloud Studio

[Start here](../README.md) · [Model guide](models.md) · [Storage and backups](projects-and-privacy.md) · [Troubleshooting](troubleshooting.md)

Use this guide to explore **Night Crossing**, make a first image and take a project to another device. Use a current desktop browser with hardware acceleration for generation. The introduction, sample, Library and backup tools work without preparing a model. Return to the same browser profile and address to find your work.

## Explore without a model download

![The introduction shows the listening Glow Orb, two entry buttons and three example media cards.](images/welcome.png)

1. Choose **Explore sample** to open Night Crossing. The **Image**, **Video** and **Music** cards open the corresponding examples directly.
2. In **Image**, select **Compare**. Drag the divider between *Blue hour* and *First light*, or choose **Side by side**. The two stills show the same orange ferry under different light.
3. Select **Video** and play or scrub the five-second loop. Select **Music** and play the fifteen-second score. Click the waveform to seek.
4. Select **Use recipe** on a result to load its settings into the composer. Change the prompt freely. Generating from a sample creates a new result. The samples are supplied artwork, so their editable recipes will give different results.

The Glow Orb above the wordmark uses Rare UI’s listening animation. It never listens to your microphone. Select **Settings → Reduce motion** to keep it still. Studio also follows the operating system’s reduced-motion setting. The smaller orb on the music canvas responds to the loaded track.

## Make a first image

1. Open **Local engine → Run diagnostics**. Check for WebGPU in the browser and worker. Check available space on your computer as well as the browser’s quota.
2. Select **Open Studio** on the introduction, or choose **Library → New project**. Give the project a name such as *Harbor studies*. The project menu beside the wordmark lets you rename it later.
3. Select **Image**, **Bonsai Image**, **16:9** and **Draft**. Try the prompt below.

   > A small orange ferry on indigo water, seen from a high bridge before dawn. Warm cabin lights cut through low mist. One long silver wake.

4. Open **Advanced controls** to choose a style, check resolution or set a seed. Start with **Original** and the default steps. Close the panel with **Done**.
5. Select **Generate**. Review the checkpoint, license, estimated download and available quota before confirming. Cancel to keep the draft without starting the transfer. For Bonsai, budget about 3.9 GB for model files plus room for browser data and results.
6. Leave the tab open. The Queue shows preparation, inference and any errors. The prompt remains editable while the submitted job runs. Changes apply to your next job.
7. When the result appears, select **Favorite** or **Download image**. Studio stores the result in the project on this browser. Make a [project backup](projects-and-privacy.md) before clearing site data or changing devices.

![Night Crossing open in Studio with the media canvas, modes, prompt, model controls and filmstrip.](images/studio.png)

## Choose the right mode

Each project keeps a separate draft for each mode. Switching modes preserves your edits. Selecting **Use recipe** replaces the draft for that result’s mode.

| Mode | How to use it | Good first experiment |
| --- | --- | --- |
| Image | Describe the subject, composition and light. Choose a model, aspect ratio, quality and optional style. | Render one seed twice, changing only the style from Original to Ink. |
| Edit | Choose **Edit** on a still or use **+** to import up to five pictures. Refer to them in upload order as **Picture 1**, **Picture 2** and so on. | “Keep the composition of Picture 1. Use the warm lighting and mist of Picture 2.” |
| Upscale | Choose **Upscale** on a still or attach one picture. Pick **1×** to retain dimensions, **2×** or **4×** to enlarge. Choose **Enhance**. | Try low creativity first when lettering or textures matter. Compare before increasing it. |
| Video | Describe the action and camera movement. Choose landscape or portrait, Draft or Full and 1–5 seconds. Use the duration picker’s pencil and confirm the value. | Start with one second in Draft. Use the negative prompt to list unwanted motion. Download the silent MP4. |
| Music | Describe the instruments, mood and rhythm. Set 1–120 seconds, tempo and key. Leave **Lyrics** blank for an instrumental or enter lyrics you can use. | Try 15 seconds of soft piano and distant bells in D major. Play the waveform, then download the WAV. |

Use PNG, JPEG or WebP references up to 40 MB and 24 megapixels each. Adding a reference from Image moves you into Edit. A reference chip removes that picture from the draft. The source stays in local project storage for recipes that may still use it.

### Controlling variation

- **Seed** controls the starting noise. A value of `-1` requests a fresh seed. **Variation with a new seed** loads settings and prepares a fresh seed for the next submission. Select **Generate** when ready.
- **Use recipe** restores the recorded controls. Check the current Engine and Labs settings when matching an earlier run. **Queue → Run again** resubmits the saved job settings. Outputs can differ across devices and runtime versions.
- **Style preset** adds a visual direction at generation time and leaves your text editable. **Reset controls** preserves the main prompt and attached references. Copy any lyrics or negative prompt you want to keep before resetting.
- **Draft** reduces output dimensions for early tests. **Full** uses more resources. Changing the model resets the step count to that model’s default.
- **Labs** is optional. Enable one experiment at a time, check its model requirements, then compare against an unchanged seed. **Reset all** disables the experiments. [See the tradeoffs](models.md).

## Review and organize

Open the filmstrip or **Version history** to revisit earlier work. **Compare** appears when another eligible image is available. In **Library**, choose **Select** and mark exactly two images to compare across projects. Use **Select → Export** to download a set of media files.

Search the Library by project, title, prompt, lyrics, model, output details or seed. Combine search with **Favorites**, a media type or **Browse by date**. Clear active date and project chips if something seems missing. To recover an item, choose **Undo** immediately or open **Recently deleted → Restore creation**.

## Queue and recovery

The stacked-layers button opens **Queue**. Checks, preparation and generation run one at a time across tabs on the same site. Cancel a waiting or active job from its original tab. A cancelled preparation can leave reusable chunks on disk. Closing the tab interrupts unfinished work. Reopen Studio and choose **Retry** on the interrupted job. Retry can prompt for approval or a gated model token again.

## Keyboard and navigation

| Shortcut or action | Result |
| --- | --- |
| Select the **uncloud** wordmark or **Settings → Show introduction** | Return to the introduction, even when Studio reopens your last project |
| **⌘ K** on Mac or **Ctrl K** elsewhere | Open the project menu |
| **/** in Studio | Focus the prompt |
| **⌘ Enter** or **Ctrl Enter** in the composer | Submit the current draft |
| **F** in Studio | Toggle focus mode |
| **Esc** | Close the active dialog or leave focus mode |
| **?** | Show shortcuts |

Use single-key shortcuts with focus outside text fields. On narrow screens, the main navigation moves to the bottom and the submit action uses an arrow. **Settings → Compact library** changes gallery density. **Settings → About & credits** lists the runtime, component licenses and sample provenance.
