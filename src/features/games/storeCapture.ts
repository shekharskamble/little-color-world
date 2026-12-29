import { random } from '@/engine/wordSearch/puzzle';

/**
 * Store-capture builds (EXPO_PUBLIC_STORE_CAPTURE=1, local simulator builds for the App Store screenshots and preview
 * videos, never shipped: docs/ASO.md) deal every game the same way each time, so a video's taps can be scripted.
 */
export const STORE_CAPTURE = process.env.EXPO_PUBLIC_STORE_CAPTURE === '1';

/** The random source for a new deal or round: Math.random, or a fixed sequence in a store-capture build. */
export const dealRand = (): (() => number) => (STORE_CAPTURE ? random(20261229) : Math.random);
