# Teplyk — how a release is published here

Firmware is built in a private repository. **Only finished files come here:**
the `.bin` images, `manifest.json`, `latest.json`, the release notes in
`data.json` and the install guide. Never add source files or a workflow that
builds from them: this repository is public.

Releases arrive as a branch and are merged to `main` after the owner approves.

Teplyk is ESPHome firmware (ESP32-C3). Devices check this hub on their own
every 6 hours and show an "Update" button when a newer version is here.

## What a device reads

    https://igorg.dev/firmware/teplyk/manifest.json

This file must be in **ESPHome manifest format** (not the `latest.json`
format used by the other projects). Paths are relative to the manifest:

```json
{
  "name": "Teplyk",
  "version": "0.15.2",
  "builds": [
    {
      "chipFamily": "ESP32-C3",
      "ota": {
        "path": "v0.15.2/teplyk_v0.15.2_esp32c3.ota.bin",
        "md5": "<md5 of the .ota.bin>",
        "summary": "One line shown on the device page",
        "release_url": "https://igorg.dev/#/firmware"
      }
    }
  ]
}
```

`version` must equal the version built into the firmware, otherwise the device
keeps offering the update.

## Files per release

    firmware/teplyk/manifest.json                       (overwritten each release)
    firmware/teplyk/manifest.bin                        (exact copy of manifest.json, read by devices from 0.26.1)
    firmware/teplyk/latest.json                         (same style as other projects)
    firmware/teplyk/vX.Y.Z/teplyk_vX.Y.Z_esp32c3.ota.bin       (OTA image)
    firmware/teplyk/vX.Y.Z/teplyk_vX.Y.Z_esp32c3_full.bin      (factory image for first USB flash, optional)

Then add the release to `data.json` → project `teplyk` → `releases`
(set `latest: true` on it, `false` on the previous one), with `files`
entries of type `ota` / `full`, board `ESP32-C3`.

## First install

User-facing steps for the very first flash and setup are in `firmware/teplyk/INSTALL.md`.
