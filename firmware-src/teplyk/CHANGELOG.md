# Changelog

The firmware version is set in `firmware/teplyk.yaml` (`fw_version`) and is also written on the first
line of `teplyk.yaml` and `teplyk-ui.js`. A copy of every version lives in `firmware/releases/vX.Y.Z/`
under the normal file names, so any version can be dropped into ESPHome as is. The version shows at the
bottom of the device page and in Home Assistant (Devices → the device → Firmware). For every change to the
firmware or the page: bump the version and add an entry here.

Numbering: `0.X.0` is a new feature, `0.X.Y` is a fix.

## Firmware

### 0.25.0 — 2026-12-20
- Own Wi-Fi setup page in Teplyk style while the `Teplyk-XXXX` access point is on: nearby networks sorted
  by signal (duplicates merged, lock and signal bars), "Other network" for hidden ones, password, Connect,
  then clear next steps. EN / UA switch, language from the phone. The stock ESPHome page stays at `/setup`.
  Network list and saving still use ESPHome's own `/config.json` and `/wifisave`.
- Faster Wi-Fi setup connect: the board goes straight to the channel and access point found in the scan
  instead of scanning every channel again, and its own abort of the previous attempt no longer counts as
  a failed try. Wi-Fi changes from the setup page now run in the main loop, not the web server task.
- Wi-Fi setup checks the network before saving it: the board first tries to connect, and only a working
  network is saved. A wrong password no longer overwrites the network that worked. The page shows what is
  happening ("Connecting…", then "Connected" or the reason it failed: wrong password, network not visible or
  5 GHz only, router timeout) with a "Try again" button. A wrong password is reported after the first
  rejected attempt. Phones close the setup window when the Teplyk network goes away, so the "Connecting" screen
  already says that a closed window means success. Back on home Wi-Fi, teplyk.local shows a green
  "Wi-Fi is set up, connected to …" banner once (for 30 minutes after setup; new diagnostic `Wi-Fi setup`).
- BOOT button held 3 s: Wi-Fi setup mode. The board restarts straight into the `Teplyk-XXXX` access point
  with the setup page for 10 minutes, blue LED blinking. Saved Wi-Fi is kept and used again if nothing new is
  chosen; hold 3 s again to leave early. Holding 10 s still resets the page password.
- Setup page: a spinner with "Looking for networks nearby, up to 30 seconds" while the board scans; the list
  refreshes on its own, and if nothing is found there is a "Search again" button (plus a refresh icon next to a
  found list). If the list is empty the page asks the board for a fresh Wi-Fi scan (new `/scan` address) instead of
  waiting for an old one.
- New diagnostic "Chip temperature" (ESP32-C3 internal sensor), also shown in Settings, Device health.
- Page login uses digest authentication, so the password is no longer sent in an easily reversible form.
- "Later" on the default-password banner now hides it (it did nothing before).
- Page script renamed from `boiler-ui.js` to `teplyk-ui.js`. Put the new file next to `teplyk.yaml`.
- Page title is now "Teplyk" instead of "Boiler".

### 0.24.2 — 2026-12-20
- The Updates card is hidden when the device has no hub update check. A self-built device file
  (like `boiler.yaml`) turns the hub check off with `update: !remove`, because hub builds do not carry
  that device's Wi-Fi, name and API key.
- New Home Assistant blueprint `ha/teplyk_zone_sensor.yaml`: the device's zone action is picked per
  automation (`esphome.<device name>_zone_temperature`), so it works with any device name, not only `boiler`.

### 0.24.1 — 2026-12-20
- Fix: the History legend showed "Zone 1 / Zone 2" instead of the zone names until the next data update.
- Note for 0.23.0: renaming entities also reset the settings ESPHome stores per entity (bound sensors,
  mode, schedule, night targets, etc.) to their defaults. Entity names must not change again.

### 0.24.0 — 2026-12-20
- Stability diagnostics: "Restarts today", "Restarts total" (kept in flash), "Last restart reason",
  "Free memory" and "Largest free block". A "Device health" card in Settings shows them with uptime
  and Wi-Fi signal.
- Home Assistant blueprint `ha/teplyk_health.yaml`: notifies when the device restarts (with the reason),
  goes offline for N minutes, or comes back.

