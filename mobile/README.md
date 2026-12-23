# REED V1 — Mobile Application (Expo + Kotlin + Swift)

This directory contains the production-structured **REED V1** mobile application built with **Expo SDK 52 (development builds)**, **React Native**, **TypeScript (strict)**, **Reanimated**, **Gesture Handler**, **Zustand**, **SQLite (`expo-sqlite`)**, and custom **Expo Modules API** native modules for **Android (Kotlin)** and **iOS (Swift / AVFoundation)**.

> Note: The repository root still hosts the interactive React + Vite web preview (`src/` + `index.html`) so browser previews continue working seamlessly alongside `/mobile/`.

## Architecture

```text
mobile/
├── App.tsx                           # Root navigation, SQLite hydration & native overlay launch
├── app.json                          # Permissions & Expo plugin configuration
├── eas.json                          # EAS Build profiles (development / preview / production)
├── babel.config.js                   # Reanimated plugin
├── tsconfig.json                     # Strict TypeScript configuration
├── src/
│   ├── theme/tokens.ts               # Warm white, deep forest green, soft grey & dark studio tokens
│   ├── types/models.ts               # Domain types + Slow (100) / Normal (160) / Fast (220) / Custom helpers
│   ├── engine/teleprompterEngine.ts  # Platform-independent layout-aware scrolling engine
│   ├── db/database.ts                # expo-sqlite schema, migrations & CRUD
│   ├── store/useReedStore.ts         # Zustand store backed by SQLite
│   ├── components/
│   │   ├── ReedLogo.tsx
│   │   └── SpeedPresets.tsx
│   └── screens/
│       ├── OnboardingScreen.tsx      # A. Intro, explanation & platform permission guidance
│       ├── HomeScreen.tsx            # B. Branding, New Script, Recent, Quick-start record
│       ├── ScriptStudioScreen.tsx    # C. Library, search, clipboard paste, autosave, duplicate, delete
│       ├── TeleprompterSettingsScreen.tsx # D. Speed presets, 60–300 WPM, typography, mirror, countdown
│       ├── ReadingScreen.tsx         # E. Reanimated + Gesture Handler layout-aware reading studio
│       ├── CameraRecordingScreen.tsx # F. Native iOS AVFoundation view + Android overlay launcher
│       └── SettingsScreen.tsx        # G. Reading, Display, Playback, Camera, Permissions & About
└── modules/
    ├── reed-floating-overlay/        # Android native system-wide floating teleprompter
    │   ├── expo-module.config.json
    │   ├── index.ts
    │   └── android/
    │       ├── build.gradle
    │       └── src/main/
    │           ├── AndroidManifest.xml
    │           └── java/expo/modules/reedfloatingoverlay/
    │               ├── ReedFloatingOverlayModule.kt
    │               └── ReedFloatingOverlayService.kt
    └── reed-ios-camera/              # iOS native AVFoundation camera & recording module
        ├── expo-module.config.json
        ├── index.ts
        └── ios/
            ├── ReedIosCamera.podspec
            ├── ReedIosCameraModule.swift
            └── ReedCameraPreviewView.swift
```

## Native Permissions

### Android (`modules/reed-floating-overlay/android/src/main/AndroidManifest.xml` & `app.json`)
- `SYSTEM_ALERT_WINDOW` — Required to draw the floating teleprompter window above third-party camera apps via `WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY`.
- `FOREGROUND_SERVICE` & `FOREGROUND_SERVICE_SPECIAL_USE` — Required on Android 14+ to keep the floating overlay service alive with an ongoing notification (`teleprompter_overlay_window`).
- `POST_NOTIFICATIONS` — Allows displaying the persistent notification with a one-tap Close action.
- `CAMERA`, `RECORD_AUDIO`, `READ_MEDIA_VIDEO` — Optional permissions for in-app media workflows.

### iOS (`app.json` Info.plist)
- `NSCameraUsageDescription` — Live `AVCaptureSession` camera preview.
- `NSMicrophoneUsageDescription` — Audio capture via `AVCaptureMovieFileOutput`.
- `NSPhotoLibraryAddUsageDescription` / `NSPhotoLibraryUsageDescription` — Saving takes to Photos via `PHPhotoLibrary`.

## Build & Run Commands (Development Builds Required)

Native Kotlin and Swift modules **cannot run in Expo Go**; use development builds:

```bash
cd mobile
npm install
npx expo prebuild --clean

# Local builds
npm run android   # Requires Android Studio / SDK
npm run ios       # Requires macOS + Xcode

# Cloud builds via EAS
npm run build:dev:android
npm run build:dev:ios
```

## Honest Verification Status

This codebase was authored in a Linux container without the Android SDK/Gradle or macOS/Xcode toolchain:
- **Implemented:** Full Expo project configuration, strict TypeScript domain models, platform-independent `TeleprompterEngine`, SQLite database layer, Zustand store, all 7 React Native screens, Kotlin `WindowManager` foreground service floating overlay, and Swift `AVFoundation` camera/recording view.
- **Not Yet Device-Verified:** Native Kotlin compilation/overlay rendering above third-party Android camera apps and native Swift `AVCaptureSession` recording/Photos saving must be compiled and verified on real Android and iOS hardware before release.

## Phase 6 Device Testing Checklist
1. **Android:** Grant "Display over other apps", launch overlay, open Google Camera / Samsung Camera, verify drag handle, corner resize handle, Play/Pause/Restart, WPM smoothness on 1,500+ word scripts, and clean removal via notification Close button.
2. **Android Interruptions:** Handle incoming phone call, screen lock/unlock, and permission revocation cleanly without service leaks.
3. **iOS:** Grant Camera + Microphone permissions, verify front/rear lens switching, start/stop recording while script scrolls, review `.mov` output, save to Photos, and test denied permission recovery.
4. **Persistence:** Force-quit and reopen app; confirm SQLite scripts, word counts, saved reading positions, and preferences remain intact.
