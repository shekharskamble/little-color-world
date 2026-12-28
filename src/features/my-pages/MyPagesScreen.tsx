import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { S } from '@/i18n';
import { contentRevision, listPages, MY_PAGES_THEME, ownPagesEnabled, subscribeContent } from '@/content/registry';
import type { ColoringPage } from '@/content/schema/page';
import type { FillMap } from '@/engine/coloring/history';
import type { RgbaImage } from '@/engine/photoPage/bitmap';
import { photoToPage, type PhotoPageResult } from '@/engine/photoPage/convert';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { PageThumbnail } from '@/render/PageThumbnail';
import { useCompact } from '@/ui/compact';
import { HeaderSpacer } from '@/ui/HeaderSpacer';
import { Icon } from '@/ui/Icon';
import type { IconName } from '@/ui/icons';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, roundedFont, tones, type Tone } from '@/ui/tokens';
import { ToyButton } from '@/ui/ToyButton';

import { addOwnPage, newOwnPageId, removeOwnPage } from './ownPages';
import { printOwnPage } from './printPage';
import { readPhoto } from './readPhoto';
import { COLOURED_WARNING, DEFAULT_STEP, STEP_COUNT, stepOptions } from './steps';

/** Soft colours that tint each part in the preview, so a grown-up sees where paint would go (and any leak). */
const PART_TINTS = ['#FFB3C7', '#A8D8FF', '#B8F0C0', '#FFE08A', '#D4C2FF', '#FFC9A3', '#9EEBE3', '#F7B5F0'];

type Draft = { pixels: RgbaImage; lineStep: number; gapStep: number; result: PhotoPageResult };
type Problem = 'failed' | 'camera' | 'print' | null;

/**
 * My Pages for grown-ups (docs/UX.md "My Pages"), reached only through the parental gate on the My Pages theme. Take
 * or choose a photo of a drawing; the converter (src/engine/photoPage) turns it into a page on the device; the preview
 * shows each part tinted, with "Line strength" and "Close gaps" to adjust; Save adds it to the theme. Each saved page
 * can be printed (blank) or deleted. The photo itself is never stored.
 */
