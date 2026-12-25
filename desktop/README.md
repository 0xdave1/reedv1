# REED Desktop (Windows & macOS)

This folder packages the REED web application into a native desktop app for **Windows** and **macOS** using Electron and `electron-builder`, including a real **always-on-top, frameless, translucent floating teleprompter window** that sits near your webcam above Zoom, Google Meet, Microsoft Teams, OBS, or your camera app.

## What's included

- **REED Studio window** hosting the built web app (`../dist`) with Firebase Auth and offline local persistence over a local `127.0.0.1` server.
- **Floating Teleprompter window** (`src/prompter.html`) with live script/settings sync, WPM pacing, countdown, adjustable opacity, mirroring, font sizing, subtle eye-line guide, and click-through (ghost) mode.
- **System Tray / macOS Menu Bar** icon and quick controls.
- **Global Keyboard Shortcuts** (work even when another video/meeting app is focused):
  - `Ctrl+Shift+Space` / `Cmd+Shift+Space` — Play / Pause
  - `Ctrl+Shift+H` / `Cmd+Shift+H` — Show / Hide floating prompter
  - `Ctrl+Shift+R` / `Cmd+Shift+R` — Restart script
  - `Ctrl+Shift+Up` / `Cmd+Shift+Up` — Increase speed (+10 WPM)
  - `Ctrl+Shift+Down` / `Cmd+Shift+Down` — Decrease speed (-10 WPM)
  - `Ctrl+Shift+M` / `Cmd+Shift+M` — Toggle text mirroring

## Run locally

From the `desktop/` directory:

```bash
npm install
npm start
```

`npm start` builds the web app (`../dist`) and launches Electron.

## Build Windows & macOS installers

Build each platform installer on its matching OS (or in GitHub Actions matrix runners):

```bash
# Windows (.exe NSIS installer + portable build in desktop/release/)
npm run dist:win

# macOS (.dmg + .zip for Apple Silicon arm64 and Intel x64 in desktop/release/)
npm run dist:mac
```

## Notes on signing & permissions

- **macOS:** Hardened runtime entitlements (`entitlements.mac.plist`) and camera/microphone usage descriptions are preconfigured. For distribution outside your own Mac, sign and notarize with an Apple Developer ID certificate. For unsigned local test builds, right-click the app and choose **Open** the first time.
- **Windows:** Unsigned `.exe` builds may show a SmartScreen warning; click **More info → Run anyway** for local testing, or configure a Windows code-signing certificate in CI for public distribution.
- **Installers are not prebuilt in this repository**—you must run `npm run dist:win` / `npm run dist:mac` on Windows/macOS (or CI) to produce the actual binaries.
