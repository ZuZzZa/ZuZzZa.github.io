#!/usr/bin/env python3
"""Publish a Teplyk build to this hub.

Usage (CI or by hand, from the repo root):
  python firmware-src/teplyk/publish.py [--ota PATH] [--full PATH] [--notes "line1\nline2"]

Without --ota/--full it looks for the newest ESPHome build output under
firmware-src/teplyk/.esphome/build/teplyk/. Version comes from fw_version in
teplyk.yaml. Writes firmware/teplyk/vX.Y.Z/*, manifest.json (ESPHome format,
read by devices), latest.json and the release entry in data.json.
"""
import argparse, glob, hashlib, json, os, re, shutil, sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "firmware-src", "teplyk")
OUT = os.path.join(ROOT, "firmware", "teplyk")

def newest(patterns):
    files = []
    for p in patterns:
        files += glob.glob(os.path.join(SRC, ".esphome", "build", "teplyk", "**", p), recursive=True)
    files = [f for f in files if os.path.isfile(f)]
    return max(files, key=os.path.getmtime) if files else None

def changelog_notes(ver):
    try:
        txt = open(os.path.join(SRC, "CHANGELOG.md"), encoding="utf-8").read()
    except OSError:
        return []
    m = re.search(r"^### " + re.escape(ver) + r"\b.*?$(.*?)(?=^### |\Z)", txt, re.S | re.M)
    if not m:
        return []
    notes, cur = [], ""
    for line in m.group(1).splitlines():
        if line.startswith("- "):
            if cur: notes.append(cur)
            cur = line[2:].strip()
        elif line.strip() and cur:
            cur += " " + line.strip()
    if cur: notes.append(cur)
    return notes

def summary(text, limit=200):
    """First sentences of the note that fit in limit characters, never cut mid-sentence."""
    if len(text) <= limit:
        return text
    out = ""
    for part in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(part) + 1 > limit:
            break
        out = (out + " " + part).strip()
    if out:
        return out
    cut = text[:limit - 1]
    if " " in cut:
        cut = cut[:cut.rindex(" ")]
    return cut.rstrip(" ,;:—-") + "…"

def human(n):
    return f"{n / 1048576:.1f} MB" if n >= 1048576 else f"{n // 1024} KB"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ota"); ap.add_argument("--full"); ap.add_argument("--notes", default="")
    a = ap.parse_args()
    yml = open(os.path.join(SRC, "teplyk.yaml"), encoding="utf-8").read()
    ver = re.search(r'fw_version:\s*"([^"]+)"', yml).group(1)
    ota = a.ota or newest(["firmware.ota.bin", "*.ota.bin"])
    full = a.full or newest(["firmware.factory.bin", "*.factory.bin"])
    if not ota:
        sys.exit("No OTA image found")
    vdir = os.path.join(OUT, f"v{ver}")
    if os.path.exists(vdir):
        sys.exit(f"v{ver} is already published — bump fw_version in teplyk.yaml first")
    os.makedirs(vdir)
    ota_name = f"teplyk_v{ver}_esp32c3.ota.bin"
    shutil.copyfile(ota, os.path.join(vdir, ota_name))
    md5 = hashlib.md5(open(ota, "rb").read()).hexdigest()
    sha = hashlib.sha256(open(ota, "rb").read()).hexdigest()
    files = [{"board": "ESP32-C3", "type": "ota", "name": ota_name, "size": human(os.path.getsize(ota)),
              "path": f"firmware/teplyk/v{ver}/{ota_name}"}]
    full_rel = None
    if full:
        full_name = f"teplyk_v{ver}_esp32c3_full.bin"
        shutil.copyfile(full, os.path.join(vdir, full_name))
        full_rel = f"firmware/teplyk/v{ver}/{full_name}"
        files.append({"board": "ESP32-C3", "type": "full", "name": full_name,
                      "size": human(os.path.getsize(full)), "path": full_rel})
    notes = [n for n in a.notes.splitlines() if n.strip()] or changelog_notes(ver) or [f"Teplyk {ver}"]
    bad = [n for n in notes if re.search("[\u0400-\u04FF]", n)]
    if bad:
        sys.exit("Release notes must be in English, found Cyrillic in: " + bad[0][:80])
    today = date.today().isoformat()
    manifest = {"name": "Teplyk", "version": ver, "builds": [{"chipFamily": "ESP32-C3", "ota": {
        "path": f"v{ver}/{ota_name}", "md5": md5, "summary": summary(notes[0]),
        "release_url": "https://igorg.dev/#/firmware"}}]}
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    latest = {"version": ver, "date": today, "ota": f"firmware/teplyk/v{ver}/{ota_name}", "ota_sha256": sha,
              "ota_md5": md5, "full": full_rel, "notes": notes}
    json.dump(latest, open(os.path.join(OUT, "latest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    dpath = os.path.join(ROOT, "data.json")
    raw = open(dpath, encoding="utf-8").read()
    data = json.loads(raw)
    proj = next(p for p in data["projects"] if p["id"] == "teplyk")
    for r in proj["releases"]:
        r["latest"] = False
    proj["releases"].insert(0, {"version": ver, "date": today, "latest": True, "notes": notes, "files": files})
    open(dpath, "w", encoding="utf-8").write(json.dumps(data, ensure_ascii=False, indent=2) + ("\n" if raw.endswith("\n") else ""))
    print(f"Published Teplyk v{ver} (md5 {md5})")

if __name__ == "__main__":
    main()
