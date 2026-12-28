# Clash Royale Helper — Android Floating Overlay (`APK`)

A native Kotlin Android app that draws a **draggable floating strategy HUD** directly on top of Clash Royale using Android's `SYSTEM_ALERT_WINDOW` ("Display over other apps") permission.

## Features
- **True Floating Overlay:** Stays on top of Clash Royale while you play.
- **Always-Visible #1 Move Callout:** Shows `[ACTION] Card Name (Confidence %)`, elixir trade, and placement advice.
- **Expandable Quick Controls (`+` button):** Adjust your elixir (`-1` / `+1`) and tap common opponent threats (`Hog Rider`, `Goblin Barrel`, `Balloon`, `Mega Knight`, `P.E.K.K.A`, `Golem`, `Graveyard`, `Princess`, `Miner`, `X-Bow`) to instantly recalculate the best counter.
- **100% Offline & Fair-Play Safe:** Runs locally on your phone with zero game modification or memory reading.

## Option 1: Build APK in the Cloud (Recommended — No Android Studio Needed)
1. Push this repository to GitHub.
2. Open the **Actions** tab on GitHub and run **Build Android Overlay APK**.
3. Download **`ClashRoyaleHelper-Overlay-APK`** (`app-debug.apk`) and install it on your Android phone.

## Option 2: Build Locally with Android Studio
1. Open `android-overlay/` in **Android Studio** (with JDK 17 and Android SDK 34).
2. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Install `app/build/outputs/apk/debug/app-debug.apk` onto your Android device.
