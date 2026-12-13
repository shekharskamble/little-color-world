import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

/**
 * The app's sounds and haptics (owner 2026-12-04, 2026-12-05).
 *
 * - Every button: a light haptic and a soft marimba "tok" (tapFeedback). Three pitches, C, E and G, played in turn, so
 *   a run of taps makes a little tune instead of one click repeated (tools/sound/tap.py).
 * - Finishing an activity, in every mode: a success haptic and a marimba "ta-da" in the same voice (finishFeedback,
 *   tools/sound/finish.py).
 * - Both are original, made in code, so there is no licence to clear.
 * - Sound mixes with whatever else is playing (a parent's podcast keeps going) and stays quiet when the device is
 *   silenced. It never plays in the background, and the app never records.
 * - iPads have no Taptic Engine, so on iPad only the sound is felt; the haptic is for phones (docs/PRODUCT.md "Later").
 * - Players are made on first use, not at launch, and a failure is never allowed to break the button or the activity.
 * - A grown-up can turn the sounds off in Settings (setSoundsOn, owner 2026-12-05). The haptics stay.
 */
const TAP_SOURCES: number[] = [
  require('../../assets/sounds/tap-1.wav'),
  require('../../assets/sounds/tap-2.wav'),
  require('../../assets/sounds/tap-3.wav'),
];
const FINISH_SOURCE: number = require('../../assets/sounds/finish.wav');
const TAP_VOLUME = 0.6;
const FINISH_VOLUME = 0.8;

type Players = { taps: AudioPlayer[]; finish: AudioPlayer };
let players: Players | null = null;
let next = 0;
let broken = false;
/** The Settings switch; on until the saved choice says otherwise. */
let soundsOn = true;

/** Turns the tap and ta-da sounds on or off (Settings). The haptics stay either way. */
export function setSoundsOn(next: boolean): void {
  soundsOn = next;
}

export function areSoundsOn(): boolean {
  return soundsOn;
}

function make(source: number, volume: number): AudioPlayer {
  const p = createAudioPlayer(source);
  p.volume = volume;
  return p;
}

let modeSet = false;

/**
 * The app's one audio setup, shared by the taps, the ta-da and the home music (src/ui/music.ts): quiet when the
 * device is silenced, mixing with other audio, never in the background, never recording.
 */
export function setAppAudioMode(): void {
  if (modeSet) return;
  modeSet = true;
  void setAudioModeAsync({
    playsInSilentMode: false,
    interruptionMode: 'mixWithOthers',
    shouldPlayInBackground: false,
    allowsRecording: false,
  }).catch(() => {});
}

function ready(): Players | null {
  if (players || broken) return players;
  try {
    setAppAudioMode();
    players = {
      taps: TAP_SOURCES.map((s) => make(s, TAP_VOLUME)),
      finish: make(FINISH_SOURCE, FINISH_VOLUME),
    };
  } catch (e: unknown) {
    // No audio (a test, or a device without it): everything still works, just silently.
    broken = true;
    console.warn('App sounds are unavailable', e);
  }
  return players;
}

/** A sound that already played sits at its end: go back to the start, then play. */
function replay(player: AudioPlayer): void {
  player
    .seekTo(0)
    .then(() => player.play())
    .catch(() => {});
}

/** Light haptic plus the next tok. Safe to call on every press. */
export function tapFeedback(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  if (!soundsOn) return;
  const all = ready();
  if (!all) return;
  const player = all.taps[next]!;
  next = (next + 1) % all.taps.length;
  replay(player);
}

/** Success haptic plus the ta-da. Call once, when an activity is finished. */
let finishListener: (() => void) | null = null;

/** Called whenever the ta-da plays (the music dips under it, src/ui/music.ts). */
export function onFinishSound(listener: () => void): void {
  finishListener = listener;
}

export function finishFeedback(): void {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (!soundsOn) return;
  const all = ready();
  if (all) {
    replay(all.finish);
    finishListener?.();
  }
}
