// The music player with a fake expo-audio: which level it heads for, and that it never restarts between screens.
import { finishFeedback, setSoundsOn } from './feedback';
import { ACTIVITY_MUSIC_VOLUME, holdActivityMusic, holdMenuMusic, MUSIC_VOLUME, setMusicOn } from './music';

type FakePlayer = { volume: number; loop: boolean; playing: boolean; plays: number; play: () => void; pause: () => void; seekTo: () => Promise<void> };
// `mock` prefix: jest.mock factories are moved above the imports and may only use names starting with it.
const mockPlayers: FakePlayer[] = [];

jest.mock('expo-audio', () => ({
  setAudioModeAsync: () => Promise.resolve(),
  createAudioPlayer: () => {
    const p: FakePlayer = {
      volume: 1,
      loop: false,
      playing: false,
      plays: 0,
      play() {
        if (!this.playing) this.plays++;
        this.playing = true;
      },
      pause() {
        this.playing = false;
      },
      seekTo: () => Promise.resolve(),
    };
    mockPlayers.push(p);
    return p;
  },
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: () => Promise.resolve(),
  impactAsync: () => Promise.resolve(),
  NotificationFeedbackType: { Success: 'success' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));


jest.useFakeTimers();

/** The music's player (the first made; the taps and ta-da get their own). */
const music = () => mockPlayers[0]!;
const settle = () => jest.advanceTimersByTime(3000);

describe('music levels', () => {
  it('plays full on menus, quieter in an activity, and never restarts between them', () => {
    setMusicOn(true);
    const releaseHome = holdMenuMusic();
    settle();
    expect(music().volume).toBeCloseTo(MUSIC_VOLUME);

    // Open an activity: Home lets go, the activity holds on.
    const releaseActivity = holdActivityMusic();
    releaseHome();
    settle();
    expect(music().volume).toBeCloseTo(ACTIVITY_MUSIC_VOLUME);
    expect(music().playing).toBe(true);

    // Back to Home.
    const releaseHomeAgain = holdMenuMusic();
    releaseActivity();
    settle();
    expect(music().volume).toBeCloseTo(MUSIC_VOLUME);
    expect(music().plays).toBe(1);

    // Music off: silence everywhere, activity included.
    setMusicOn(false);
    settle();
    expect(music().playing).toBe(false);
    setMusicOn(true);
    releaseHomeAgain();
    settle();
  });

  it('dips under the ta-da and comes back', () => {
    setSoundsOn(true);
    setMusicOn(true);
    const release = holdActivityMusic();
    settle();
    expect(music().volume).toBeCloseTo(ACTIVITY_MUSIC_VOLUME);
    finishFeedback();
    jest.advanceTimersByTime(400);
    expect(music().volume).toBeLessThan(ACTIVITY_MUSIC_VOLUME * 0.5);
    settle();
    expect(music().volume).toBeCloseTo(ACTIVITY_MUSIC_VOLUME);
    release();
    settle();
  });
});
