#!/usr/bin/env bash
set -euo pipefail

APP_PATH="$1"
OUT_DIR="$2"
BUNDLE_ID="${3:-app.kismo.demo}"
mkdir -p "$OUT_DIR"

DEVICE_ID=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
data = json.load(sys.stdin)["devices"]
best = None
for runtime, devices in data.items():
    if "iOS" not in runtime:
        continue
    for d in devices:
        name = d["name"]
        if name.startswith("iPhone") and "Pro" in name and "Max" not in name:
            best = (runtime, d["udid"], name)
if not best:
    for runtime, devices in data.items():
        for d in devices:
            if d["name"].startswith("iPhone"):
                best = (runtime, d["udid"], d["name"])
print(best[1])
')
echo "Using simulator $DEVICE_ID"

xcrun simctl boot "$DEVICE_ID" || true
xcrun simctl bootstatus "$DEVICE_ID" -b
xcrun simctl ui "$DEVICE_ID" appearance dark || true
xcrun simctl status_bar "$DEVICE_ID" override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
xcrun simctl install "$DEVICE_ID" "$APP_PATH"

shot() {
  sleep "${2:-6}"
  xcrun simctl io "$DEVICE_ID" screenshot "$OUT_DIR/$1.png"
  echo "saved $1"
}

open_url() {
  xcrun simctl openurl "$DEVICE_ID" "$1"
}

xcrun simctl launch "$DEVICE_ID" "$BUNDLE_ID"
shot 01-onboarding 12

open_url "kismo://demo?to=%2Fhome&name=Alex"
shot 02-home 8
open_url "kismo://lives"
shot 03-live-room 8
open_url "kismo://categories"
shot 04-categories
open_url "kismo://activity"
shot 05-activity
open_url "kismo://profile"
shot 06-profile
open_url "kismo://admin"
shot 07-admin
open_url "kismo://demo?to=%2Fcreate&seller=1"
shot 08-start-selling 8
open_url "kismo://settings/currency"
shot 09-currency
open_url "kismo://cashout"
shot 10-cash-out

xcrun simctl shutdown "$DEVICE_ID" || true
