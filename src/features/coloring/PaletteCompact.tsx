import { Canvas, Circle } from '@shopify/react-native-skia';
import { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { S } from '@/i18n';
import { fillBaseColor, type FillStyle } from '@/content/schema/fill';
import { mixHex, patternFill } from '@/engine/fills/fills';
import { FillDot } from '@/render/FillDot';
import { Icon } from '@/ui/Icon';
import { Tappable } from '@/ui/Tappable';
import { colors } from '@/ui/tokens';

import { SwirlDot } from '@/render/SwirlDot';

import { BoardScrollView } from './BoardScrollView';
import { ColorPickerSheet } from './ColorPickerSheet';
import { CUSTOM_COLOR, FIELD_HUES, FIELD_START, customSwatch, fieldColor, type FieldPoint } from './customColor';
import { PATTERNS, RAINBOWS, TODDLER_PALETTE, TOOLS, TOOL_FINISHES, bucketFill, finishFor, type BrushSize, type Tool, type ToolId } from './swatches';

/**
 * The colouring palette on a phone in landscape (docs/IPHONE.md, owner's pick 2026-12-24: "side rails"). The same
 * choices as the iPad palette (Palette.tsx, unchanged): a scrolling board of paint balls and a column of the four
 * tools, sized for a 375–440 point tall screen. The paint styles (plain, glitter, patterns, rainbows) and the brush
 * sizes, which the iPad shows in its rail, open from one style button, so every control fits without scrolling.
 */
const BALL = 36;
const TOOL = 44;
const STYLE = 40;
const RING_GAP = 3;
const RING_W = 3;
const RING_GROW = (RING_GAP + RING_W) * 2;
const BOARD = '#F6CF92';
const BOARD_BORDER = '#D9A04A';
const RAIL = '#BFE6F7';
const EDGE = '#9FCFE6';

const TOOL_PICTURES: Record<ToolId, ImageSourcePropType> = {
  // Metro bundles images through require.
  bucket: require('../../../assets/images/tool-bucket.png'),
  brush: require('../../../assets/images/tool-brush.png'),
  pencil: require('../../../assets/images/tool-pencil.png'),
  eraser: require('../../../assets/images/tool-eraser.png'),
};
const SIZES: readonly BrushSize[] = ['small', 'medium', 'large'];
const SIZE_DOT: Record<BrushSize, number> = { small: 9, medium: 15, large: 22 };

export function PaletteCompact({ tool, onChange }: { tool: Tool; onChange: (tool: Tool) => void }) {
  const [stylesOpen, setStylesOpen] = useState(false);
  const finishes = TOOL_FINISHES[tool.paint];
  const finish = finishFor(tool, tool.paint);
  const color = tool.color.fill.color;
  const paintColor = fillBaseColor(bucketFill(finish, tool));
  const hasStyles = finishes.length > 1 || tool.tool === 'brush';
  // "Make my own colour": the sheet, and where on its rainbow the last colour was made, so it reopens there.
  const [pickerOpen, setPickerOpen] = useState(false);
  const [madeAt, setMadeAt] = useState<FieldPoint>(FIELD_START);
  const custom = tool.color.name === CUSTOM_COLOR;
  // Any pick closes the style box, so it never hides the picture for long.
  const pickPaint = (patch: Partial<Tool>) => {
    setStylesOpen(false);
    onChange({ ...tool, ...patch, tool: tool.paint });
  };
  const pickTool = (id: ToolId) => {
    setStylesOpen(false);
    onChange({ ...tool, tool: id, ...(id !== 'eraser' && { paint: id }) });
  };

  return (
    <View style={styles.panel}>
      <View style={styles.board}>
        <BoardScrollView key={finish} contentContainerStyle={styles.boardContent} slot={BALL + RING_GROW} arrowHeight={24} iconSize={22} hitSlop={10} edge={BOARD_BORDER}>
          {/* Plain and glitter boards start with "make my own colour", as on iPad (Palette.tsx). */}
          {(finish === 'plain' || finish === 'glitter') && (
            <Ring
              label={custom ? S.say.myColor : S.say.makeColor}
              selected={custom}
              size={BALL}
              gapColor="#FFFFFF"
              onPress={() => {
                setStylesOpen(false);
                setPickerOpen(true);
              }}
            >
              <SwirlDot size={BALL} colors={FIELD_HUES} center={custom ? color : undefined} />
            </Ring>
          )}
          {finish === 'pattern'
            ? PATTERNS.map((p) => (
                <Ball key={p} label={`${tool.color.name} ${p}`} fill={patternFill(p, color)} selected={tool.pattern === p} onPress={() => pickPaint({ pattern: p })} />
              ))
            : finish === 'rainbow'
              ? RAINBOWS.map((r) => <Ball key={r.name} label={r.name} fill={r.fill} selected={tool.rainbow === r.name} onPress={() => pickPaint({ rainbow: r.name })} />)
              : TODDLER_PALETTE.map((s) => (
                  <Ball
                    key={s.name}
                    label={s.name}
                    fill={bucketFill(finish, { ...tool, color: s })}
                    selected={tool.color.name === s.name}
                    onPress={() => pickPaint({ color: s })}
                  />
                ))}
        </BoardScrollView>
      </View>
      {pickerOpen && (
        <ColorPickerSheet
          start={madeAt}
          onCancel={() => setPickerOpen(false)}
          onPick={(p) => {
            setPickerOpen(false);
            setMadeAt(p);
            pickPaint({ color: customSwatch(fieldColor(p)) });
          }}
        />
      )}

      <View style={styles.rail}>
        {TOOLS.map((id) => (
          <Ring key={id} label={S.say.tools[id]} selected={tool.tool === id} size={TOOL} onPress={() => pickTool(id)}>
            <View style={[styles.round, styles.toolButton, { width: TOOL, height: TOOL, borderRadius: TOOL / 2 }]}>
              <Image source={TOOL_PICTURES[id]} style={styles.toolPicture} accessible={false} />
            </View>
          </Ring>
        ))}
        {/* Always there, so the rail never changes shape; greyed out when the tool has no styles (the pencil, the
            eraser), owner 2026-12-25. */}
        <Ring
          label={S.say.paintStyles}
          selected={stylesOpen && hasStyles}
          size={STYLE}
          disabled={!hasStyles}
          onPress={() => setStylesOpen((o) => !o)}
        >
          <View style={[styles.round, styles.toolButton, { width: STYLE, height: STYLE, borderRadius: STYLE / 2 }, !hasStyles && styles.off]}>
            {finish === 'plain' ? <Icon name="star" size={24} color="#F5B82E" strokeWidth={3} /> : <FillDot fill={bucketFill(finish, tool)} size={STYLE - 10} />}
          </View>
        </Ring>
      </View>

      {stylesOpen && hasStyles && (
        <View style={styles.box}>
          {finishes.length > 1 && (
            <View style={styles.boxRow}>
              {finishes.map((f) => (
                <Ring key={f} role="tab" label={S.say.finishes[f]} selected={f === finish} size={STYLE} onPress={() => pickPaint({ finish: f })}>
                  <View style={[styles.round, styles.toolButton, { width: STYLE, height: STYLE, borderRadius: STYLE / 2 }]}>
                    <FillDot fill={bucketFill(f, tool)} size={STYLE - 10} />
                  </View>
                </Ring>
              ))}
            </View>
          )}
          {tool.tool === 'brush' && (
            <View style={styles.boxRow}>
              {SIZES.map((sz) => (
                <Ring key={sz} label={`${sz} ${tool.tool}`} selected={tool.size === sz} size={STYLE} onPress={() => pickPaint({ size: sz })}>
                  <View style={[styles.round, styles.toolButton, { width: STYLE, height: STYLE, borderRadius: STYLE / 2 }]}>
                    <View
                      style={{
                        width: SIZE_DOT[sz],
                        height: SIZE_DOT[sz],
                        borderRadius: SIZE_DOT[sz] / 2,
                        overflow: 'hidden',
                        borderWidth: 1.5,
                        borderColor: mixHex(paintColor, '#000000', 0.22),
                      }}
                    >
                      <FillDot fill={bucketFill(finish, tool)} size={SIZE_DOT[sz]} />
                    </View>
                  </View>
                </Ring>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** One shiny paint ball, like the iPad board's (Palette.tsx), at phone size. */
function Ball({ label, fill, selected, onPress }: { label: string; fill: FillStyle; selected: boolean; onPress: () => void }) {
  const base = fillBaseColor(fill);
  return (
    <Ring label={label} selected={selected} size={BALL} gapColor="#FFFFFF" onPress={onPress}>
      <View style={styles.ball}>
        {fill.type === 'solid' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: base }]} /> : <FillDot fill={fill} size={BALL} />}
        <View style={[styles.ballRim, { borderColor: mixHex(base, '#000000', 0.22) }]} />
        <View style={styles.ballShine} />
      </View>
    </Ring>
  );
}

/** A round item inside a slightly bigger slot holding the "picked" ring (drawn with Skia, as on iPad). */
function Ring({
  label,
  role = 'button',
  selected,
  size: d,
  gapColor,
  disabled = false,
  onPress,
  children,
}: {
  label: string;
  role?: 'button' | 'tab';
  selected: boolean;
  size: number;
  gapColor?: string;
  disabled?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const outer = d + RING_GROW;
  return (
    <Tappable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center' }}
    >
      {children}
      {selected && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {gapColor && <Circle cx={outer / 2} cy={outer / 2} r={d / 2 + RING_GAP / 2} style="stroke" strokeWidth={RING_GAP + 1} color={gapColor} />}
          <Circle cx={outer / 2} cy={outer / 2} r={outer / 2 - RING_W / 2} style="stroke" strokeWidth={RING_W} color={colors.ink} />
        </Canvas>
      )}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', gap: 6, backgroundColor: colors.bgCard, borderRadius: 22, padding: 6 },
  board: { width: BALL + RING_GROW + 8, backgroundColor: BOARD, borderWidth: 3, borderColor: BOARD_BORDER, borderRadius: 16, overflow: 'hidden' },
  // No vertical padding: ball slots line up with the board window and its snap points (BoardScrollView).
  boardContent: { alignItems: 'center' },
  ball: { width: BALL, height: BALL, borderRadius: BALL / 2, overflow: 'hidden' },
  ballRim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: BALL / 2, borderWidth: 1.5 },
  ballShine: {
    position: 'absolute',
    left: BALL * 0.2,
    top: BALL * 0.12,
    width: BALL * 0.36,
    height: BALL * 0.2,
    borderRadius: BALL * 0.1,
    backgroundColor: 'rgba(255,255,255,0.65)',
    transform: [{ rotate: '-30deg' }],
  },
  rail: { width: TOOL + RING_GROW + 4, backgroundColor: RAIL, borderRadius: 20, alignItems: 'center', justifyContent: 'space-evenly', paddingVertical: 2 },
  round: { alignItems: 'center', justifyContent: 'center' },
  toolButton: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: EDGE },
  toolPicture: { width: 34, height: 34 },
  off: { opacity: 0.35 },
  // The style box opens to the left of the rails, over the picture's edge, and closes on any pick.
  box: {
    position: 'absolute',
    right: '100%',
    bottom: 6,
    marginRight: 8,
    zIndex: 10,
    gap: 6,
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: EDGE,
    shadowColor: '#2A2733',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  boxRow: { flexDirection: 'row', gap: 2 },
});
