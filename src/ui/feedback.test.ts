type FakePlayer = { volume: number; seekTo: jest.Mock; play: jest.Mock };

function load(createAudioPlayer: jest.Mock) {
  const impactAsync = jest.fn(() => Promise.resolve());
  const notificationAsync = jest.fn(() => Promise.resolve());
  const setAudioModeAsync = jest.fn(() => Promise.resolve());
  jest.doMock('expo-haptics', () => ({
    impactAsync,
    notificationAsync,
    ImpactFeedbackStyle: { Light: 'light' },
    NotificationFeedbackType: { Success: 'success' },
  }));
  jest.doMock('expo-audio', () => ({ createAudioPlayer, setAudioModeAsync }));
  let mod!: typeof import('./feedback');
  jest.isolateModules(() => {
    // A fresh copy per test (the module keeps its players), loaded after the mocks above: needs require, not import.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./feedback') as typeof import('./feedback');
  });
  return { ...mod, impactAsync, notificationAsync, setAudioModeAsync };
}

const flush = () => new Promise((r) => setImmediate(r));

afterEach(() => {
  jest.resetModules();
  jest.restoreAllMocks();
});

describe('tapFeedback', () => {
  it('gives a light haptic and plays the three pops in turn, each from the start', async () => {
    const made: FakePlayer[] = [];
    const create = jest.fn(() => {
      const p: FakePlayer = { volume: 1, seekTo: jest.fn(() => Promise.resolve()), play: jest.fn() };
      made.push(p);
      return p;
    });
    const { tapFeedback, impactAsync, setAudioModeAsync } = load(create);

    for (let i = 0; i < 4; i++) tapFeedback();
    await flush();

    expect(impactAsync).toHaveBeenCalledTimes(4);
    // Players are made once, on the first press (three taps and the finish), quieter than full volume.
    expect(create).toHaveBeenCalledTimes(4);
    expect(made.every((p) => p.volume < 1)).toBe(true);
    // C, E, G, then C again.
    expect(made.map((p) => p.play.mock.calls.length)).toEqual([2, 1, 1, 0]);
    expect(made[0]!.seekTo).toHaveBeenCalledWith(0);
    // Never over the silent switch, never stopping other audio, never recording or playing in the background.
    expect(setAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
      allowsRecording: false,
    });
  });

  it('never throws when audio is unavailable, and still gives the haptic', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const create = jest.fn(() => {
      throw new Error('no audio');
    });
    const { tapFeedback, impactAsync } = load(create);

    expect(() => {
      tapFeedback();
      tapFeedback();
    }).not.toThrow();
    expect(impactAsync).toHaveBeenCalledTimes(2);
    // It gives up after the first failure instead of retrying on every press.
    expect(create).toHaveBeenCalledTimes(1);
  });
});

describe('finishFeedback', () => {
  it('gives the success haptic and plays the ta-da from the start, every time', async () => {
    const made: FakePlayer[] = [];
    const create = jest.fn(() => {
      const p: FakePlayer = { volume: 1, seekTo: jest.fn(() => Promise.resolve()), play: jest.fn() };
      made.push(p);
      return p;
    });
    const { finishFeedback, tapFeedback, notificationAsync, impactAsync } = load(create);

    finishFeedback();
    tapFeedback();
    finishFeedback();
    await flush();

    expect(notificationAsync).toHaveBeenCalledTimes(2);
    expect(notificationAsync).toHaveBeenCalledWith('success');
    expect(impactAsync).toHaveBeenCalledTimes(1);
    // The fourth player is the ta-da; the tap played only the first tap player.
    expect(made.map((p) => p.play.mock.calls.length)).toEqual([1, 0, 0, 2]);
    expect(made[3]!.seekTo).toHaveBeenCalledWith(0);
  });

  it('never throws when audio is unavailable, and still gives the haptic', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { finishFeedback, notificationAsync } = load(
      jest.fn(() => {
        throw new Error('no audio');
      }),
    );
    expect(() => finishFeedback()).not.toThrow();
    expect(notificationAsync).toHaveBeenCalledTimes(1);
  });
});

describe('setSoundsOn', () => {
  it('silences the taps and the ta-da but keeps the haptics, until turned back on', async () => {
    const made: FakePlayer[] = [];
    const create = jest.fn(() => {
      const p: FakePlayer = { volume: 1, seekTo: jest.fn(() => Promise.resolve()), play: jest.fn() };
      made.push(p);
      return p;
    });
    const m = load(create);
    expect(m.areSoundsOn()).toBe(true);

    m.setSoundsOn(false);
    m.tapFeedback();
    m.finishFeedback();
    await flush();
    expect(m.impactAsync).toHaveBeenCalledTimes(1);
    expect(m.notificationAsync).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();

    m.setSoundsOn(true);
    m.tapFeedback();
    await flush();
    expect(made[0]!.play).toHaveBeenCalledTimes(1);
  });
});
