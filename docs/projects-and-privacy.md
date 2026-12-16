# Projects, privacy and backups

[User guide](user-guide.md) · [Archive specification](archive-format.md) · [Recovery help](troubleshooting.md)

Your Library belongs to **one site address in one browser profile on one device**. Signing in to the same hosting account elsewhere does not sync it. Keep independent copies of projects you care about.

## Choose what to save

| Goal | Action | What you receive |
| --- | --- | --- |
| Use one result in another app | Open a result and choose **Download** | Its image, MP4 or WAV file |
| Share several finished results | **Library → Select** → mark items → **Export** | `uncloud-selection.zip` containing media files |
| Preserve an editable project or move computers | Project menu → **Back up** | A `.uncloud.zip` archive with project data |
| Free memory after a render | **Local engine → Unload from memory** | Cached weights and projects remain on disk |
| Free disk space occupied by weights | **Models → On device → Remove** or **Settings → Clear model cache** | Projects remain available. The next preparation may download files again. |

Result names can contain text taken from the prompt. Check filenames before sharing, even when exporting media alone.

## Make and verify a backup

1. Wait for the results you want to keep to finish. Open the project. The project name appears by the wordmark.
2. Select the project name and **Back up**. You can also open the menu on its Library folder and choose **Back up project**.
3. Save the downloaded file, for example `night-crossing.uncloud.zip`, in a private location outside the browser. Keep a dated copy if you want to return to this state later.
4. Open **Library → Restore**, or **Settings → Restore a backup**. Choose the original archive without extracting or recompressing it. Restore opens a separate project whose name ends in **(restored)**.
5. Check the restored result count, a favorite, each media type, the draft in each mode and a recipe that uses a reference. Compare these with the original before clearing anything. On another device, prepare any models needed for new work separately.

A backup contains the project name, saved drafts, results, references, recipes, supported thumbnails, timestamps, favorites and recently deleted items. It excludes model weights, access credentials, queued jobs, device preferences and diagnostics. Studio checks SHA-256 digests and creates new identifiers for the project, media and references. Restore leaves the original project in place.

**Backups are unencrypted.** Anyone with a copy can inspect the media and text, including inputs and deleted items. Checksums detect accidental corruption. Someone able to rewrite the archive can also replace its checksums. Import files from trusted sources.

Archive operations assemble data in memory. For a large project, allow free RAM and disk space for another copy. Save important individual results first. A selection ZIP contains no project manifest and cannot restore an editable project.

## What stays on the device

- Prompts, lyrics, seeds, local references, outputs, thumbnails and job history are kept in browser storage. Local inference runs in a browser worker. The app has no hosted inference endpoint or analytics collector.
- The hosting provider serves the application and handles access to private deployments. The built-in examples, icons and fonts are served with the application.
- Preparing or checking a model can contact Hugging Face and its file hosts. The service can receive normal request metadata, requested model identifiers and any access token needed for the authorized download. **Run diagnostics** checks a public Hub configuration URL. Studio does not upload creative inputs to these endpoints.
- A gated read token is used in memory for the approved work. Keep it out of prompts, screenshots, project names and bug reports. Clear it at the provider if exposed.
- The home animation uses a built-in motion pattern. It does not capture sound. Music playback reads audio from the current result.
- The exported device report contains browser, timestamp, version and hardware or feature checks. Review it before sharing. Exporting downloads a local file.

Local storage does not protect against someone with access to your unlocked browser profile or an extension allowed to read the page. Use a private operating-system account and a trusted browser profile.

## Avoid accidental data loss

- Use **Settings → Request persistent storage** where available. Your browser decides whether to grant it. Keep backups either way.
- Clearing cookies and site data, removing a profile, private browsing, low disk space or storage eviction can remove projects and weights. A new domain, browser, port or protocol has a separate Library.
- **Recently deleted** is reversible. Moving an item there leaves the underlying file and its metadata on the device. Removing a reference chip only detaches it from that draft. Neither action securely erases data.
- Keep model cleanup separate from project management. To erase all local app data deliberately, verify any backups first, close other Studio tabs and use the browser’s site-data controls for the exact Studio address. This also removes local settings and cached models. Independently downloaded copies remain wherever you saved them.
