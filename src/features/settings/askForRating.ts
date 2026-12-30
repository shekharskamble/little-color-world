import { takeRatingTurn } from './grownUps';

/**
 * Apple's own rating prompt (guideline 5.6.1 allows no other kind). Only called in Settings, so a grown-up has passed
 * the gate. iOS decides whether it appears, at most three times in 365 days, and never in TestFlight.
 */
export async function askForRating(version: string): Promise<void> {
  try {
    // Loaded here, so a build without the native module still opens Settings.
    const StoreReview = await import('expo-store-review');
    if (!(await StoreReview.isAvailableAsync()) || !takeRatingTurn(version)) return;
    await StoreReview.requestReview();
  } catch (e) {
    console.warn('Could not ask for a rating', e);
  }
}