export function MyPagesScreen() {
  useMenuMusic();
  const db = useSQLiteContext();
  const compact = useCompact();
  const revision = useSyncExternalStore(subscribeContent, contentRevision);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `revision` re-reads the registry after a save or delete
  const pages = useMemo(() => listPages(MY_PAGES_THEME.id), [revision]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const busy = useRef(false);
  // Development builds only: `?demo=<file uri>` loads that photo straight into the preview, for simulator checks and
  // screenshots (like Home's ?gate=1). Release builds ignore it.
  const { demo } = useLocalSearchParams<{ demo?: string }>();

  /** Runs the converter after the spinner has had a frame to appear (it takes a second or so on the device). */
  const convert = (pixels: RgbaImage, lineStep: number, gapStep: number) => {
    setWorking(true);
    setTimeout(() => {
      try {
        const result = photoToPage(pixels, { id: 'my-draft', title: 'My drawing', themeId: MY_PAGES_THEME.id }, stepOptions(lineStep, gapStep));
        if (__DEV__) console.log(`My Pages: ${result.stats.regions} parts in ${result.stats.ms} ms, coloured ${(result.stats.coloured * 100).toFixed(1)}%`);
        setDraft({ pixels, lineStep, gapStep, result });
      } catch (e) {
        console.warn('Could not convert the photo', e);
        setProblem('failed');
        setDraft(null);
      } finally {
        setWorking(false);
      }
    }, 50);
  };

  const pick = async (source: 'camera' | 'library') => {
    if (busy.current) return;
    busy.current = true;
    setProblem(null);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setProblem('camera');
          return;
        }
      }
      // JPEG, because Skia cannot decode HEIC (readPhoto.ts). No editing: the converter finds the drawing itself.
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.9,
        allowsEditing: false,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return;
      setWorking(true);
      const pixels = await readPhoto(asset.uri);
      convert(pixels, DEFAULT_STEP, DEFAULT_STEP);
    } catch (e) {
      console.warn('Could not read the photo', e);
      setProblem('failed');
      setWorking(false);
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    if (!__DEV__ || !demo) return;
    const timer = setTimeout(() => {
      const started = Date.now();
      setWorking(true);
      readPhoto(demo)
        .then((pixels) => {
          console.log(`My Pages demo: read ${pixels.width}×${pixels.height} in ${Date.now() - started} ms`);
          convert(pixels, DEFAULT_STEP, DEFAULT_STEP);
        })
        .catch((e: unknown) => {
          console.warn('My Pages demo failed', e);
          setWorking(false);
        });
    }, 0);
    return () => clearTimeout(timer);
  }, [demo]);

  const save = async () => {
    if (!draft || draft.result.stats.regions === 0) return;
    const page: ColoringPage = { ...draft.result.page, id: newOwnPageId() };
    try {
      await addOwnPage(db, page);
      setDraft(null);
    } catch (e) {
      console.warn('Could not save the page', e);
      setProblem('failed');
    }
  };

  const print = (page: ColoringPage) => {
    setProblem(null);
    printOwnPage(page).catch((e: unknown) => {
      console.warn('Could not print', e);
      setProblem('print');
    });
  };

  const confirmDelete = (page: ColoringPage) => {
    Alert.alert(S.myPages.deleteTitle, S.myPages.deleteBody, [
      { text: S.myPages.cancel, style: 'cancel' },
      {
        text: S.myPages.delete,
        style: 'destructive',
        onPress: () => removeOwnPage(db, page.id).catch((e: unknown) => console.warn('Could not delete the page', e)),
      },
    ]);
  };

  const back = () => (draft ? setDraft(null) : router.back());

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={back} />
        <RainbowTitle title={S.myPages.title} />
        <HeaderSpacer />
      </View>

      {!ownPagesEnabled() ? (
        // Turned off in Settings (the default): nothing to add or print here.
        <View style={styles.offNote}>
          <Text style={styles.none}>{S.myPages.turnedOff}</Text>
        </View>
      ) : draft ? (
        <Preview
          draft={draft}
          compact={compact}
          onStep={(lineStep, gapStep) => convert(draft.pixels, lineStep, gapStep)}
          onSave={() => void save()}
          onCancel={() => setDraft(null)}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <Card>
            <Text style={[styles.detail, compact && styles.detailCompact]}>{S.myPages.intro}</Text>
            <Text style={[styles.tip, compact && styles.detailCompact]}>{S.myPages.tip}</Text>
            <View style={styles.row}>
              <WordButton icon="camera" tone="pink" label={S.myPages.takePhoto} onPress={() => void pick('camera')} />
              <WordButton icon="gallery" tone="blue" label={S.myPages.choosePhoto} onPress={() => void pick('library')} />
            </View>
            {problem && <ProblemNote problem={problem} />}
          </Card>

          {pages.length === 0 ? (
            <Text style={styles.none}>{S.myPages.none}</Text>
          ) : (
            <View style={styles.grid}>
              {pages.map((p, i) => (
                <View key={p.id} style={[styles.tile, compact && styles.tileCompact]} accessible={false}>
                  <PageThumbnail page={p} fit="contain" style={styles.tileThumb} />
                  <View style={styles.tileButtons}>
                    <IconButton
                      icon="print"
                      tone="teal"
                      diameter={56}
                      accessibilityLabel={`${S.myPages.print}: ${S.myPages.pageSay(pages.length - i)}`}
                      onPress={() => print(p)}
                    />
                    <IconButton
                      icon="trash"
                      tone="white"
                      diameter={56}
                      accessibilityLabel={`${S.myPages.delete}: ${S.myPages.pageSay(pages.length - i)}`}
                      onPress={() => confirmDelete(p)}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {working && (
        <View style={styles.working} accessibilityLiveRegion="polite">
          <View style={styles.workingCard}>
            <ActivityIndicator size="large" color={colors.ink} />
            <Text style={styles.workingText}>{S.myPages.working}</Text>
          </View>
        </View>
      )}
    </Screen>
  );
}

function Preview({
  draft,
  compact,
  onStep,
  onSave,
  onCancel,
}: {
  draft: Draft;
  compact: boolean;
  onStep: (lineStep: number, gapStep: number) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { page, stats } = draft.result;
  const fills = useMemo(() => {
    const out: Record<string, FillMap[string]> = {};
    page.regions.filter((r) => !r.locked).forEach((r, i) => (out[r.id] = { type: 'solid', color: PART_TINTS[i % PART_TINTS.length]! }));
    return out;
  }, [page]);
  return (
    <View style={[styles.preview, compact && styles.previewCompact]}>
      <View style={styles.previewPage}>
        <PageThumbnail page={page} fills={fills} fit="contain" style={styles.previewThumb} />
      </View>
      <ScrollView style={styles.previewSide} contentContainerStyle={styles.previewSideBody} showsVerticalScrollIndicator={false}>
        <Text style={[styles.partsTitle, compact && styles.partsTitleCompact]}>
          {stats.regions > 0 ? S.myPages.parts(stats.regions) : S.myPages.noParts}
        </Text>
        {stats.regions > 0 && <Text style={[styles.detail, compact && styles.detailCompact]}>{S.myPages.partsHint}</Text>}
        {stats.coloured > COLOURED_WARNING && <Text style={[styles.warn, compact && styles.detailCompact]}>{S.myPages.coloured}</Text>}
        <Stepper
          title={S.myPages.lines}
          detail={S.myPages.linesDetail}
          value={draft.lineStep}
          onChange={(v) => onStep(v, draft.gapStep)}
          compact={compact}
        />
        <Stepper
          title={S.myPages.gaps}
          detail={S.myPages.gapsDetail}
          value={draft.gapStep}
          onChange={(v) => onStep(draft.lineStep, v)}
          compact={compact}
        />
        <View style={styles.row}>
          <WordButton icon="check" tone="green" label={S.myPages.save} onPress={onSave} disabled={stats.regions === 0} />
          <WordButton icon="close" tone="white" label={S.myPages.cancel} onPress={onCancel} />
        </View>
      </ScrollView>
    </View>
  );
}

/** Five steps with − and + buttons and a dot for each step (a grown-up control; children never see it). */
function Stepper({
  title,
  detail,
  value,
  onChange,
  compact,
}: {
  title: string;
  detail: string;
  value: number;
  onChange: (v: number) => void;
  compact: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={[styles.stepTitle, compact && styles.stepTitleCompact]}>{title}</Text>
      <Text style={[styles.detail, compact && styles.detailCompact]}>{detail}</Text>
      <View
        style={styles.stepRow}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={title}
        accessibilityValue={{ min: 1, max: STEP_COUNT, now: value + 1 }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'increment' && value < STEP_COUNT - 1) onChange(value + 1);
          if (e.nativeEvent.actionName === 'decrement' && value > 0) onChange(value - 1);
        }}
      >
        <IconButton icon="back" diameter={48} accessibilityLabel={S.myPages.less} disabled={value === 0} onPress={() => onChange(value - 1)} />
        <View style={styles.dots}>
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <View key={i} style={[styles.dot, i <= value && styles.dotOn]} />
          ))}
        </View>
        <IconButton icon="next" diameter={48} accessibilityLabel={S.myPages.more} disabled={value === STEP_COUNT - 1} onPress={() => onChange(value + 1)} />
      </View>
    </View>
  );
}

function WordButton({
  icon,
  tone,
  label,
  onPress,
  disabled,
}: {
  icon: IconName;
  tone: Tone;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const compact = useCompact();
  return (
    <ToyButton
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      tone={tone}
      style={compact ? styles.wordButtonCompact : styles.wordButton}
      contentStyle={styles.wordFace}
    >
      <Icon name={icon} size={compact ? 22 : 28} color={tones[tone].icon} strokeWidth={4.5} />
      <Text style={[styles.wordText, compact && styles.wordTextCompact, { color: tones[tone].icon }]}>{label}</Text>
    </ToyButton>
  );
}

function ProblemNote({ problem }: { problem: Exclude<Problem, null> }) {
  const text = problem === 'camera' ? S.myPages.cameraOff : problem === 'print' ? S.myPages.printFailed : S.myPages.failed;
  return (
    <View style={styles.problem}>
      <Text style={styles.warn}>{text}</Text>
      {problem === 'camera' && (
        <Text style={styles.link} accessibilityRole="button" onPress={() => void Linking.openSettings()}>
          {S.photos.openSettings}
        </Text>
      )}
    </View>
  );
}

function Card({ children }: { children: ReactNode }) {
  const compact = useCompact();
  return <View style={[styles.card, compact && styles.cardCompact]}>{children}</View>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  body: { paddingVertical: 12, gap: 20, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 820,
    padding: 24,
    gap: 12,
    borderRadius: 32,
    backgroundColor: colors.bgCard,
    borderWidth: 4,
    borderBottomWidth: 10,
    borderColor: colors.sand,
  },
  cardCompact: { padding: 14, gap: 8, borderRadius: 22, borderWidth: 3, borderBottomWidth: 6 },
  detail: { fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  detailCompact: { fontSize: 13, lineHeight: 17 },
  tip: { fontSize: 16, lineHeight: 22, color: colors.ink, fontWeight: '700' },
  warn: { fontSize: 16, lineHeight: 22, color: '#C4572E', fontWeight: '700' },
  link: { fontSize: 16, color: '#2557B8', fontWeight: '800' },
  problem: { gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 },
  wordButton: { height: 68 },
  wordButtonCompact: { height: 50 },
  wordFace: { flexDirection: 'row', gap: 10, paddingHorizontal: 24 },
  wordText: { fontFamily: roundedFont, fontSize: 21, fontWeight: '800' },
  wordTextCompact: { fontSize: 16 },
  offNote: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  none: { fontFamily: roundedFont, fontSize: 20, fontWeight: '700', color: colors.inkSoft, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, justifyContent: 'center', maxWidth: 1100 },
  tile: {
    width: 240,
    padding: 10,
    gap: 10,
    borderRadius: 26,
    backgroundColor: colors.bgCard,
    borderWidth: 3,
    borderBottomWidth: 8,
    borderColor: MY_PAGES_THEME.color,
  },
  tileCompact: { width: 180, padding: 8 },
  tileThumb: { height: 150, alignSelf: 'stretch' },
  tileButtons: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  preview: { flex: 1, flexDirection: 'row', gap: 20, paddingVertical: 8 },
  previewCompact: { gap: 10, paddingVertical: 2 },
  previewPage: {
    flex: 3,
    borderRadius: 28,
    backgroundColor: colors.bgCard,
    borderWidth: 4,
    borderBottomWidth: 10,
    borderColor: colors.sand,
    padding: 12,
  },
  previewThumb: { flex: 1, alignSelf: 'stretch' },
  previewSide: { flex: 2 },
  previewSideBody: { gap: 12, paddingBottom: 12 },
  partsTitle: { fontFamily: roundedFont, fontSize: 24, fontWeight: '900', color: colors.ink },
  partsTitleCompact: { fontSize: 17 },
  stepper: { gap: 4, padding: 14, borderRadius: 22, backgroundColor: colors.bgCard, borderWidth: 3, borderColor: colors.sand },
  stepTitle: { fontFamily: roundedFont, fontSize: 20, fontWeight: '800', color: colors.ink },
  stepTitleCompact: { fontSize: 15 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  dots: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.bgApp, borderWidth: 2, borderColor: colors.sand },
  dotOn: { backgroundColor: MY_PAGES_THEME.color, borderColor: '#D14A8C' },
  working: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(42,39,51,0.25)' },
  workingCard: { padding: 28, gap: 14, borderRadius: 28, backgroundColor: colors.bgCard, alignItems: 'center' },
  workingText: { fontFamily: roundedFont, fontSize: 20, fontWeight: '800', color: colors.ink },
});
