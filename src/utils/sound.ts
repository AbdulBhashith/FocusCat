import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

const COMPLETE_CHIME = require('../../assets/sounds/complete.wav');

let player: AudioPlayer | null = null;
let audioModeReady = false;

async function ensurePlayer(): Promise<AudioPlayer | null> {
  if (Platform.OS === 'web') return null;
  try {
    if (!audioModeReady) {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });
      audioModeReady = true;
    }
    if (!player) {
      player = createAudioPlayer(COMPLETE_CHIME);
    }
    return player;
  } catch {
    return null;
  }
}

export async function playCompletionChime(): Promise<void> {
  try {
    const p = await ensurePlayer();
    if (!p) return;
    await p.seekTo(0);
    p.play();
  } catch {
    // Never interrupt session completion if device audio is unavailable
  }
}
