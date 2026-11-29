import { StyleSheet, View } from 'react-native';

import { HomeTiles } from '@/features/home/HomeTiles';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';

/**
 * Home is three big, obvious actions: color, trace, and color by number. The other activities (free
 * drawing, creations, stickers), New Pictures and the Parents entry keep their
 * routes but are not linked until they are built (docs/ROADMAP.md).
 */
export default function Home() {
  return (
    <Screen>
      <View style={styles.center}>
        <RainbowTitle title="Little Color World" big />
        <HomeTiles />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingBottom: 16 },
});
