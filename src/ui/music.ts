import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState } from 'react-native';

import { setAppAudioMode } from './feedback';

/**
 * Menu music (owner 2026-12-04/05): the App Store trailer's bouncy marimba tune as a seamless 28 s loop
 * (tools/sound/home_music.py), soft, under the button taps.
 *
 * - It plays on Home and every picture picker (each screen holds it with holdMenuMusic, via useMenuMusic). Moving
 *   between menus keeps it going without a dip. It fades out when an activity opens and picks up where it left off on
 *   the way back. Activities have no music.
 * - The speaker button on Home turns it off and on (setMusicOn). The choice is saved (preferencesRepository). Until
 *   the saved choice is loaded, nothing plays, so a child who turned it off never hears a burst of it at launch.
 * - It stops when the app goes to the background.
 * - Same audio rules as the taps (setAppAudioMode): quiet when the device is silenced, never in the background.
 * - A failure never breaks a screen: there is just no music, and the button still works.
 */
const SOURCE: number = require('../../assets/sounds/home-music.m4a');
export const MUSIC_VOLUME = 0.35;
const FADE_IN_MS = 1200;
const FADE_OUT_MS = 400;
const STEP_MS = 50;
/** A menu letting go waits this long, so the next menu can take hold without the music dipping. */
const HANDOVER_MS = 300;

let player: AudioPlayer | null = null;
let broken = false;
let fade: ReturnType<typeof setInterval> | null = null;
/** The volume the music is heading for: MUSIC_VOLUME or 0. */
let target = 0;

/** The saved choice; null until it is loaded. */
let on: boolean | null = null;
/** Menu screens on show right now. */
let holders = 0;
let active = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
const listeners = new Set<() => void>();

AppState.addEventListener('change', (state) => {
  active = state === 'active';
  update();
});

function ready(): AudioPlayer | null {
  if (player || broken) return player;
  try {
    setAppAudioMode();
    const p = createAudioPlayer(SOURCE);
    p.loop = true;
    p.volume = 0;
    player = p;
  } catch (e: unknown) {
    broken = true;
    console.warn('Menu music is unavailable', e);
  }
  return player;
}

function stopFade(): void {
  if (fade) clearInterval(fade);
  fade = null;
}

/** Glides the volume to `to`; playing first if it is going up, pausing at the end if it reaches 0. */
function fadeTo(to: number, ms: number): void {
  const p = player;
  if (!p) return;
  stopFade();
  target = to;
  if (to > 0) p.play();
  const from = p.volume;
  const steps = Math.max(1, Math.round(ms / STEP_MS));
  let i = 0;
  fade = setInterval(() => {
    i++;
    p.volume = from + ((to - from) * i) / steps;
    if (i < steps) return;
    stopFade();
    if (to === 0) p.pause();
  }, STEP_MS);
}

function update(): void {
  const play = on === true && holders > 0 && active;
  if (play) {
    if (ready() && target !== MUSIC_VOLUME) fadeTo(MUSIC_VOLUME, FADE_IN_MS);
  } else if (player && target !== 0) {
    // In the background, stop at once; otherwise a short fade.
    if (active) fadeTo(0, FADE_OUT_MS);
    else {
      stopFade();
      target = 0;
      player.volume = 0;
      player.pause();
    }
  }
}

/** A menu screen came on show. Returns the release for when it goes. */
export function holdMenuMusic(): () => void {
  holders++;
  update();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    setTimeout(() => {
      holders--;
      update();
    }, HANDOVER_MS);
  };
}

/** Turns the music on or off (the saved choice, or the speaker button). */
export function setMusicOn(next: boolean): void {
  if (on === next) return;
  on = next;
  listeners.forEach((l) => l());
  update();
}

/** Whether the music is on; null until the saved choice is loaded. */
export function isMusicOn(): boolean | null {
  return on;
}

/** For useSyncExternalStore. */
export function subscribeMusic(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
