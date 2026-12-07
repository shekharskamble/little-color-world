type FakePlayer = { volume: number; loop: boolean; play: jest.Mock; pause: jest.Mock };

function load(create: jest.Mock) {
  const setAudioModeAsync = jest.fn(() => Promise.resolve());
  let onAppState: ((s: string) => void) | null = null;
  jest.doMock('expo-audio', () => ({ createAudioPlayer: create, setAudioModeAsync }));
  jest.doMock('expo-haptics', () => ({}));
  jest.doMock('react-native', () => ({
    AppState: {
      currentState: 'active',
      addEventListener: (_: string, fn: (s: string) => void) => {
        onAppState = fn;
        return { remove: jest.fn() };
      },
    },
  }));
  let mod!: typeof import('./music');
  jest.isolateModules(() => {
    // A fresh copy per test (the module keeps its player), loaded after the mocks above: needs require, not import.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./music') as typeof import('./music');
  });
  return { ...mod, setAudioModeAsync, appState: (s: string) => onAppState?.(s) };
}

function fakePlayer(): { create: jest.Mock; made: FakePlayer[] } {
  const made: FakePlayer[] = [];
  const create = jest.fn(() => {
    const p: FakePlayer = { volume: 1, loop: false, play: jest.fn(), pause: jest.fn() };
    made.push(p);
    return p;
  });
  return { create, made };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.resetModules();
  jest.restoreAllMocks();
});

describe('menu music', () => {
  it('waits for the saved choice, then loops softly while a menu shows, fading in and out', () => {
    const { create, made } = fakePlayer();
    const m = load(create);

    const release = m.holdMenuMusic();
    // The saved choice is not loaded yet: nothing plays.
    expect(create).not.toHaveBeenCalled();
    m.setMusicOn(true);
    const p = made[0]!;
    expect(p.loop).toBe(true);
    expect(p.play).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(600);
    expect(p.volume).toBeGreaterThan(0);
    expect(p.volume).toBeLessThan(m.MUSIC_VOLUME);
    jest.advanceTimersByTime(1000);
    expect(p.volume).toBeCloseTo(m.MUSIC_VOLUME);

    // Leaving for an activity: a short wait for another menu, then the fade out.
    release();
    jest.advanceTimersByTime(250);
    expect(p.volume).toBeCloseTo(m.MUSIC_VOLUME);
    jest.advanceTimersByTime(600);
    expect(p.volume).toBeCloseTo(0);
    expect(p.pause).toHaveBeenCalledTimes(1);

    // Back to a menu: the same player picks up again.
    m.holdMenuMusic();
    expect(create).toHaveBeenCalledTimes(1);
    expect(p.play).toHaveBeenCalledTimes(2);
    expect(m.setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ playsInSilentMode: false, shouldPlayInBackground: false }));
  });

  it('keeps playing, without a dip, from one menu to the next', () => {
    const { create, made } = fakePlayer();
    const m = load(create);
    m.setMusicOn(true);
    const home = m.holdMenuMusic();
    jest.advanceTimersByTime(2000);
    const p = made[0]!;
    // The next menu may take hold before or after the last one lets go.
    home();
    const picker = m.holdMenuMusic();
    jest.advanceTimersByTime(1000);
    const pages = m.holdMenuMusic();
    picker();
    jest.advanceTimersByTime(1000);
    expect(p.pause).not.toHaveBeenCalled();
    expect(p.volume).toBeCloseTo(m.MUSIC_VOLUME);
    pages();
    jest.advanceTimersByTime(1000);
    expect(p.pause).toHaveBeenCalledTimes(1);
  });

  it('turns off and on with the button, and tells listeners', () => {
    const { create, made } = fakePlayer();
    const m = load(create);
    const heard = jest.fn();
    m.subscribeMusic(heard);
    m.setMusicOn(true);
    m.holdMenuMusic();
    jest.advanceTimersByTime(2000);
    const p = made[0]!;

    m.setMusicOn(false);
    expect(m.isMusicOn()).toBe(false);
    jest.advanceTimersByTime(500);
    expect(p.pause).toHaveBeenCalledTimes(1);
    m.setMusicOn(true);
    expect(p.play).toHaveBeenCalledTimes(2);
    expect(heard).toHaveBeenCalledTimes(3);
  });

  it('stops in the background and comes back only if a menu is showing', () => {
    const { create, made } = fakePlayer();
    const m = load(create);
    m.setMusicOn(true);
    const release = m.holdMenuMusic();
    const p = made[0]!;
    jest.advanceTimersByTime(2000);

    m.appState('background');
    expect(p.pause).toHaveBeenCalledTimes(1);
    expect(p.volume).toBe(0);
    m.appState('active');
    expect(p.play).toHaveBeenCalledTimes(2);

    release();
    jest.advanceTimersByTime(1000);
    m.appState('background');
    m.appState('active');
    expect(p.play).toHaveBeenCalledTimes(2);
  });

  it('leaves the screens working when audio is unavailable', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const m = load(
      jest.fn(() => {
        throw new Error('no audio');
      }),
    );
    expect(() => {
      m.setMusicOn(true);
      m.holdMenuMusic()();
      jest.advanceTimersByTime(1000);
      m.setMusicOn(false);
    }).not.toThrow();
    expect(m.isMusicOn()).toBe(false);
  });
});
