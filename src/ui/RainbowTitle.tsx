import { StyleSheet, Text, View } from 'react-native';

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
  return (
    <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={title || subtitle}>
      {title ? (
        <View>
          <Text style={[styles.title, big && styles.titleBig]} numberOfLines={1} adjustsFontSizeToFit>
            {[...title].map((ch, i) => (
              <Text key={i} style={{ color: ch === ' ' ? undefined : LETTER_COLORS[n++ % LETTER_COLORS.length] }}>
                {ch}
              </Text>
            ))}
          </Text>
          {titleArt && (
            <View
              style={[styles.titleArt, { top: TITLE_ART_DIP - (TITLE_ART * titleArt.viewBox[1]) / titleArt.viewBox[0] }]}
              pointerEvents="none"
            >
              <SeasonDrawingView drawing={titleArt} width={TITLE_ART} />
            </View>
          )}
        </View>
      ) : null}
      {subtitle ? <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.subtitle, subtitleFontSize !== undefined && { fontSize: subtitleFontSize }]}>{subtitle}</Text> : null}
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

const outline = { textShadowColor: colors.bgCard, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 };

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 2 },
  title: { fontFamily: roundedFont, fontSize: 56, fontWeight: '900', letterSpacing: 0.5, ...outline },
  titleBig: { fontSize: 88, textShadowRadius: 10 },
  titleArt: { position: 'absolute', right: -TITLE_ART * 0.55 },
  subtitle: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: colors.ink, ...outline },
});
