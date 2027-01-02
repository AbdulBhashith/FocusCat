# Changelog

All notable changes to **FocusCat** are documented in this file.

## [1.15.0] - 2027-01-02
### Added
- **In-App Update Checker (`updater.ts` / `UpdateModal.tsx`):** Checks public GitHub Releases for newer versions — silently once per launch (never interrupts or shows errors when offline) and manually via **Settings → General → Check for Updates**. Shows release notes, APK size, and a one-tap **Download APK** button while keeping zero user data transmitted.

### Changed & Fixed
- **Redesigned `Glass` Theme (Day & Night):** Replaced the branded glass prototypes with a clean, authentic frosted glassmorphism theme named strictly **`Glass`**. Features a calm layered aurora mesh backdrop with soft diagonal light beam & subtle micro-frost grain (`GlassBackdrop.tsx`), translucent frosted surfaces with directional bevel borders & 1px inner top specular catchlight (`SoftCard.tsx`, `TabBar.tsx`), a frosted Settings sheet, and fixed Android's muddy elevation bleed behind translucent `rgba` cards.

## [1.14.0] - 2027-01-02
### Added
- **Offline Phone-to-Phone Backup & Restore (`BackupModal.tsx` / `backup.ts`):** Transfer 100% of your data (focus sessions, fish, cats, garden, profile, themes, notes, to-dos, reminders, habits, Salah & fasting logs, Finance, Savings, IOUs, bills & trip splits) from an old phone to a new phone using native `Share.share` export + validated paste-to-restore preview — completely offline, zero accounts or servers.

### Changed
- **True Instagram Glass Effect Theme (`glass`):** Upgraded the glass theme to match Instagram's frosted glass aesthetic — added `GlassBackdrop.tsx` (diffused `#F58529 → #DD2A7B → #8134AF → #515BD4` radial gradient glow behind every screen), translucent frosted cards with diagonal specular sheen & refractive bevel borders (`SoftCard.tsx`), floating translucent bottom dock (`TabBar.tsx`), and an Instagram gradient theme swatch in Settings (both Day & OLED Night modes!).

## [1.13.0] - 2027-01-02
### Added
- **Apple-Inspired `Liquid Glass` Theme (Day & Night):** Luminous frosted light clarity (`#EBF1F8` mist, translucent white cards, crisp specular top rim, sapphire-ice accent) and smoked ice-obsidian Night mode — zero new native packages and zero APK size increase.

### Changed & Optimized
- **De-congested 3-Tab Settings:** Split `SettingsModal` into 3 clean, spacious tabs (**`General`** | **`Themes`** | **`Life Tab`**) so profile/sound/privacy, themes/Day-Night, and module toggles all breathe comfortably.
- **Timer Render Optimization:** Throttled React `setNowMs` updates in `FocusCatContext` to fire only when the displayed whole second changes (cuts active session context re-renders by ~75% while preserving exact 250ms completion detection).
- **Removed ~465 KB Unused Starter Assets:** Deleted unreferenced Expo template images (`logo-glow.png`, `tutorial-web.png`, `react-logo*.png`, `expo-badge*.png`, `expo-logo.png`, `tabIcons/`, unused android icon variants).

## [1.12.0] - 2027-01-02
### Added
- **Life Tab & Per-Module On/Off Toggles:** Added a **`LIFE TAB & MODULES`** section inside **Settings** with a master **`Show Life Tab`** toggle (hides the `Life` tab for a minimal 4-tab Focus & Cats experience) plus individual switches for **Keep Notes**, **To-Do List**, **Reminders**, **Habit Tracker**, **Daily Deen**, and **Finance & Split**. Zero data is deleted when toggled off.

### Fixed
- **Main `NET BALANCE` Reflects Savings Deposits:** The primary Finance Hero headline (`NET BALANCE • <MON>`) now directly computes **`Income − Expense − Net Savings moved this month`**, so adding a savings deposit immediately lowers Net Balance (and withdrawing raises it), while **`Expense`** and **`Monthly Budget`** remain untouched.

## [1.11.0] - 2027-01-01
### Changed & Fixed
- **Savings Linked to Net Balance:** Finance Hero Card now shows **`Available (after Savings) = Net Balance − Total Saved`** when savings exist (without ever counting savings as a monthly expense or budget spend). Savings Hero Card displays **`Total Saved`**, **`Net Balance`**, and **`Available to Save`**.
- **Next-Day Capped Habit Fish Rewards (`3–10 fish/day`):** Removed instant same-day fish awarding so reverting/toggling habits today can never exploit or desync fish. Completed habits settle automatically the **next day**, strictly **min `3` to max `10` fish per day** even with many habits (plus one-time streak milestones).
- **De-cluttered 4-Tab Finance Layout:** Consolidated 6 squeezed icon tabs into 4 spacious, thumb-friendly tabs (`Entries`, `Savings`, `Debts`, `Plan` → `Stats | Budget | Bills`) and made search collapsible in `Entries` to eliminate vertical clutter.
- **CI/CD Quality Gate Basics:** Added `typecheck`, `test:coverage`, and `check` npm scripts, automated version alignment checks across `app.json` / `package.json` / `package-lock.json`, and Markdown **GitHub Step Summaries** (test output, bundle size, APK artifact & SHA-256).

