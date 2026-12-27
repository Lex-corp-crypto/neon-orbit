<div align="center">

# 🚀 NEON ORBIT

### Cyberpunk Arcade Roguelite for **iOS**, **Android** & **Web PWA**

[![Flutter CI/CD](https://github.com/Lex-corp-crypto/neon-orbit/actions/workflows/ci-release.yml/badge.svg)](https://github.com/Lex-corp-crypto/neon-orbit/actions/workflows/ci-release.yml)
[![Play Online](https://img.shields.io/badge/Play%20Now-Web%20PWA-00F5FF?style=for-the-badge&logo=googlechrome&logoColor=060918)](https://lex-corp-crypto.github.io/neon-orbit/)
[![Android APK](https://img.shields.io/badge/Download-Android%20APK-3DDC84?style=for-the-badge&logo=android&logoColor=060918)](https://github.com/Lex-corp-crypto/neon-orbit/releases/latest)
[![iOS Build](https://img.shields.io/badge/Download-iOS%20IPA-FFFFFF?style=for-the-badge&logo=apple&logoColor=060918)](https://github.com/Lex-corp-crypto/neon-orbit/releases/latest)

**Pilot a hyper-agile neon starfighter at 60 FPS, chain Hyper-Dash slices, unlock roguelite upgrades after every wave, unleash EMP Novas, and take down multi-phase Titan Bosses.**

</div>

---

## ✨ Features

| Feature | Details |
| :--- | :--- |
| **🎮 60 FPS Native Engine** | Pure Flutter `CustomPainter` + `Ticker` simulation engine — silky smooth on iOS, Android, and Web with zero heavy external game engine bloat. |
| **🕹️ One-Thumb Mobile Controls** | Smooth relative drag anywhere on screen (your finger never blocks your ship), auto-aim plasma cannons, double-tap or thumb button for **Hyper-Dash**, and **EMP Nova** ultimate. |
| **🃏 Roguelite Wave Upgrades** | Pick 1 of 3 tactical cards after every wave: *Twin Plasma*, *Fire Overclock*, *Phase Shield*, *Hyper Dash*, *Orbital Drones*, *Chain Lightning*, *Magnet Core*, *Nova Overdrive*. |
| **👾 6 Enemy Archetypes + 3 Titan Bosses** | Drifters, Laser-Telegraphed Snipers, Splitters, Orbiters, Shielded Juggernauts + **Apex Sentinel**, **Chrono Hydra**, and **Omega Core** multi-phase bosses! |
| **🔥 3 Game Modes** | **Endless Arcade**, **Daily Challenge** (deterministic global daily seed), and **Boss Rush**. |
| **🎨 Unlockable Hangar & Medals** | 4 unlockable neon ship skins (*Cyber Cyan*, *Crimson Dawn*, *Emerald Matrix*, *Solar Sovereign*) + 8 persistent achievements + FR/EN language toggle + Haptic feedback. |

---

## 📲 Download & Install (Android, iOS & Web)

### 🤖 Android (`.apk`)
1. Go to the [**Latest GitHub Release**](https://github.com/Lex-corp-crypto/neon-orbit/releases/latest) and download `neon-orbit-android.apk`.
2. Open the APK on your Android phone (allow *Install unknown apps* if prompted) and play!

### 🍎 iOS (`.ipa` or PWA / Xcode)
- **Option 1 — Instant Install (No PC, Safari PWA):** Open [lex-corp-crypto.github.io/neon-orbit](https://lex-corp-crypto.github.io/neon-orbit/) in Safari → tap **Share** → **Add to Home Screen** (*Sur l'écran d'accueil*). Launches fullscreen like a native app!
- **Option 2 — Sideload `.ipa` (AltStore / Sideloadly / TestFlight):** Download `neon-orbit-ios-unsigned.ipa` from the [**Latest Release**](https://github.com/Lex-corp-crypto/neon-orbit/releases/latest) and sign with your Apple ID via AltStore or Sideloadly.
- **Option 3 — Build with Xcode (macOS):**
  ```bash
  flutter pub get
  flutter build ios --release
  open ios/Runner.xcworkspace
  ```

### 🌐 Web & Desktop
Play directly in any browser at **[https://lex-corp-crypto.github.io/neon-orbit/](https://lex-corp-crypto.github.io/neon-orbit/)** (supports mouse drag + `WASD`/Arrow keys, `Space` to Dash, `E`/`Shift` for EMP Nova).

---

## 🏗️ Architecture

```mermaid
flowchart LR
    UI["Screens (Home, Game, Hangar, Medals)"] --> Engine["60 FPS GameEngine (Pure Dart)"]
    Engine --> Painter["CustomPainter Neon Renderer"]
    Engine --> Haptics["HapticFeedback Cues"]
    UI --> Storage["StorageService (SharedPreferences)"]
    CI["GitHub Actions CI/CD"] --> APK["Android APK Release"]
    CI --> IPA["iOS IPA Build (macOS)"]
    CI --> Pages["Web PWA (GitHub Pages)"]
```

---

## 🛠️ Run Locally & Test

```bash
git clone https://github.com/Lex-corp-crypto/neon-orbit.git
cd neon-orbit
flutter pub get
flutter test
flutter run
```

---

## 👨‍💻 Author

Created by **[Amadou H Traoré (@Lex-corp-crypto)](https://github.com/Lex-corp-crypto)** — AI Student, Full-Stack Developer & STEM/Robotics Trainer.
Portfolio: **[lex-corp-crypto.github.io](https://lex-corp-crypto.github.io)**
