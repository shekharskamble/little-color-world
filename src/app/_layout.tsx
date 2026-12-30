import { router, Stack, useRootNavigationState } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense, useEffect, useRef } from 'react';
import { AppState, LogBox, Platform, Settings, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { loadInstalledContent, startContentUpdateCheck } from '@/features/content-updates/contentUpdates';
import { loadDrawings } from '@/features/drawing/drawings';
import { loadGrownUps, noteDay } from '@/features/settings/grownUps';
import { loadSettings } from '@/features/settings/loadSettings';
import { migrate } from '@/persistence/migrations';
import { preloadPageList, preloadPages } from '@/render/preloadPages';
import { RotateHint } from '@/ui/RotateHint';
import { colors } from '@/ui/tokens';

export { ErrorBoundary } from 'expo-router';

// Development builds only: the App Store screenshot script (tools/store/shots.sh) launches the app with
// `-LCWScreenshots 1`, which hides the warnings banner so it never appears in a store screenshot.
if (__DEV__ && Platform.OS === 'ios' && Settings.get('LCWScreenshots')) LogBox.ignoreAllLogs(true);

export default function RootLayout() {
  // Landscape only. app.json already locks native builds; this also covers Expo Go and any runtime change.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {
      // Expo Go on iPad can refuse the lock while multitasking is allowed. The native build is locked by config.
    });
  }, []);
  // iPadOS 26 can still show the app upright (UIRequiresFullScreen is deprecated), so cover it with a "turn me sideways"
  // picture. The app keeps running underneath, so nothing is lost.
  const { width, height } = useWindowDimensions();
  const portrait = height > width;

  // An iPad app can stay open for days, so each return to the front counts the day too.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') noteDay();
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bgApp }}>
      <StatusBar hidden />
      <Suspense fallback={<View style={{ flex: 1, backgroundColor: colors.bgApp }} />}>
        <SQLiteProvider
          databaseName="little-color-world.db"
          onInit={async (db) => {
            await migrate(db);
            // The child's finished drawings (Free Drawing, docs/UX.md).
            await loadDrawings(db).catch((e: unknown) => console.warn('Could not load drawings', e));
            // How much the app has been used, for Home's grown-ups card.
            await loadGrownUps(db).catch((e: unknown) => console.warn('Could not load the grown-ups card', e));
            // Pictures downloaded on earlier launches. A failure here must not stop the app: bundled content still shows.
            await loadInstalledContent(db).catch((e: unknown) => console.warn('Could not load downloaded pictures', e));
          }}
          useSuspense
        >
          <ContentUpdateCheck />
          {__DEV__ && <ScreenshotStart />}
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: colors.bgApp },
              // iPadOS 26 fades scroll views' edges where content runs under them; on the theme picker's pages it showed
              // as a shadow over the meadow backdrop (owner report 2026-11-13). The app has no bars for it to serve.
              scrollEdgeEffects: { top: 'hidden', bottom: 'hidden', left: 'hidden', right: 'hidden' },
            }}
          />
        </SQLiteProvider>
      </Suspense>
      {portrait && <RotateHint />}
    </GestureHandlerRootView>
  );
}

/**
 * Runs once the database is ready (downloaded pictures are in the registry by then). Builds every picture's paths in
 * the background so the first open of a theme is quick, then starts this launch's check for new pictures
 * (docs/CONTENT_DELIVERY.md) and preloads any that arrive.
 */
function ContentUpdateCheck() {
  const db = useSQLiteContext();
  useEffect(() => {
    // The grown-ups' sound choices (Settings). Quick, so it goes first.
    void loadSettings(db);
    const stop = preloadPages();
    startContentUpdateCheck(db, (pack) => preloadPageList(pack.pages));
    return stop;
  }, [db]);
  return null;
}

/**
 * Development builds only: the screenshot script (tools/store/shots.sh) relaunches the app with `-LCWRoute <path>` for
 * each shot, and this opens that screen. Links from the command line would do the same, but iPhone simulators ask
 * "Open in Little Color World?" every time, and the question would be in the screenshot.
 */
function ScreenshotStart() {
  const nav = useRootNavigationState();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !nav?.key || Platform.OS !== 'ios') return;
    done.current = true;
    const route = Settings.get('LCWRoute');
    // `as never`: typed routes accept only known path literals, and this one comes from the command line.
    if (typeof route === 'string' && route.length > 0) router.replace(route.startsWith('/') ? (route as never) : (`/${route}` as never));
  }, [nav?.key]);
  return null;
}
