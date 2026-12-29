import { Canvas, Image, drawAsImage, type SkImage } from '@shopify/react-native-skia';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { useReducedMotion } from 'react-native-reanimated';

import { S, pageTitle } from '@/i18n';
import { DRAWINGS_THEME } from '@/content/registry';
import type { ColoringPage } from '@/content/schema/page';
import type { FillMap, Stroke } from '@/engine/coloring/history';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage, type SkiaPage } from '@/render/useSkiaPage';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { ParentalGate } from '@/ui/ParentalGate';
import { colors, radius, roundedFont, shadow } from '@/ui/tokens';

import { finishFeedback } from '@/ui/feedback';

import { ConfettiLayer } from './Confetti';
import { printPicture, type PrintWhat } from './printPicture';
import { savePictureToPhotos } from './savePicture';
import { Tappable } from '@/ui/Tappable';
import { RAIL_BUTTON } from '@/ui/compact';

/** Saved pictures are twice the page size (2048 × 1536 for a standard page): sharp when printed or zoomed. */
const EXPORT_SCALE = 2;
const PREVIEW_W = 560;
const SAVED_CLOSE_MS = 2000;

type Status = 'ready' | 'saving' | 'saved' | 'denied' | 'failed';

type Props = { page: ColoringPage; fills: FillMap; strokes: readonly Stroke[]; onClose: () => void };

/**
 * The camera's "photo": the child's picture shown big, with ✕ to go back and a big ✓ to save it to Photos. Saving
 * is the child's choice with no grown-up gate (owner decision D10, docs/ROADMAP.md); iOS asks once for add-only access.
 * Mount it only while it is open, so every photo starts fresh.
 */
export function SnapshotSheet({ page, fills, strokes, onClose }: Props) {
  const skia = useSkiaPage(page);
  const reduceMotion = useReducedMotion();
  const [image, setImage] = useState<SkImage | null>(null);
  const [status, setStatus] = useState<Status>('ready');
  // The same confetti as finishing a picture (owner 2026-12-07: not the old star shower); a key plays it.
  const [confetti, setConfetti] = useState<number | null>(null);
  const [gating, setGating] = useState(false);
  // Printing (owner 2026-12-29): the child's own drawings only, behind the grown-up gate, then lines or colour.
  const printable = page.themeId === DRAWINGS_THEME.id;
  const [printGate, setPrintGate] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printFailed, setPrintFailed] = useState(false);
  const print = (what: PrintWhat) => {
    setPrintFailed(false);
    printPicture(page, what, image).catch((e: unknown) => {
      console.warn('Could not print', e);
      setPrintFailed(true);
    });
  };
  const [, , pw, ph] = page.viewBox;
  const previewH = (PREVIEW_W * ph) / pw;

  // The picture is captured when the sheet opens; the page cannot change underneath a modal.
  useEffect(() => {
    let live = true;
    void drawAsImage(
      <PageArtwork page={page} skia={skia} fills={fills} strokes={strokes} transform={{ scale: EXPORT_SCALE, tx: 0, ty: 0 }} />,
      { width: pw * EXPORT_SCALE, height: ph * EXPORT_SCALE },
    ).then((img) => {
      if (live) setImage(img);
      else img?.dispose();
    });
    return () => {
      live = false;
    };
  }, [page, skia, fills, strokes, pw, ph]);

  // With confetti, the sheet closes when it ends (doneConfetti); without (Reduce Motion), after a short look at the tick.
  useEffect(() => {
    if (status !== 'saved' || !reduceMotion) return;
    const t = setTimeout(onClose, SAVED_CLOSE_MS);
    return () => clearTimeout(t);
  }, [status, onClose, reduceMotion]);

  // Back from Settings with Photos turned on (when iOS has not restarted the app): show ✓ again.
  useEffect(() => {
    if (status !== 'denied') return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      void MediaLibrary.getPermissionsAsync(true).then((p) => {
        if (p.granted) setStatus('ready');
      });
    });
    return () => sub.remove();
  }, [status]);

  const save = async () => {
    if (!image || status === 'saving') return;
    setStatus('saving');
    const result = await savePictureToPhotos(image);
    setStatus(result);
    if (result === 'saved') {
      // The ta-da and success haptic, as at the end of every activity (src/ui/feedback.ts).
      finishFeedback();
      if (!reduceMotion) setConfetti(Date.now());
    }
  };
  const doneConfetti = useCallback(() => {
    setConfetti(null);
    onClose();
  }, [onClose]);

  return (
    <Modal visible transparent animationType="fade" supportedOrientations={['landscape']} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View>
            {printOpen ? (
              <PrintChoice page={page} skia={skia} image={image} width={PREVIEW_W} height={previewH} onPick={print} />
            ) : (
            <View style={[styles.photo, { width: PREVIEW_W, height: previewH }]}>
              {image && (
                // Rounded to the frame's inside, so the picture's square corners never cover the frame's curve
                // (owner 2026-12-29: the corners looked cut off).
                <View style={[styles.photoInner, { width: PREVIEW_W, height: previewH }]}>
                  <Canvas style={{ width: PREVIEW_W, height: previewH }} accessibilityLabel={S.say.photoOf(pageTitle(page))}>
                    <Image image={image} x={0} y={0} width={PREVIEW_W} height={previewH} fit="contain" />
                  </Canvas>
                </View>
              )}
              {status === 'saved' && (
                <View style={styles.savedBadge} accessibilityLabel={S.say.savedToPhotos}>
                  <Icon name="check" size={84} color="#FFFFFF" strokeWidth={7} />
                </View>
              )}
            </View>
            )}
            {/* For the grown-up: a child can't fix these, so they are small words, not a child-facing cue. */}
            {/* iOS asks only once; after "Don't Allow" only Settings can turn saving back on, so link straight there. */}
            {status === 'denied' && (
              <View style={styles.denied}>
                <Text style={styles.note}>{S.photos.off}</Text>
                <Tappable
                  accessibilityRole="button"
                  accessibilityLabel={S.photos.openSettings}
                  // Leaving the app needs a grown-up (App Store Kids Category): the gate asks first.
                  onPress={() => setGating(true)}
                  style={styles.settings}
                >
                  <Text style={styles.settingsText}>{S.photos.openSettings}</Text>
                </Tappable>
              </View>
            )}
            {status === 'failed' && <Text style={styles.note}>{S.photos.failed}</Text>}
            {printFailed && <Text style={styles.note}>{S.print.failed}</Text>}
          </View>
          <View style={styles.actions}>
            <IconButton
              icon="close"
              accessibilityLabel={printOpen ? S.print.back : S.say.backToColoring}
              onPress={printOpen ? () => setPrintOpen(false) : onClose}
              diameter={96}
              compactDiameter={RAIL_BUTTON}
            />
            {status !== 'denied' && !printOpen && (
              <IconButton
                icon="check"
                tone="green"
                accessibilityLabel={S.say.savePicture}
                onPress={() => void save()}
                disabled={!image || status === 'saving' || status === 'saved'}
                diameter={120} compactDiameter={RAIL_BUTTON}
              />
            )}
            {/* The child's own drawings only (the built-in pictures' licences do not allow printing), behind the gate. */}
            {printable && !printOpen && (
              <IconButton icon="printColor" accessibilityLabel={S.print.button} onPress={() => setPrintGate(true)} diameter={96} compactDiameter={RAIL_BUTTON} />
            )}
          </View>
        </View>
        <ConfettiLayer playKey={confetti} onDone={doneConfetti} />
        {printGate && (
          <ParentalGate
            prompt={S.gate.toPrint}
            onCancel={() => setPrintGate(false)}
            onPass={() => {
              setPrintGate(false);
              setPrintOpen(true);
            }}
          />
        )}
        {gating && (
          <ParentalGate
            prompt={S.gate.toOpenSettings}
            onCancel={() => setGating(false)}
            onPass={() => {
              setGating(false);
              void Linking.openSettings().catch(() => {});
            }}
          />
        )}
      </View>
    </Modal>
  );
}

