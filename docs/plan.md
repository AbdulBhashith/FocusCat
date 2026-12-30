# FocusCat Implementation Plan

> Cozy, gamified Pomodoro Android app built with Expo, React Native, TypeScript, Expo Router, Reanimated, SVG, Lottie, AsyncStorage, and Expo Haptics. Free tools only — no Mobbin or Rive.

## Visual & Design System ("Warm Oat & Pastel Tactile")

- **Palette:** Warm cream canvas `#FFF8F0`, toasted cream `#FBF1E4`, white card surface `#FFFFFF`, soft warm border `#EFE3D3`, tactile bottom lip `#E6D5BF`. Espresso cocoa ink `#3A2B24`, muted `#7A6558`, hint `#A89486`.
- **Accents:** Peach `#FF8A5B` (pressed `#E06B3E`), Sage `#8CCB9B` (deep `#4E8F60`), Sky `#7EB8E8` (deep `#4A80B0`), Honey `#FFD166` (deep `#C9921B`), Lavender `#B8A4E3` (deep `#7460A8`), Blush `#F7A1B0` (deep `#C6687A`).
- **Typography:** Nunito (600–900) for friendly rounded headers, tabular countdown digits, and buttons.
- **Tactile Components:** `SoftCard`, `TactileButton`, `FishPill`, `StreakPill`, `CategoryChip`, `CatAvatar`, `ScreenHeader`, `TabBar`.

## Architecture

- `app/_layout.tsx` — Root layout loading Nunito fonts, SafeAreaProvider, GestureHandlerRootView, FocusCatProvider, Stack with `(tabs)` and modal `success`.
- `app/(tabs)/_layout.tsx` — Custom warm rounded bottom tab bar: Focus, Garden, Cats, Shop.
- `app/(tabs)/index.tsx` — Focus Timer with animated walking cat on scrolling meadow, circular SVG progress ring, task name input, duration presets (`1m`, `5m`, `15m`, `25m`, `45m`), pause/resume/reset, today's focus summary.
- `app/(tabs)/garden.tsx` — Interactive pastel Cat Garden with wandering cats, placed shop decorations, animated pond & clouds, tap-to-pet haptic bounce, cat-to-cat heart interactions, and garden status drawer.
- `app/(tabs)/cats.tsx` — Cat Collection roster (6 unique illustrated cats), unlock modal/flow, active cat picker, and live accessory/collar customization.
- `app/(tabs)/shop.tsx` — Fish Shop with category filter pills (All, Accessories, Toys, Garden), fish balance header, live SVG previews, buy/equip/place interactions.
- `app/success.tsx` — Celebratory completion modal with Lottie confetti + sparkles, happy bouncing cat, floating fish rewards, session stats, bonus streak calculation, and Send to Garden CTA.
- `src/domain/` — Pure TypeScript data catalog (`catalog.ts`), types (`types.ts`), and tested economy/timer/state reducers (`economy.ts`, `timer.ts`, `storage.ts`).
- `src/store/FocusCatContext.tsx` — React context wrapping reducers, AsyncStorage hydration/persistence, active timer tick (`endTimeMs`-anchored), and haptic helper calls.
- `src/components/cat/` — Parametric handcrafted SVG cat art (`CatIllustration.tsx`) with 6 breeds, expressions, walking/idle/happy Reanimated motions, and equipped accessories (`AccessoryLayer.tsx`).
- `src/components/garden/` — Layered pastel SVG garden background, pond ripples, clouds, wooden fence, decorations (`GardenDecor.tsx`), and wandering cat actors (`GardenCat.tsx`).
- `src/components/timer/` — Circular SVG progress ring, scrolling meadow track, preset picker.
- `src/components/ui/` — Reusable design system components + custom Fish & Paw SVG icons.
- `assets/lottie/` — Local Lottie JSON animations (`confetti.json`, `sparkles.json`).

## Verification Strategy

1. Unit tests (`node --test`) for pure domain logic: timer calculations, fish reward math, streak rollover, cat unlocking, shop purchasing/equipping/placing, storage serialization & corruption recovery.
2. TypeScript check (`npx.cmd tsc --noEmit`).
3. Expo doctor / config verification.
4. Android Emulator boot (`android-34` x86_64 AVD), build/launch app, inspect live screens via `adb` screenshots (`screencap`), verify every tab, timer completion → Success screen → Send to Garden → Collection customization → Fish Shop purchase.
