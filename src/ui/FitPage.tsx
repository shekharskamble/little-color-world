import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

/**
 * A phone canvas (docs/IPHONE.md): sizes its child to the page's shape (`aspect` = width / height), as big as the space
 * allows and centred, plus `extraHeight` for the card's lip. The canvas covers its card edge to edge, so on a card of
 * any other shape the picture was cropped (owner report 2026-12-24: "svgs are cutting in the phone").
 */
export function FitPage({ aspect, extraHeight = 0, children }: { aspect: number; extraHeight?: number; children: ReactNode }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const { width, height } = fitPageBox(box.w, box.h, aspect, extraHeight);
  return (
    <View style={styles.stage} onLayout={onLayout}>
      {width > 0 && <View style={{ width, height }}>{children}</View>}
    </View>
  );
}

/** The biggest page-shaped box (plus `extraHeight`) inside w × h. Exported for tests. */
export function fitPageBox(w: number, h: number, aspect: number, extraHeight = 0): { width: number; height: number } {
  if (w <= 0 || h <= extraHeight || aspect <= 0) return { width: 0, height: 0 };
  const width = Math.floor(Math.min(w, (h - extraHeight) * aspect));
  return { width, height: Math.floor(width / aspect + extraHeight) };
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
