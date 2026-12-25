import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * A phone activity's buttons (docs/IPHONE.md): one column on the left, stacked from the top with an even gap (owner
 * 2026-12-24), every button RAIL_BUTTON (compact.ts) sized. Colouring stacks its five the same way (owner 2026-12-25).
 */
export function SideRail({ children }: { children: ReactNode }) {
  return <View style={styles.rail}>{children}</View>;
}

/** Between buttons in a side rail. */
export const SIDE_RAIL_GAP = 12;

const styles = StyleSheet.create({
  rail: { alignItems: 'center', gap: SIDE_RAIL_GAP, paddingTop: 2 },
});
