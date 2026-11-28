# Installing the iOS build

Every push to `main` (and every manual run) builds the app in GitHub Actions and
attaches the results to the run.

## Where to find the build

1. Open the repository on GitHub and go to **Actions → iOS build**.
2. Open the latest green run.
3. Scroll to **Artifacts** and download:
   - **Kismo-unsigned.ipa** (or **Kismo-signed.ipa**) — the app for iPhone, downloaded as a plain `.ipa` file.
   - **simulator-screenshots** — screenshots taken in the iOS Simulator during the run.
   - **web-screenshots** — the same screens rendered in a browser.
   - **Kismo-simulator-app** — a build for the iOS Simulator on a Mac.

To start a build by hand: **Actions → iOS build → Run workflow**.

GitHub keeps artifacts for 90 days by default.

---

## Route A: unsigned IPA (no Apple Developer account needed)

When no signing secrets are set, the run produces `Kismo-unsigned.ipa`. You sign
it on your own computer with your Apple ID using a sideloading tool.

### With Sideloadly (Windows or macOS)

1. Install [Sideloadly](https://sideloadly.io) and, on Windows, iTunes and iCloud
   from Apple's website (not the Microsoft Store).
2. Download the **Kismo-unsigned.ipa** artifact.
3. Connect your iPhone with a cable and tap **Trust** on the phone.
4. Open Sideloadly, drag the `.ipa` into it, enter your Apple ID and press **Start**.
5. On the iPhone: **Settings → General → VPN & Device Management**, tap your
   Apple ID and choose **Trust**.
6. On iOS 16 and later, turn on **Settings → Privacy & Security → Developer Mode**
   and restart when asked.
7. Open Kismo.

### With AltStore (Windows or macOS)

1. Install AltServer on your computer and AltStore on your iPhone
   ([altstore.io](https://altstore.io)).
2. Copy `Kismo-unsigned.ipa` to the iPhone (AirDrop, Files or iCloud Drive).
3. In AltStore, go to **My Apps → +** and pick the file.
4. Trust the developer profile and turn on Developer Mode as in steps 5–6 above.

### AltStore source (automatic updates)

Every build of the `claude/app-playbook-kb34f7` branch is published as a release with the IPA
and an AltStore source file. Add this source once in AltStore (**Browse → Sources → +**):

```
https://github.com/Youtube77077/kismo/releases/latest/download/source.json
```

AltStore then shows each new build as an update. The latest IPA on its own is always at:

```
https://github.com/Youtube77077/kismo/releases/latest/download/Kismo.ipa
```

### Good to know

- With a free Apple ID the app runs for **7 days**, then needs to be re-signed
  (Sideloadly and AltStore can refresh it). A paid developer account extends this
  to one year.
- A free Apple ID can have up to 3 sideloaded apps at a time.

---

## Route B: signed IPA (Apple Developer account)

Add these repository secrets under **Settings → Secrets and variables → Actions →
New repository secret**. The next run then produces `Kismo-signed.ipa`.

| Secret                            | What to put in it                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| `IOS_CERTIFICATE_P12_BASE64`      | Your Apple Distribution certificate exported as `.p12`, base64-encoded                   |
| `IOS_CERTIFICATE_PASSWORD`        | The password you chose when exporting the `.p12`                                         |
| `IOS_PROVISIONING_PROFILE_BASE64` | An Ad Hoc provisioning profile (`.mobileprovision`), base64-encoded                      |
| `IOS_TEAM_ID`                     | Your 10-character Team ID (Apple Developer → Membership)                                 |
| `IOS_EXPORT_METHOD`               | Optional. Defaults to `release-testing` (Ad Hoc). Use `app-store-connect` for TestFlight |

### Getting the files

1. In [Apple Developer → Identifiers](https://developer.apple.com/account/resources/identifiers/list),
   create an App ID. The build uses the bundle ID from your provisioning profile,
   so any ID works (for example `com.yourname.kismo`).
2. Under **Devices**, register the UDID of each iPhone that should install the app
   (Ad Hoc only).
3. Under **Certificates**, create an **Apple Distribution** certificate, install it
   on a Mac, then in **Keychain Access** right-click it → **Export** → `.p12`.
4. Under **Profiles**, create an **Ad Hoc** profile for your App ID, certificate
   and devices, and download it.
5. Base64-encode both files and paste the output into the secrets:

```bash
base64 -i certificate.p12 | pbcopy
```

```bash
base64 -i profile.mobileprovision | pbcopy
```

### Installing a signed build

- **Ad Hoc:** open the `.ipa` with Apple Configurator, Finder (drag onto the
  connected iPhone) or a service such as Diawi.
- **TestFlight:** set `IOS_EXPORT_METHOD` to `app-store-connect` and upload the
  `.ipa` with Transporter.

Signing files are only ever read from GitHub Secrets. They are never stored in the
repository, and the temporary keychain is deleted at the end of every run.

---

## Running in the iOS Simulator (Mac)

1. Download **Kismo-simulator-app** and unzip it.
2. Start a simulator (`open -a Simulator`).
3. Drag `Kismo.app` onto the simulator window, or run:

```bash
xcrun simctl install booted Kismo.app
```

## Useful links inside the app

These open straight to a screen (Safari, Notes or `xcrun simctl openurl booted …`):

| Link                                 | Opens                               |
| ------------------------------------ | ----------------------------------- |
| `kismo://lives`                      | Swipe through live shows            |
| `kismo://admin`                      | Admin panel                         |
| `kismo://demo?to=%2Fhome&speed=5`    | Skips setup, opens Home at 5× speed |
| `kismo://demo?to=%2Fcreate&seller=1` | Skips setup as an approved seller   |

The admin panel also opens by holding the Kismo logo on Home for a moment.