### 0.23.0 — 2026-12-20
- All entity names are in English (e.g. "Zone 1 temperature", "Heating", "Control mode"), and the
  default device name is "Teplyk". Home Assistant creates new entities with English IDs; the old
  Ukrainian ones turn unavailable and can be deleted. Select options and the page itself are unchanged.

### 0.22.0 — 2026-12-20
- Airing detection without window sensors: if a zone gets colder by 1.0 °C or more within 5 minutes,
  the zone pauses for 20 minutes and only keeps the Away minimum. It ends early once the temperature
  starts rising again. The zone card shows "Airing, N min left" with a Cancel button.
- Settings → Airing: on/off switch (on by default), drop, window and pause length. New HA entities:
  airing settings, time left per zone and a cancel button per zone.
- The status line under the page title is gone: the same information is on the cards.
- History chart updates every minute instead of every 10, so it matches "Today heating" right away
  (the copy of the open hour is still written to flash every 10 minutes).

### 0.21.2 — 2026-12-20
- Language switch moved to the page header, next to the settings button ("EN" / "UA"), so someone
  who does not read the current language can find it at once. The Language card in Settings is gone.

### 0.21.1 — 2026-12-20
- Build fix: `ap_timeout` moved under `wifi: ap:` ("[ap_timeout] is an invalid option for [wifi]").

### 0.21.0 — 2026-12-20
- The page password can be changed on the device itself: Settings → "Page login" (8–32 printable
  characters, entered twice). It is stored in flash and survives updates; the value is never shown
  or sent to Home Assistant. The default-password warning disappears after the change.
- Forgot the password: hold the BOOT button on the board for 10 seconds to go back to the firmware one.

### 0.20.1 — 2026-12-20
- Warning banner at the top of the page while the default password is in use, with a "Later" button
  that hides it in this browser. New diagnostic entity for the default password.

### 0.20.0 — 2026-12-20
- The device page now asks for a login, as in Star Keeper: user `admin`, password `teplyk-setup`
  by default. A device file can set its own (`web_user`, `web_password` in substitutions).
  The password cannot be changed from the page yet.

### 0.19.1 — 2026-12-20
- Setup access point password is now `teplyk-setup` (same on every device, printed on the label).
- Wi-Fi timings as in Star Keeper: the access point comes up after 5 minutes without the network
  (right away if no network is set), connection attempts continue meanwhile, and the device restarts
  after 60 minutes without Wi-Fi.

### 0.19.0 — 2026-12-20
- Network names like Star Keeper: in the router the device shows as `teplyk-XXXXXX` (MAC suffix),
  while the page stays at the short `http://teplyk.local`. The setup access point is `Teplyk-XXXX`
  (end of the MAC), so neighbouring devices never look alike.
- New file `teplyk_net.h` next to `teplyk.yaml` (needed for the short `.local` address).
- Device files can turn this off: `mdns_name: ""`, `ap_auto: "false"` (my `boiler.yaml` keeps
  `boiler.local` and its own access point name).

### 0.18.1 — 2026-12-20
- Default device name is plain `teplyk.local` (no MAC suffix). A device file can still rename it
  or turn the suffix back on.

### 0.18.0 — 2026-12-20
- English page. The default language comes from the browser (Ukrainian for `uk`, English otherwise);
  a Language switch sits at the top of Settings and the choice is remembered in the browser.
  Firmware messages (status, mode, wired sensor, time) are translated too. Zone names entered by the
  user are not translated. English uses a decimal point.

### 0.17.0 — 2026-12-20
- Passive Bluetooth proxy for Home Assistant: forwards advertisements of nearby BLE devices
  (no connections). Switch in Settings, off by default; the device restarts after switching.

### 0.16.0 — 2026-12-20
- History survives short power cuts (inverter switchover): the open hour is copied to flash every
  10 minutes and, after a restart, the hour continues or is closed from that copy. At most 10 minutes are lost.

### 0.15.3 — 2026-12-20
- Build fix: `DSTRule` / `ParsedTimezone` exist in both `api` and `time`; fully qualified as `esphome::time::`.

### 0.15.2 — 2026-12-20
- Fix: "Duplicate key on_value". The time source block had ended up inside the time zone select.
  The config check now catches duplicate keys.

### 0.15.1 — 2026-12-20
- The firmware is now **Teplyk**: all logic lives in `teplyk.yaml`. Default name `teplyk-XXXXXX.local`
  (MAC suffix), setup access point "Teplyk Setup".
