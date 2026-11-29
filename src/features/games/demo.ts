/**
 * App Store screenshots only (docs/ASO.md "How the screenshots and video were made"): a `?demo=` number on a link
 * starts an activity part done (dots joined, puzzle pieces placed, memory pairs found), because those activities
 * don't save a game in progress. Development builds only; the released app ignores it.
 */
export function demoCount(param: string | string[] | undefined): number | null {
  if (!__DEV__ || typeof param !== 'string') return null;
  const n = Number.parseInt(param, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}
