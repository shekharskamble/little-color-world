import { StyleSheet, Text, View } from 'react-native';

import { useCompact } from './compact';
import { SeasonDrawingView, useActiveSeason } from './SeasonArt';
import { colors, roundedFont } from './tokens';

const LETTER_COLORS = ['#EF4F4F', '#F7A531', '#F5C518', '#6CC04A', '#4AA3EE', '#9A6FE0', '#F2709C'];

/** Chunky multicolor heading with a white outline, as in the Sunny Meadow catalog. */
export function RainbowTitle({
  title,
  subtitle,
  big = false,
  subtitleFontSize,
}: {
  /** Omit to show only the subtitle. */
  title?: string;
  subtitle?: string;
  big?: boolean;
  subtitleFontSize?: number;
}) {
  let n = 0;
  // The Home title (the only `big` one) wears the season's touch: holly, a lantern, a pumpkin.
  const season = useActiveSeason();
  const titleArt = big ? season?.titleArt : undefined;
  // A phone in landscape (compact.ts) gets about half the iPad sizes; the iPad keeps its own.
  const compact = useCompact();
  const k = compact ? COMPACT_SCALE : 1;
  const art = TITLE_ART * k;
  return (
    <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={title || subtitle}>
      {title ? (
        <View>
          <Text style={[styles.title, big && styles.titleBig, compact && (big ? styles.titleBigCompact : styles.titleCompact)]} numberOfLines={1} adjustsFontSizeToFit>
            {[...title].map((ch, i) => (
              <Text key={i} style={{ color: ch === ' ' ? undefined : LETTER_COLORS[n++ % LETTER_COLORS.length] }}>
                {ch}
              </Text>
            ))}
          </Text>
          {titleArt && (
            <View
              style={[styles.titleArt, { right: -art * 0.55, top: TITLE_ART_DIP * k - (art * titleArt.viewBox[1]) / titleArt.viewBox[0] }]}
              pointerEvents="none"
            >
              <SeasonDrawingView drawing={titleArt} width={art} />
            </View>
          )}
        </View>
      ) : null}
      {subtitle ? <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.subtitle, { fontSize: (subtitleFontSize ?? SUBTITLE) * (compact ? COMPACT_SUBTITLE_SCALE : 1) }]}>{subtitle}</Text> : null}
    </View>
  );
}

/** Width of the season's drawing on the Home title; it sits on the title's top-right corner. */
const TITLE_ART = 84;
/**
 * How far the drawing's bottom reaches into the title's box. Its top follows from its height, so a tall drawing (a
 * hanging lantern) rises above the title instead of hanging down beside the last letter (owner 2026-12-08).
 */
const TITLE_ART_DIP = 22;
const SUBTITLE = 22;
/** Compact (phone) sizes as a share of the iPad ones: titles about half, subtitles a little more so they stay readable. */
const COMPACT_SCALE = 0.5;
const COMPACT_SUBTITLE_SCALE = 0.64;

const outline = { textShadowColor: colors.bgCard, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 };

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 2 },
  title: { fontFamily: roundedFont, fontSize: 56, fontWeight: '900', letterSpacing: 0.5, ...outline },
  titleBig: { fontSize: 88, textShadowRadius: 10 },
  titleCompact: { fontSize: 56 * COMPACT_SCALE, textShadowRadius: 4 },
  titleBigCompact: { fontSize: 88 * COMPACT_SCALE, textShadowRadius: 6 },
  titleArt: { position: 'absolute' },
  subtitle: { fontFamily: roundedFont, fontSize: SUBTITLE, fontWeight: '800', color: colors.ink, ...outline },
});
