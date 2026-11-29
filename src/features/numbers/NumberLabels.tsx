import { Group, matchFont, Text } from '@shopify/react-native-skia';
import { memo } from 'react';

import type { NumberItem } from '@/content/schema/number';
import { numberSize, type Label } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { colors } from '@/ui/tokens';

/** Laid out at this size and scaled to each part. */
const FONT_SIZE = 64;
const font = matchFont({ fontFamily: 'Helvetica', fontWeight: 'bold', fontSize: FONT_SIZE });

/**
 * The numbers on a Color by Number picture, in page units (drawn above the outline): each unfilled part's number in
 * plain ink, like a printed worksheet (owner 2026-11-26: coloured dots "don't look good"). A filled part's number goes
 * away. The paints keep their colours, and the picked number's parts glow, so younger children can still match.
 */
export const NumberLabels = memo(function NumberLabels({
  item,
  labels,
  fills,
  grow = 1,
}: {
  item: NumberItem;
  labels: ReadonlyMap<string, Label>;
  fills: FillMap;
  /** Enlarges every number, for a small preview where worksheet-sized numbers would be too small to read (Home). */
  grow?: number;
}) {
  return (
    <Group>
      {[...labels].map(([id, label]) => {
        const n = item.parts[id];
        if (n === undefined || fills[id]) return null;
        const text = String(n);
        // One size for all (numberSize), like a printed worksheet.
        const scale = (numberSize(label.r) * grow) / FONT_SIZE;
        const width = font.getTextWidth(text);
        return (
          <Group key={id} transform={[{ translateX: label.x }, { translateY: label.y }, { scale }]}>
            <Text x={-width / 2} y={FONT_SIZE * 0.36} text={text} font={font} color={colors.ink} />
          </Group>
        );
      })}
    </Group>
  );
});
