# Portable project format

[Developer guide](developer-guide.md) · [User backup procedure](projects-and-privacy.md) · [Implementation](../src/db.ts) · [Tests](../tests/product.test.ts)

The `uncloud/1` format carries a single editable project. Studio exports a ZIP with the filename `<safe-name>.uncloud.zip` using **STORE** (compression method 0). Text is UTF-8. The archive is neither encrypted nor signed. The media-only selection export is a separate format.

## File layout

```text
project.json
checksums.json
media/<asset-id>.<ext>
thumbnails/<asset-id>.webp
```

Both JSON files are required. Each asset requires one media file. WebP thumbnails are optional. There is no enclosing directory. Do not include extra paths, explicit directory entries or OS metadata. IDs use lowercase letters, digits and hyphens with a maximum length of 80. The filename extension follows the asset MIME type.

| Stored MIME type | Extension |
| --- | --- |
| image/jpeg | jpg |
| image/png | png |
| image/webp | webp |
| video/mp4 | mp4 |
| audio/wav, audio/x-wav | wav |

### Manifest

The smallest valid `project.json` describes an empty project.

```json
{
  "format": "uncloud/1",
  "name": "Harbor studies",
  "drafts": [],
  "assets": []
}
```

- **name** is a string of 1–100 characters. The UI caps typed names at 90.
- **drafts** carries at most five validated recipes. Writers should supply one per mode. The importer rebuilds a map keyed by mode.
- **assets** contains at most 5,000 entries. Each record requires `id`, `name`, `at` (Unix milliseconds), `recipe`, `kind` (Image, Video or Music), `mime` and `details`. Optional fields are `fav`, `ref`, `removed` (Unix milliseconds), `elapsed` (seconds) and `example`.
- Project IDs, source URLs, cached byte counts and database thumbnail strings are omitted. Example media is embedded as bytes so that restored results are independent of example paths.

Each recipe follows [recipeSchema](../src/domain.ts). Start from `draft(mode, modelId)` when producing fixtures. Keep `refs` in picture order and point to asset IDs in the same archive. Model IDs use the internal identifiers, for example `bonsai`, `qwen` and `sr`. A recipe contains the unexpanded prompt, style, negative prompt, seed, steps, ratio, quality, image settings, music and duration fields, memory policy and experiment flags. It carries no access token. The schema checks mode compatibility, maximum reference count and video limits.

### Integrity

`checksums.json` maps every other file’s relative path, including `project.json`, to the lowercase hexadecimal SHA-256 digest of its exact bytes. Omit the checksum file itself. Whitespace changes in JSON will change the digest. A receiver must still trust the source of the archive.

## Restore order

1. Use the ZIP entry filter to reject duplicate paths, unsupported paths, compressed entries and declared expanded totals larger than the source archive.
2. Require both JSON files. Validate the checksum map and compare the union of declared and present file paths. Parse the manifest with Zod.
3. Allocate fresh UUIDs for the project and every asset. Reject duplicate asset IDs and fail on a recipe reference with no matching ID.
4. Rebuild each Blob from the media bytes and declared MIME type. Read its optional thumbnail or generate one. Stage files in OPFS or the IndexedDB fallback. Remap recipe reference IDs in both assets and drafts.
5. Write the project drafts and commit the project and asset records in a Dexie transaction. The displayed project name adds ` (restored)`, truncated to 100 characters. A failure triggers cleanup of staged OPFS and fallback files.

OPFS, localStorage and IndexedDB do not share an atomic transaction. An interrupted browser process or failed metadata commit can leave orphaned storage. The importer also holds the ZIP and decoded entries in memory. Keep test fixtures small and use an isolated browser profile for failure testing.

## Evolving the format

Treat field names, model IDs and meaning of defaults as persistent data. Give any incompatible revision a distinct format tag and explicit migration. Keep the current reader covered by a fixture with a referenced image, changed seed, saved draft, favorite and removed asset. Verify repeated restore creates disjoint IDs, all restored references resolve within their project, and the original project remains unchanged.

To inspect a real example, run the [browser suite](developer-guide.md) and open the local `test-results/night-crossing.uncloud.zip` with a ZIP viewer. Keep archives out of source control. To test integrity errors, alter a copy of a media entry without updating the checksum and keep ZIP storage at method 0.
