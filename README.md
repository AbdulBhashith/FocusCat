<div align="center">
  <img src="assets/images/icon.png" alt="FocusCat Icon" width="112" height="112" />
  <h1>FocusCat</h1>
  <p><strong>A cozy, 100% offline Focus Timer &amp; Personal Life Companion for Android</strong></p>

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
    <a href="https://github.com/AbdulBhashith/FocusCat/releases">
      <img src="https://img.shields.io/github/downloads/AbdulBhashith/FocusCat/total?color=6EAEE0&label=Total%20Downloads" alt="Total APK Downloads" />
    </a>
    <a href="https://github.com/AbdulBhashith/FocusCat/releases/latest">
      <img src="https://img.shields.io/github/downloads/AbdulBhashith/FocusCat/latest/total?color=F8C957&label=Latest%20Downloads" alt="Latest APK Downloads" />
    </a>
    <a href="https://github.com/AbdulBhashith/FocusCat/stargazers">
      <img src="https://img.shields.io/github/stars/AbdulBhashith/FocusCat?style=flat&color=B39DE0" alt="GitHub Stars" />
    </a>
    <img src="https://img.shields.io/badge/Expo-SDK%2058-4630EB?logo=expo&logoColor=white" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <img src="https://img.shields.io/badge/Privacy-100%25%20Offline-7CC491" alt="100% Offline" />
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-7CC491" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="https://github.com/AbdulBhashith/FocusCat/releases/latest"><strong>Download Latest APK</strong></a> •
    <a href="#ui-previews">UI Previews</a> •
    <a href="#architecture">Architecture</a> •
    <a href="CHANGELOG.md">Changelog</a> •
    <a href="CONTRIBUTING.md">Contributing</a>
  </p>
</div>

---

## UI Previews

> **Note:** These vector UI preview cards accurately illustrate the screens, layouts, and palettes in `v1.8.0`.

### Focus Timer, Cat Garden & Fish Shop
![FocusCat Core Experience UI Preview](docs/previews/focuscat-focus-garden.png)

### Life Hub: Notes & Reminders, Daily Deen & Finance / Split
![FocusCat Life Hub UI Preview](docs/previews/focuscat-life-hub.png)

### 4 Cozy Themes × Day & Night Mode
![FocusCat Theme Gallery](docs/previews/focuscat-themes.png)

---

## 100% Offline & Private Guarantee

**Yes — every single piece of your data stays strictly on your phone.**

| Question | Answer |
| --- | --- |
| Does FocusCat require an account or login? | **No** — optional display name only, stored locally |
| Are there any backend servers or cloud databases? | **No** — zero user data sent, zero telemetry, zero ads. Optional update checks only perform a read-only GET to public GitHub Releases. |
| Where is my data stored? | Local Android `AsyncStorage` (`@focuscat/state/v1` and `@focuscat/life/v1`) |
| Does it work in airplane mode? | **Yes** — 100% of features work completely offline |

---

## Complete Feature Guide

| Module | What you can do |
| --- | --- |
| **Focus Timer** | Personalized greeting & display picture, `45m / 25m / 15m / 5m` presets, custom `1–120m` stepper, Sanctuary Focus Mode with animated walking cat, completion chime, **Keep Screen Awake**, deletable session history logs (`Delete` / `Clear All`), and fair elapsed-minute fish rewards (`<1m = 0 fish`). |
| **Cat Collection** | Adopt and customize 6 SVG cats (`Mochi`, `Yuzu`, `Miso`, `Taro`, `Matcha`, `Pudding`) with custom renaming, collar swatches, and wearable accessories. |
| **Cat Garden** | Compact interactive meadow (`272dp`) with gentle petting, tight food pantry strip, sleek `126dp` visitor cards with color-coded health/energy bars, and a collapsible **Toys & Decor** drawer. |
| **Fish Shop** | 33 long-term items across Accessories (12), Toys (8), Garden Decor (10), and repeatable Food (3: Milk, Salmon, Meat). |
| **Notes & Plan** | Google Keep–style pastel notes (2-col grid/list, inline checklists, pin, search, labels), prioritized To-Do list with one-tap **Focus** handoff, and recurring birthday/anniversary/event countdowns. |
| **Habit Tracker** | Dedicated offline habit tracker with `Daily \| Weekly` views, custom frequencies (`Daily`, `Weekdays`, `Weekends`, `Custom`), per-habit streaks & best streaks, starter quick-add chips, and **next-day settled fish rewards** (strictly **`3–10 fish/day`** even with many habits — prevents same-day toggle farming; plus `7d +10 / 30d +25 / 100d +50` milestones). |
| **Daily Deen** | Collapsible daily Quran verse / Hadith (20 Quran verses + 15 authentic Hadiths, shuffle, bookmark & share), **Salah** tracker with **`Daily \| Weekly \| Monthly`** switcher, zero-scroll 5-prayer card (`On-time \| Late \| Qada \| Sunnah` + automatic **Friday `Jumu'ah`** label + idempotent **`+2 fish/prayer` & `+5` All-5 bonus**), and simplified one-tap **Fasting** tracker with color-coded monthly calendars. |
| **Finance & Split** | Calm, theme-harmonious **4-tab** personal finance manager (`Entries`, `Savings`, `Debts`, `Plan` → `Stats \| Budget \| Bills`). Main **`NET BALANCE`** subtracts savings deposits directly (`Income − Expense − Saved this month`) while keeping **Expenses & Budgets** completely untouched! Includes collapsible search, **auto-synced IOUs (`Owed to Me` / `I Owe`)** with confirmation before marking paid, **auto-logged Recurring Bills** (including **Loan / EMI**), shareable reports, and multi-trip **Split with Friends**. |

