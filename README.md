# FocusCat

A cozy, gamified Pomodoro Android app built with Expo, React Native, TypeScript, Expo Router, Reanimated, SVG, Lottie, AsyncStorage, and Expo Haptics.

## Features

- **Focus Timer:** Customizable countdown (`25m`, `15m`, `45m`, `5m` break, `1m` quick sprint) anchored to wall-clock `endTimeMs`, editable task name, circular gradient SVG progress ring, and an animated walking cat on a scrolling pastel meadow.
- **Success Screen:** Full-screen celebration modal with Lottie confetti and sparkles, a happy bouncing cat, floating fish reward particles, streak & bonus breakdown, and one-tap **Send to Garden**.
- **Cat Collection:** 6 handcrafted illustrated SVG cats (`Mochi`, `Yuzu`, `Miso`, `Taro`, `Matcha`, `Pudding`) with unlock progression, live collar color swatches, and wearable accessories.
- **Cat Garden:** Interactive pastel meadow where unlocked cats wander, blink, share heart bubbles, and react with haptic purrs when tapped. Purchased toys and garden decorations appear live in the scene.
- **Fish Shop:** Spend earned fish on wearable accessories, garden toys, and cozy meadow decorations with category filters and instant preview art.
- **Local Persistence:** All progress, fish, streaks, unlocked cats, accessories, garden layouts, and recent sessions are saved locally via `AsyncStorage`.

## Run & Test

```bash
npm install
npm test          # Domain logic unit tests (timer, rewards, economy, storage)
npx tsc --noEmit  # TypeScript strict check
npx expo start --android
```

## Tech Stack (Free Tools Only)

- Expo SDK 58 + React Native 0.88 + TypeScript
- Expo Router
- React Native Reanimated 4
- React Native SVG + Lottie (`lottie-react-native`)
- AsyncStorage + Expo Haptics + Expo Linear Gradient
- Nunito (`@expo-google-fonts/nunito`) + `lucide-react-native`