## [1.10.0] - 2027-01-01
### Added
- **Dedicated Savings Section (Separate from Expenses):** New **`Savings`** tab inside Finance with **Savings Goals**, progress bars, starter templates (`Emergency Fund`, `New Phone`, `Travel`, `Gold`), deposit/withdraw history, and monthly deposit totals — strictly isolated from monthly Expense & Budget totals.
- **`Loan / EMI` Category:** Added `loan` (`Loan / EMI`) expense category for Recurring Bills, Transactions, Budgets, and Stats.
- **GitHub Download Badges & Traffic Guide:** Added live Shields.io badges for Total APK Downloads, Latest APK Downloads, and Stars plus a Traffic dashboard / `gh api` guide in `README.md`.

### Changed
- **Confirmation on `Mark Paid`:** Tapping `Mark Paid` on an IOU now prompts an *"Are you sure?"* alert showing the person, remaining amount, and sync note before settling.

## [1.9.0] - 2027-01-01
### Added
- **Dedicated Habit Tracker (`app/habits.tsx`):** Full offline habit tracker linked from **Life Hub** with `Daily | Weekly` views, custom frequencies (`Daily`, `Weekdays`, `Weekends`, `Custom`), categories, live & best streaks, 7-day completion grid, and starter quick-add chips.
- **Idempotent Fish Rewards for Salah & Habits:**
  - **Daily Salah:** `+2 fish` the first time each prayer is marked `On-time` / `Late`, plus a `+5 fish` bonus for completing all 5 (`15 fish/day` max; zero double-claiming on toggle off/on).
  - **Habit Tracker:** `+3 fish` per habit completed each day, plus streak milestone bonuses (`7d: +10`, `30d: +25`, `100d: +50`).

### Changed
- **Compact Cat Garden:** Tightened meadow height (`440 → 272`), pantry chips, visitor cards (`146 → 126dp`), and made **Garden Toys & Decor** collapsible so the entire sanctuary fits comfortably together.

## [1.8.0] - 2027-01-01
### Added
- **Display Picture / Avatar Picker (100% Offline):** Choose from 11 built-in avatars (Initials, all 6 FocusCat SVG cats: `Mochi`, `Yuzu`, `Miso`, `Taro`, `Matcha`, `Pudding`, plus 4 cozy emblems: Moon, Leaf, Sun, Heart) inside Welcome, Profile, and Settings — displayed on Focus & Life Hub.
- **Session Log Deletion:** Added per-row trash icon delete and `Clear All` confirmation inside `SessionLogModal`, keeping wallet fish and cats safe while updating session/minute totals.
- **Auto-Sync for IOUs & Recurring Bills:** Lending (`owed_to_me`), borrowing (`i_owe`), repayments, and settlements now auto-create matching Finance transactions (toggleable per IOU) and clean up on delete; due recurring bills auto-log idempotently on load and when added.
- **Searchable Trip Picker Modal:** Replaced hard-to-swipe horizontal trip pills in **Split with Friends** with a clean dropdown opening a vertical trip list with search, member counts, totals, net balance, and `+ New Trip`.

### Fixed & Changed
- **Eliminated Duplicate Balance Display:** Finance Hero Card now shows a single **`Balance • <Month>`** when monthly and all-time balances match, showing **`All-time balance`** only when past/other months exist.
- Updated `README.md` with full `v1.8.0` features, avatar FAQ, Finance sync details, and session deletion guide.

## [1.7.0] - 2027-01-01
### Added
- **Optional Display Name & Welcome Flow:** Cozy first-launch `WelcomeModal` ("What should Mochi call you?") with Skip option, personalized greetings on Focus & Life Hub, editable name in Settings & Profile modal (no account or login required).
- **100% Offline & On-Device Privacy Badges:** Added clear privacy confirmation in Welcome, Profile, Settings, and Life Hub footer.
- **README UI Previews & Details:** Added 3 crisp theme-accurate UI preview cards (`docs/previews/`), Mermaid architecture diagram, Offline Privacy table, FAQ, and release history table.

### Changed & Fixed
- **Friday `Jumu'ah`:** Automatically displays `Jumu'ah • جمعة` instead of `Dhuhr` on Fridays across the Salah tracker (and `J` in Weekly view) while keeping streaks consistent.
- **Clear `Sunnah` Label:** Replaced cryptic `★S` button with readable **`Sunnah`** pill and helper legend explaining optional Sunnah prayers.
- **Simplified One-Tap Fasting:** Big `Mark Fasted` toggle with smart Mon/Thu default and collapsible `Customize type or add note` section.
- **Theme-Harmonious, Uncluttered Finance UI:** Replaced forced green hero card with theme-matched surfaces (`creamCard` / active theme accents) and replaced cramped scrolling tabs with a crisp 5-item equal icon tab bar (`Entries`, `Debts`, `Stats`, `Budget`, `Bills`).
- **Life Hub Top-Right Action:** Replaced the decorative sparkle box with a tappable Profile Avatar button to edit your name and check offline privacy info.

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