---

## Download & Install (Android)

1. Visit **[GitHub Releases](https://github.com/AbdulBhashith/FocusCat/releases/latest)**.
2. Download `FocusCat-vX.Y.Z.apk` (`arm64-v8a`).
3. Open the APK on your Android phone and approve installation when prompted.
4. Upgrades install cleanly over older versions signed with the same key while keeping all saved data.
5. Starting from **`v1.15.0`**, FocusCat can also notify you when a new release is out and let you open the APK download right from **Settings → General → Check for Updates** (silently skipped when offline).

### Downloads & Page Visits

- **Live APK download counters** are displayed in the badges above (powered directly by GitHub Releases via Shields.io).
- **Repo page visits & clones** (rolling 14-day window, owner access required) are available on **[Insights → Traffic](https://github.com/AbdulBhashith/FocusCat/graphs/traffic)** or via the GitHub CLI:
  ```bash
  gh api repos/AbdulBhashith/FocusCat/traffic/views
  gh api repos/AbdulBhashith/FocusCat/traffic/clones
  ```
- **Snapshot (`2027-01-01`):** `10` total APK downloads across releases • `3` page views (`3` unique visitors, last 14 days) • `20` clones (`15` unique, incl. CI runners).

---

## Architecture

```mermaid
flowchart TD
  UI["Expo Router Screens (app/)"] --> CTX1["FocusCatContext (@focuscat/state/v1)"]
  UI --> CTX2["LifeContext (@focuscat/life/v1)"]
  CTX1 --> D1["src/domain/ (timer, economy, catalog, storage)"]
  CTX2 --> D2["src/domain/ (notes, deen, finance, split)"]
  CTX1 --> AS["AsyncStorage (100% On-Device)"]
  CTX2 --> AS
  UI --> THEME["4 Cozy Themes x Day & Night (src/theme/)"]
```

```text
├── app/                     # Expo Router screens
│   ├── (tabs)/              # Bottom tab navigator (Focus, Garden, Cats, Shop, Life)
│   ├── notes.tsx            # Keep-style Notes, To-Do & Reminders
│   ├── habits.tsx           # Habit Tracker with streaks & fish rewards
│   ├── deen.tsx             # Salah (Daily/Weekly/Monthly), Fasting & Daily Reflection
│   ├── split.tsx            # Personal Finance, IOUs & Trip Splitting
│   └── success.tsx          # Session completion celebration modal
├── src/
│   ├── components/          # Reusable design system, WelcomeModal, SettingsModal, SVGs
│   ├── domain/              # Pure TypeScript domain logic (tested with node:test)
│   ├── store/               # AsyncStorage-backed React contexts
│   ├── theme/               # Tokens & 5 Day/Night theme palettes (incl. Glass)
│   └── utils/               # Audio chime & haptics helpers
├── tests/                   # Unit test suites (domain, life, finance, deen, split)
├── docs/previews/           # Vector UI preview cards for README
└── .github/workflows/       # Automated CI/CD pipelines
```

---

## CI/CD Pipelines

| Workflow | Trigger | Steps |
| --- | --- | --- |
| **Quality Gate (Types, Tests & Bundle)** | Push / PR to `main` | `npm ci` → Version alignment check → `npm run typecheck` → `npm test` (Step Summary) → Android bundle export (size reported) |
| **Android Release Pipeline** | Push to `main` (non-docs) / manual | Version alignment, types & tests → Expo prebuild → Gradle `assembleRelease` (`arm64-v8a`) → SHA-256 Step Summary → Publish GitHub Release |

Optional repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) enable custom release signing; without them, the pipeline defaults to debug signing for direct sideloading.

---

## Local Development

```bash
npm install
npx expo start --android   # Launch in Expo Go or emulator
npx tsc --noEmit           # Strict TypeScript check
npm test                   # Run all unit test suites (node:test)
```

---

## FAQ

**Q: How do I move my data from an old phone to a new phone?**
Open **Settings → General → Transfer / Backup Data**. On your old phone, tap **Export / Share Backup** (send it to yourself via WhatsApp, Notes, Quick Share, or Drive). On your new phone, paste that text into the **New Phone (Restore)** tab to preview and restore everything offline.

**Q: Can I change my display name or display picture later?**
Yes — tap your avatar on the **Life** tab, or open **Settings (gear icon)** on the **Focus** tab to choose from 11 built-in offline display pictures (initials, all 6 FocusCat cats, and 4 cozy emblems). Custom gallery photos can be added in a future release.

**Q: Do IOUs and Recurring Bills automatically update my Finance balance?**
Yes — lending/borrowing and repayments automatically sync matching Expense/Income transactions (toggleable per IOU), and due recurring bills auto-log idempotently for the current month.

**Q: How do I delete a mistaken focus session?**
Open **Session History** (via Focus **View All** or **Settings**) and tap the trash icon on any row (or **Clear All**). Your earned fish and cats stay safe.

**Q: What does the `Sunnah` button in Salah mean?**
It lets you optionally track Sunnah prayers offered before or after each obligatory (Fard) Salah.

**Q: Why does Dhuhr change to Jumu'ah on Fridays?**
To accurately reflect the Friday congregational prayer while preserving your daily prayer count and streaks.

**Q: How do I back up or share reports?**
Finance & Trip Split screens include one-tap **Share** buttons for plain-text summaries (WhatsApp/Notes ready).

---

## Release History

| Version | Highlights |
| --- | --- |
| **`v1.15.0`** | Redesigned **`Glass`** theme (layered frosted glassmorphism, calm aurora mesh, micro-frost grain, inner top specular rims, Android alpha shadow fix), **in-app GitHub Releases update checker** (silent when offline + manual **Settings → Check for Updates**) |
| **`v1.14.0`** | **Offline phone-to-phone Backup & Restore** (`Share.share` export + validated paste-to-restore) and earlier translucent glass prototype |
| **`v1.13.0`** | Earlier frosted glass theme, spacious **3-tab Settings** (`General \| Themes \| Life Tab`), **~75% fewer timer re-renders**, and **~465 KB unused starter assets removed** |
| **`v1.12.0`** | **Savings directly deduct from the main `NET BALANCE` headline** (keeping Expenses untouched), **Life Tab & per-module On/Off toggles** in Settings (pure Focus & Cats mode!) |
| **`v1.11.0`** | **Savings linked to Net Balance** (`Available = Net − Saved`, separate from expenses), **next-day capped Habit fish rewards (`3–10/day`)**, cleaner **4-tab Finance UX**, stricter CI quality gates & Step Summaries |
| **`v1.10.0`** | Dedicated **Savings Goals** (never clashes with expenses), **`Loan / EMI`** category for Recurring Bills & Entries, **"Are you sure?"** confirmation on `Mark Paid`, live GitHub download badges & traffic tracking guide |
| **`v1.9.0`** | Compact Cat Garden layout, dedicated **Habit Tracker** with streaks & starter chips, idempotent **fish rewards** for Daily Salah (`+2` each, `+5` for 5/5) & Habits (`+3` each + streak milestones) |
| **`v1.8.0`** | Smart non-duplicate Finance balance, searchable vertical Trip Picker modal, focus session deletion (`Delete` / `Clear All`), auto-synced IOUs & recurring bills, 11 offline Display Pictures/Avatars, updated README |
| **`v1.7.0`** | Welcome username flow, 100% offline privacy badges, clearer `Sunnah` labels, Friday **`Jumu'ah`**, simplified one-tap Fasting, theme-harmonious uncluttered Finance UI, README UI previews |
| **`v1.6.0`** | On-demand `Daily \| Weekly \| Monthly` Deen switchers, zero-scroll 5-row Salah card, Personal IOUs (`Owed to Me` / `I Owe`), repo & CI/CD polish |
| **`v1.5.0`** | Monthly Salah & Fasting calendars, focus-only `45m / 25m / 15m / 5m` presets, Personal Finance Manager |
| **`v1.4.0`** | Life Hub (`Notes/To-Do/Reminders`, `Daily Deen`, `Split with Friends`), GitHub Actions CI & auto-release |
| **`v1.0–1.3`** | FocusCat MVP, Day/Night themes, completion chime, long-term economy, cat vitality, garden feeding & exact elapsed-minute rewards |

---

## License

Released under the [MIT License](LICENSE).