/**
 * After the gate: the two ways to print as picture cards a child can tell apart (owner 2026-12-29: kid-friendly), the
 * drawing's lines on white and the picture as coloured, each with the printer on its corner.
 */
function PrintChoice({
  page,
  skia,
  image,
  width,
  height,
  onPick,
}: {
  page: ColoringPage;
  skia: SkiaPage;
  image: SkImage | null;
  width: number;
  height: number;
  onPick: (what: PrintWhat) => void;
}) {
  const [, , pw] = page.viewBox;
  const w = (width - 16) / 2;
  const h = (height * w) / width;
  const card = (what: PrintWhat, label: string, art: ReactNode) => (
    <Tappable key={what} accessibilityRole="button" accessibilityLabel={label} onPress={() => onPick(what)} style={styles.choiceCard}>
      <View>
        <View style={[styles.choiceFrame, { width: w, height: h }]}>
          <View style={[styles.photoInner, { width: w, height: h }]}>
            <Canvas style={{ width: w, height: h }}>{art}</Canvas>
          </View>
        </View>
        <View style={styles.choiceBadge}>
          <Icon name="printColor" size={56} color={colors.ink} strokeWidth={4} />
        </View>
      </View>
      <Text style={styles.choiceLabel}>{label}</Text>
    </Tappable>
  );
  return (
    <View style={[styles.choice, { width, minHeight: height }]}>
      {card('lines', S.print.lines, <PageArtwork page={page} skia={skia} fills={{}} strokes={[]} transform={{ scale: w / pw, tx: 0, ty: 0 }} />)}
      {card('colour', S.print.colour, image && <Image image={image} x={0} y={0} width={w} height={h} fit="contain" />)}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(42,39,51,0.45)', alignItems: 'center', justifyContent: 'center' },
  sheet: { backgroundColor: colors.bgCard, borderRadius: radius.card, padding: 28, flexDirection: 'row', alignItems: 'center', gap: 36, ...shadow },
  // A thick white frame with a sand lip, like a printed photo.
  photo: { borderRadius: 18, overflow: 'hidden', borderWidth: 4, borderBottomWidth: 10, borderColor: colors.sand, backgroundColor: colors.lemon, boxSizing: 'content-box' },
  // The frame's radius less its border: 18 − 4 at the top, 18 − 10 above the thicker lip.
  photoInner: { overflow: 'hidden', borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  savedBadge: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -70,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.confirm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { marginTop: 12, maxWidth: PREVIEW_W, fontSize: 15, color: colors.inkSoft },
  denied: { maxWidth: PREVIEW_W, gap: 10, alignItems: 'flex-start' },
  // Grown-up control: plain and small on purpose, so it does not look like one of the child's toy buttons.
  settings: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, borderWidth: 2, borderColor: colors.sand },
  settingsText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  actions: { alignItems: 'center', gap: 32 },
  choice: { flexDirection: 'row', gap: 16, alignItems: 'center', justifyContent: 'center' },
  choiceCard: { alignItems: 'center', gap: 10 },
  choiceFrame: { borderRadius: 18, overflow: 'hidden', borderWidth: 4, borderBottomWidth: 10, borderColor: colors.sand, backgroundColor: '#FFFFFF', boxSizing: 'content-box' },
  choiceBadge: { position: 'absolute', right: -10, bottom: -10 },
  choiceLabel: { fontFamily: roundedFont, fontSize: 20, fontWeight: '800', color: colors.ink },
});
