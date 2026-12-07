/**
 * The app's Apple ID in App Store Connect (App Information → General → Apple ID), from the owner 2026-12-05. The review
 * link only opens the review page once the app is live. If this is ever null, Settings hides "Write a review" in
 * release builds and shows a note in development builds.
 */
export const APP_STORE_ID: string | null = '6830079007';

/** Opens the App Store straight on the "Write a Review" page for this app. */
export function reviewUrl(id: string): string {
  return `https://apps.apple.com/app/id${id}?action=write-review`;
}
