# Teplyk — first install and setup

For the device page on the hub. Plain steps for someone who has never flashed an ESP32.

## What you need

- An ESP32-C3 Super Mini with the relay shield (Teplyk board) and a USB-C **data** cable.
- A computer with **Chrome or Edge** (other browsers cannot talk to USB devices).
- The latest **full image** from this page: `teplyk_vX.Y.Z_esp32c3_full.bin`.
  Use the full image only for the very first flash. Later updates install from the device page.

## 1. Flash the firmware (once)

1. Download `teplyk_vX.Y.Z_esp32c3_full.bin` from this page.
2. Plug the board into the computer with the USB-C cable.
3. Open **https://web.esphome.io** in Chrome or Edge and press **Connect**.
4. Pick the board's port (usually "USB JTAG/serial debug unit") and press **Connect**.
5. Press **Install**, choose the downloaded `_full.bin` file and wait until it says the install is complete (about a minute).

If the board does not show up or the install fails: unplug it, **hold the BOOT button**, plug it back in, release BOOT, and try again.

Command line instead of the browser:

```
esptool.py --chip esp32c3 write_flash 0x0 teplyk_vX.Y.Z_esp32c3_full.bin
```

## 2. Connect it to Wi-Fi

1. Power the board (USB charger is fine). After a few seconds it opens its own Wi-Fi network
   **`Teplyk-XXXX`** (XXXX = end of the board's MAC address). Password: **`teplyk-setup`**.
2. Join that network with a phone. The setup page opens by itself; if not, open **http://192.168.4.1**.
3. Pick your home Wi-Fi, enter its password, save. The board restarts and joins your network.

If the home Wi-Fi is gone for 5 minutes, the `Teplyk-XXXX` network comes back on its own so you can fix the settings; the board keeps trying to reconnect meanwhile.

## 3. Open the device page

- Open **http://teplyk.local** (on some Android phones `.local` does not work: use the IP address
  shown for **`teplyk-xxxxxx`** in your router's client list).
- Log in with **`admin`** / **`teplyk-setup`**. Tick "Remember this device" and let the phone save the password, so you are not asked again for 30 days.
- A banner asks you to change the default password: Settings (gear icon) → **Page login**.
  Forgot it later? Hold the BOOT button on the running board for 10 seconds to go back to `teplyk-setup`.

Changing Wi-Fi later: hold BOOT for 3 seconds. The board restarts with the `Teplyk-XXXX` network for 10 minutes
(the blue LED blinks) and the same setup page. Your saved Wi-Fi stays until you pick a new one; if nothing
is chosen, it goes back to it. Hold BOOT for 3 seconds again to leave early.
- The language switch (EN / UA) is at the top of the page.

## 4. Sensors

- Teplyk reads **Xiaomi LYWSD03MMC** thermometers flashed with the **pvvx** custom firmware in
  **BTHome** format, directly over Bluetooth — no Home Assistant needed.
- Settings → **Sensors nearby** lists the thermometers it can hear; tap a zone to bind each one.
- With Home Assistant, a zone can also take its temperature from any HA sensor (see the project's HA blueprint).

## 5. Connect to the boiler

- The relay's **COM** and **NO** contacts go to the boiler's external-thermostat (room thermostat) input as a dry contact.
- Settings → **Boiler connection**: choose what a closed contact means for your boiler
  ("Closed — heat" or "Closed — stop"). For Rinnai it is "Closed — stop": if the board ever loses
  power, the boiler simply works from its own panel. On Rinnai RB 6th series (e.g. RB-206) the input is
  CN3 next to the DIP switches, outer pins 1 and 4 (about 5 V); older Rinnai boards use CN16, pins 1 and 4.
- If in doubt about which terminals to use, check the boiler's manual or ask a gas engineer before connecting.

## Updates

Settings → **Updates**. The device checks this hub every 6 hours and shows an **Update** button when a
newer version is here. No cable and no computer needed.
