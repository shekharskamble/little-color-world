import { StyleSheet, View } from 'react-native';

import { colouredPicture, puzzlePicture } from '@/features/games/pictures';
import { PictureView, ShadowView } from '@/features/games/PictureViews';
import { Icon } from '@/ui/Icon';
import { useCompact } from '@/ui/compact';

/** The pictures the game tiles peek at. */
const SHADOW_PEEK = 'number-rocket';
const PUZZLE_PEEK = 'puzzle-animal-01';
const PAIRS_PEEK = 'number-hot-air-balloon';
const CARD_BACK = '#7FCFDB';

/** Shadow Match's peek: a shadow, and beside it the picture that fits it. */
export function ShadowPeek() {
  const picture = colouredPicture(SHADOW_PEEK);
  if (!picture) return null;
  return (
    <View style={styles.row}>
      <ShadowView picture={picture} style={styles.half} />
      <PictureView picture={picture} style={styles.half} />
    </View>
  );
}

/** Picture Puzzle's peek: a picture in four pieces, the last one sliding out of place. */
export function PuzzlePeek() {
  const picture = puzzlePicture(PUZZLE_PEEK);
  if (!picture) return null;
  return (
    <View style={styles.fill}>
      {[0, 1, 2, 3].map((i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const loose = i === 3;
        return (
          <View
            key={i}
            style={[
              styles.piece,
              { left: `${col * 50}%`, top: `${row * 50}%` },
              loose && { transform: [{ translateX: 14 }, { translateY: 10 }, { rotate: '9deg' }] },
              loose && styles.loose,
            ]}
          >
            <View style={[styles.whole, { left: `${-col * 100}%`, top: `${-row * 100}%` }]}>
              <PictureView picture={picture} full style={styles.fill} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Memory Pairs' peek: two matching cards face up, two face down. */
export function PairsPeek() {
  // Smaller Home tiles on a phone (src/ui/compact.ts): tighter spacing so the four cards stay two by two.
  const compact = useCompact();
  const picture = colouredPicture(PAIRS_PEEK);
  if (!picture) return null;
  const face = <PictureView picture={picture} full style={styles.fill} />;
  const back = (
    <View style={[styles.fill, styles.back]}>
      <Icon name="star" size={30} color="#FFFFFF" />
    </View>
  );
  return (
    <View style={[styles.cards, compact && styles.cardsCompact]}>
      {[face, back, back, face].map((side, i) => (
        <View key={i} style={[styles.card, compact && styles.cardCompact]}>
          {side}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flex: 1, flexDirection: 'row', padding: 8, gap: 8 },
  half: { flex: 1 },
  piece: { position: 'absolute', width: '50%', height: '50%', overflow: 'hidden', borderWidth: 1.5, borderColor: '#FFFFFF' },
  loose: { borderWidth: 3, borderRadius: 6, shadowColor: '#2A2733', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  whole: { position: 'absolute', width: '200%', height: '200%' },
  cards: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', padding: 8, gap: 8 },
  card: { width: '47%', height: '46%', borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: '#F3E4BF' },
  cardsCompact: { padding: 4, gap: 4 },
  cardCompact: { width: '44%', height: '43%', borderRadius: 6 },
  back: { backgroundColor: CARD_BACK, alignItems: 'center', justifyContent: 'center' },
});