- `boiler.yaml` is my device file: renamed to `boiler` (no suffix), my Wi-Fi and API key.
  A new device gets its own short file like that.
- Updates from the hub: `https://igorg.dev/firmware/teplyk/manifest.json`
  (ESPHome manifest format, example in `firmware/update-manifest.example.json`).

### 0.15.0 — 2026-12-20
- Fixed the 0.14.0 build for ESPHome 2026: selects are read by index, the time zone is set as a
  structure (`set_global_tz`), history initialisation fixed.
- Tabs removed: a gear button at the top right opens Settings, a cross closes them.
- Time: "From the internet / Manual" switch. Manual takes a date and time (or "Phone time"); the clock
  runs on its own, is saved to flash every 10 minutes and continues from the last saved time after a
  power cut. Country / city choice (13 options) for the time zone and daylight saving time.
- Updates from the firmware hub: every 6 hours the device reads the manifest (URL in
  `substitutions → update_manifest`) and shows the new version with an Update button.

### 0.14.0 — 2026-12-20 (did not build on ESPHome 2026, fixed in 0.15.0)
- Heating history: every hour the device records minutes of heating and the average temperature of
  both zones. Kept for 30 days, written to flash once an hour. Works without Home Assistant.
- History card on the main page: heating bars and zone temperature lines, Day / Week / Month switch,
  tapping a bar shows details.
- Two tabs: Boiler (heating, mode, zones, history) and Settings (sensors, data source, wired sensor,
  fail-safe, relay, time).
- New Time card: device time, where it comes from, time zone choice (saved).
- The "History" entity is disabled by default in HA (long string).

### 0.13.4 — 2026-12-20
- Wide screens get two columns: Heating and Mode on the left, both zones stacked on the right.
  Settings below, two tiles per row. Phone layout unchanged.

### 0.13.3 — 2026-12-20
- Responsive page: wider than 760 px the cards flow into several columns; on a phone they stay stacked.

### 0.13.2 — 2026-12-20
- Zone card warns when the HA entity that sends it a temperature looks like a different sensor than
  the one bound over Bluetooth (e.g. 55DC in the zone bound to CB:C0).

### 0.13.1 — 2026-12-20
- Boiler state shown as a boiler icon instead of a small pill: heating — flickering orange flame;
  idle — no flame, green light; overheat and fail-safe — orange exclamation mark; off — grey icon.
  A short explanation under the state.

### 0.13.0 — 2026-12-20
- HA channel reworked: the zone sensor is now picked in Home Assistant from a list instead of being
  written into the file. HA sends the temperature itself through the `esphome.boiler_zone_temperature`
  action (on every change and every minute). Automation blueprint: `ha/boiler_zone_sensor.yaml`.
- Removed the HA sensors built into the firmware (`ha_sensor_1/2`, MAC suffixes). Until the automation
  exists the HA channel is silent; in "HA + Bluetooth" mode zones use Bluetooth.
- The zone card shows which HA entity sends it a temperature.
- Unbinding a Bluetooth sensor no longer clears data that came from HA.

### 0.12.0 — 2026-12-20
- Shorter page: rarely used settings collapsed into blocks under "Settings" (Sensors nearby, Data source,
  Wired sensor, If all sensors go quiet, Boiler connection). A collapsed block shows its current value;
  the browser remembers which blocks are open.
- Zone "Maximum (stops the boiler)" moved under "More" with an explanation.
- Version number on the first line of both files; a copy of every version in `firmware/releases/vX.Y.Z/`.

### 0.11.0 — 2026-12-20
- The Heating card shows the temperature the boiler is controlled by: a big number with the zone name,
  the source (Bluetooth / via HA / wired) and the current target including the mode.
  In "Two zones" it shows the zone that is coldest relative to its target.
- New HA entities: controlling temperature, target and sensor.

### 0.10.0 — 2026-12-20
- Auto mode reworked: instead of "Eco on a schedule" there are now Day and Night.
  Each zone has a day target and a night target (set directly, not as a difference), plus
  "Day starts" (default 06:30) and "Night starts" (23:00). Night may be warmer than day.
- Eco stays as a separate manual mode: all targets lower by a set number of degrees.
- "Eco from / Eco to" removed (they remain unavailable in HA and can be deleted).

