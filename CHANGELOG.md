# Changelog

All notable changes to **FocusCat** are documented in this file.

## [1.6.0] - 2027-01-01
### Added
- **On-demand `Daily | Weekly | Monthly` switcher** in both the **Salah** and **Fasting** trackers so only the view you need is shown at a time.
- **Personal IOUs (`Owes Me` / `I Owe`)** inside **Finance & Split**, with partial repayments, one-tap settle, reopen, person-level grouping, and net debt summary.
- **Repository & CI/CD standards:** `LICENSE`, `CHANGELOG.md`, `CONTRIBUTING.md`, PR & Issue templates, upgraded `README.md`, and renamed workflows (`Quality Gate (Types, Tests & Bundle)` and `Android Release Pipeline`).

### Changed
- Redesigned **Salah Daily** logging into a single compact, zero-scroll card showing all 5 prayers (`On-time`, `Late`, `Qada`, and `Sunnah`) on one screen.
- Made the Daily Quran Verse / Hadith banner collapsible on the Salah and Fasting tabs to keep focus on logging.

## [1.5.0] - 2027-01-01
### Added
- Color-coded **Monthly Salah Tracker** (`On-time`, `Late`, `Qada`, `Partial`, 5-dot prayer indicator per day) and **Monthly Fasting Calendar**.
- **Personal Finance Manager** inside **Finance & Split**: monthly cashflow, savings rate, Cash/UPI/Card accounts, transaction CRUD, category spend bars, overall & category budgets, recurring bills, and shareable monthly reports.

### Changed
- Simplified the Focus home timer to focus-only presets ordered **`45m`**, **`25m`**, **`15m`**, **`5m`** (removed the Focus/Break toggle, `"1m = 1 fish"` text, and `1m` chip).

## [1.4.0] - 2027-01-01
### Added
- **Life Hub** tab linking three new offline-first modules stored under `@focuscat/life/v1`:
  - **Notes, To-Do & Reminders:** Google Keep–style pastel notes with checklists, pins, search & labels; prioritized To-Do tasks with Focus handoff; birthday, anniversary & event countdowns.
  - **Daily Deen Tracker:** 20 Quran verses + 15 authentic Hadiths (deterministic daily pick, shuffle, bookmark & share), 5 daily Salah tracker, and Fasting tracker.
  - **Split with Friends:** Multi-trip expense splitter with equal/exact splits, minimum-transfer debt simplification, Settle Up, and shareable summaries.
- Automated GitHub Actions CI checks and automatic Android APK release builds on push to `main`.

### Fixed
- Separated `5m` Focus preset from Break mode so 5 minutes of focus always awards **5 fish**.

## [1.3.0] - 2026-12-31
### Fixed & Changed
- Enforced exact elapsed-minute fish rewards (`15m → 10m = 10 fish`, `23m → 10m = 10 fish`, `<1m = 0 fish`).
- Added custom 1-minute timer stepper (`1–120m`) with live fish preview.
- Slowed garden cat wandering and expanded petting hit targets.
- Moved cat health/energy meters and feeding controls exclusively into **Cat Garden**.

## [1.2.0] - 2026-12-30
### Added & Changed
- Theme-consistent breaks, persisted **Keep Screen Awake** toggle, full-energy feeding guard, expanded meadow garden with direct pantry feeding, and 33 shop items.

## [1.1.0] - 2026-12-30
### Added & Changed
- Task composer with suggestion chips, distraction-free Sanctuary Focus Mode, custom cat renaming, food pantry & cat vitality (`thriving`/`hungry`/`tired`/`weak`), and long-term economy balance.

## [1.0.1] - 2026-12-30
### Added & Fixed
- Completion chime (`expo-audio`), session history log modal, consolidated Settings sheet, and fixed 1-minute fish reward.

## [1.0.0] - 2026-12-30
### Added
- Initial Android MVP with Focus Timer, Cat Collection, Cat Garden, Fish Shop, Success Screen, Day/Night mode, 4 cozy themes, and paw-clock app icon.
