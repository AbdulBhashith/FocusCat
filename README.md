<div align="center">
  <img src="assets/images/icon.png" alt="FocusCat Icon" width="112" height="112" />
  <h1>FocusCat</h1>
  <p><strong>A cozy, gamified Focus Timer & Personal Life Companion for Android</strong></p>

  <p>
    <a href="https://github.com/AbdulBhashith/FocusCat/actions/workflows/ci-quality-gate.yml">
      <img src="https://github.com/AbdulBhashith/FocusCat/actions/workflows/ci-quality-gate.yml/badge.svg" alt="Quality Gate" />
    </a>
    <a href="https://github.com/AbdulBhashith/FocusCat/actions/workflows/cd-android-release.yml">
      <img src="https://github.com/AbdulBhashith/FocusCat/actions/workflows/cd-android-release.yml/badge.svg" alt="Android Release Pipeline" />
    </a>
    <a href="https://github.com/AbdulBhashith/FocusCat/releases/latest">
      <img src="https://img.shields.io/github/v/release/AbdulBhashith/FocusCat?color=FF8A5B&label=Latest%20APK" alt="Latest Release" />
    </a>
    <img src="https://img.shields.io/badge/Expo-SDK%2058-4630EB?logo=expo&logoColor=white" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-7CC491" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="https://github.com/AbdulBhashith/FocusCat/releases/latest"><strong>Download Latest APK</strong></a> •
    <a href="CHANGELOG.md">Changelog</a> •
    <a href="CONTRIBUTING.md">Contributing</a>
  </p>
</div>

---

## Features

### Focus & Cozy Cat Companion
- **Focus Timer:** Distraction-free Sanctuary Focus Mode with `45m`, `25m`, `15m`, `5m` presets, custom `1–120m` stepper, wall-clock `endTimeMs` accuracy, completion chime, and optional **Keep Screen Awake**.
- **Fair Reward System:** Rewards are calculated strictly from actual elapsed minutes (no reward under 1 full minute).
- **Cat Collection, Garden & Shop:** 6 illustrated SVG cats (`Mochi`, `Yuzu`, `Miso`, `Taro`, `Matcha`, `Pudding`), custom renaming, collars, 33 shop items (accessories, toys, garden decor, food), vitality care, and an interactive meadow garden with petting & feeding.
- **Themes & Day/Night Mode:** 4 handcrafted cozy themes (*Warm Oat*, *Matcha*, *Sakura*, *Blueberry*), each with Day and starry Night palettes.

### Life Hub (Offline-First)
- **Notes, To-Do & Reminders:** Google Keep–style pastel note cards (grid/list, checklists, pins, search, labels), prioritized To-Do list with one-tap **Focus** handoff, and recurring birthday/anniversary/event countdowns.
- **Daily Deen Tracker:** Deterministic daily Quran verse / Hadith (20 Quran verses + 15 authentic Hadiths with shuffle, bookmark & share), **Salah** tracker with **Daily** (zero-scroll single card for all 5 prayers: On-time, Late, Qada & Sunnah), **Weekly**, and color-coded **Monthly** views, plus **Fasting** tracker with Daily / Weekly / Monthly calendars.
- **Finance & Split:** Personal cashflow manager (monthly Income/Expense/Net, savings rate, Cash/UPI/Card accounts, category bars, overall & per-category budgets, recurring bills), **IOUs (`Owed to Me` / `I Owe`)** with partial repayments & settlements, and multi-trip **Split with Friends** with minimum-transfer debt simplification and shareable summaries.

---

## Download & Install (Android)

1. Open **[Releases](https://github.com/AbdulBhashith/FocusCat/releases/latest)**.
2. Download `FocusCat-vX.Y.Z.apk` (`arm64-v8a`).
3. Open the APK on your Android phone and approve installation if prompted.

All progress and personal data are stored **locally on-device** using `AsyncStorage` (`@focuscat/state/v1` and `@focuscat/life/v1`). No account or cloud login is required.

---

## Project Structure

```text
├── app/                     # Expo Router screens
│   ├── (tabs)/              # Bottom tab navigator (Focus, Garden, Cats, Shop, Life)
│   ├── notes.tsx            # Keep-style Notes, To-Do & Reminders
│   ├── deen.tsx             # Salah, Fasting & Daily Quran/Hadith
│   ├── split.tsx            # Personal Finance, IOUs & Trip Splitting
│   └── success.tsx          # Session completion celebration modal
├── src/
│   ├── components/          # Reusable design system & SVG illustrations
│   ├── domain/              # Pure TypeScript domain logic & calculations
│   ├── store/               # AsyncStorage-backed React contexts
│   ├── theme/               # Design tokens & 4 Day/Night theme palettes
│   └── utils/               # Audio & haptics helpers
├── tests/                   # node:test unit suites covering all domains
├── assets/                  # App icons, Lottie animations & completion chime
└── .github/workflows/       # Automated CI/CD pipelines
```

---

## CI/CD Pipelines

| Workflow | Trigger | What it does |
| --- | --- | --- |
| **Quality Gate (Types, Tests & Bundle)** | Push / PR to `main` | Runs `npm ci`, `npx tsc --noEmit`, `npm test`, and `npx expo export --platform android` |
| **Android Release Pipeline** | Push to `main` (non-docs) / manual | Verifies types & tests, prebuilds Android, compiles `arm64-v8a` release APK, computes SHA-256, and publishes a GitHub Release |

Optional repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) enable custom release signing; without them, the pipeline defaults to debug signing for sideloading.

---

## Local Development

```bash
npm install
npx expo start --android   # Run in Expo Go or emulator
npx tsc --noEmit           # Strict TypeScript check
npm test                   # Run all unit test suites (node:test)
```

---

## Tech Stack

- **Framework:** Expo SDK 58 • React Native 0.88 • TypeScript (strict)
- **Navigation:** Expo Router
- **Animation & Media:** Reanimated 4 • React Native SVG • Lottie • Expo Audio • Expo Haptics
- **Storage & UI:** AsyncStorage • Nunito (`@expo-google-fonts/nunito`) • Lucide Icons

---

## License

Released under the [MIT License](LICENSE).