### 0.9.1 — 2026-12-20
- Mode card shows only the settings of the selected mode, with clearer labels.

### 0.9.0 — 2026-12-20
- Modes: Auto (schedule) / Home / Eco / Away.
  - Eco: all zone targets lower by a set number of degrees (default 2).
  - Away: one temperature for all zones (5–20 °C, default 15).
  - Auto: Eco during set hours (default 23:00–06:30, may cross midnight), Home otherwise.
  - Overheat limits apply in every mode. Zone cards show the current target including the mode.
- Time: SNTP (Europe/Kyiv), Home Assistant as backup.
- Boiler statistics: heating hours and number of starts today and yesterday (HA entities and a line on
  the page). Counters are saved to flash every 10 minutes.

### 0.8.1 — 2026-12-20
- Fixed the 0.8.0 build: the `wired_temp` sensor had gone missing
  (Builder: "Couldn't find ID 'wired_temp'").

### 0.8.0 — 2026-12-20
- Wired DS18B20 sensor: "Off" by default and not polled at all. The pin is set by hand (GPIO 3, 5, 6, 7, 10)
  or with the Find button: a one-off search on all safe pins that selects the pin it finds. Only the
  selected pin is polled.
- Restart button (shown when no sensor is found: ESPHome only sees wired sensors present at boot).
- The card subtitle shows the selected pin or "off, GPIO5 recommended".

### 0.7.0 — 2026-12-20 (never installed)
- Wired sensor pin choice: Auto or GPIO 3, 5, 6, 7, 10. Replaced in 0.8.0.

### 0.6.3 — 2026-12-20
- Control mode buttons are labelled with zone names instead of "Sensor 1/2"; sensor cards show the zone number.

### 0.6.2 — 2026-12-20
- Firmware version at the bottom of the page and in HA (firmware version entity, device Firmware field).
- This changelog.

### 0.6.1 — 2026-12-20
- Fix: after unbinding or replacing a sensor, the zone kept showing the old temperature marked "Bluetooth"
  for up to 10 minutes. Zone data is now cleared as soon as the MAC changes.
- "Sensors nearby": buttons on their own row, full MAC visible, signal in dBm, bound button highlighted.

### 0.6.0 — 2026-12-20
- Two zones: each sensor has a name, a target and a maximum (stops the boiler on overheat).
- Control mode: by sensor 1 / by sensor 2 (the other takes over) / two zones.
- The ESP listens to Xiaomi pvvx sensors (BTHome v2) over Bluetooth itself; binding by MAC from the page.
- Data source: HA only / HA + Bluetooth with priority / Bluetooth only.
- Optional wired DS18B20 on GPIO5 as a backup when both sensors are quiet.
- The Heating switch and the overheat limit stop the boiler at once, without the 5-minute delay.
- Own controller instead of `climate.thermostat` (no thermostat card in HA any more).
- `api: reboot_timeout: 0s` — no reboots without HA.

### 0.5.0 — 2026-12-20
- "Relay logic" switch: "Closed = heat" / "Closed = stop" (stop for Rinnai CN16), survives power cuts.
- The relay entity in HA renamed to "Boiler heating".

### 0.4.0 — 2026-12-20
- Adjustable ± range around the target (default 1 °C), on the page and in HA.

### 0.3.0 — 2026-12-20
- Settings are saved to flash every 5 s and survive power cuts.
- Wi-Fi `output_power: 8.5dB` for the C3 Super Mini.
- Fixed the `min_idle_time` option name.

### 0.2.0 — 2026-12-20
- Own page at boiler.local (`boiler-ui.js`) instead of the stock ESPHome one.
- Configurable fail-safe: turn the boiler off, or heat N minutes every M minutes; data timeout.

### 0.1.0 — 2026-12-20
- First version: ESP32-C3 + relay on GPIO4, temperature from HA, ESPHome thermostat, fail-safe off
  without data, "Boiler Fallback Hotspot" access point and improv_serial.

## Case

- **v3** (not printed): smaller USB-C opening (4.4 mm high), terminal window half as tall.
- **Lid v2** (printed): 0.15 mm clearance and friction ribs; fits case v2 and v3.
- **v2** (printed): rounded corners and mounting ears, 20 mm height for the shield + 1 mm clearance.
- **v1**: the first, rectangular one. Test plate for the 1.1 mm sockets fitted.
