# Teplyk — how a release is published here

**Normal way:** update `firmware-src/teplyk/` (teplyk.yaml with a new
`fw_version`, boiler-ui.js, CHANGELOG.md), then run the **Teplyk release**
workflow by hand (Actions → Teplyk release → Run workflow). It builds with
ESPHome 2026.12.1 and runs `firmware-src/teplyk/publish.py`, which writes
everything below and commits it. It never runs on its own.

The rest of this file is what the script produces, for reference.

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

`version` must equal `fw_version` in `teplyk.yaml`, otherwise the device
keeps offering the update.

## Files per release

    firmware/teplyk/manifest.json                       (overwritten each release)
    firmware/teplyk/latest.json                         (same style as other projects)
    firmware/teplyk/vX.Y.Z/teplyk_vX.Y.Z_esp32c3.ota.bin       (OTA image)
    firmware/teplyk/vX.Y.Z/teplyk_vX.Y.Z_esp32c3_full.bin      (factory image for first USB flash, optional)

Then add the release to `data.json` → project `teplyk` → `releases`
(set `latest: true` on it, `false` on the previous one), with `files`
entries of type `ota` / `full`, board `ESP32-C3`.

## How the binaries are built

- Source: `teplyk.yaml` (shared firmware) + `teplyk_net.h` + `boiler-ui.js` (web page, embedded
  via `web_server.js_include`). The generic file has no Wi-Fi or API secrets:
  a new device starts the "Teplyk Setup" access point and is reachable as teplyk.local.
- `esphome compile teplyk.yaml`, then take from `.esphome/build/teplyk/`:
  `firmware.ota.bin` → the OTA image, `firmware.factory.bin` → the full image.
- md5: `md5sum teplyk_vX.Y.Z_esp32c3.ota.bin`.
- Changelog for the release notes: `CHANGELOG.md` in the firmware project.

## First install

User-facing steps for the very first flash and setup are in `firmware/teplyk/INSTALL.md`.
